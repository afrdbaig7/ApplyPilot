import crypto from "crypto";
import {
  activateProSubscription,
  downgradeToFree,
  recordWebhookEventOnce,
  verifyRazorpaySignature,
  verifyStripeSignature,
} from "@/lib/billing";

function unixSecondsToDate(value: unknown): Date | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return new Date(value * 1000);
  }
  return undefined;
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const razorpaySig = req.headers.get("x-razorpay-signature");
  const stripeSig = req.headers.get("stripe-signature");

  if (razorpaySig) {
    if (!verifyRazorpaySignature(rawBody, razorpaySig)) {
      return Response.json({ error: "Invalid signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const event = String(payload.event ?? "unknown");
    const eventId =
      req.headers.get("x-razorpay-event-id") ||
      crypto.createHash("sha256").update(rawBody).digest("hex");

    const isFresh = await recordWebhookEventOnce(eventId, "razorpay", event);
    if (!isFresh) return Response.json({ ok: true, duplicate: true });

    const sub = payload.payload?.subscription?.entity;
    const payment = payload.payload?.payment?.entity;
    const refund = payload.payload?.refund?.entity;

    const externalId: string | undefined =
      sub?.id || payment?.subscription_id || refund?.subscription_id || payment?.id;
    const userId: string | undefined =
      sub?.notes?.userId || payment?.notes?.userId || refund?.notes?.userId;
    const periodEnd = unixSecondsToDate(sub?.current_end ?? sub?.charge_at);

    if (
      event === "subscription.activated" ||
      event === "subscription.charged" ||
      event === "payment.captured" ||
      event === "order.paid"
    ) {
      await activateProSubscription({
        userId,
        provider: "razorpay",
        externalId,
        periodEnd,
      });
    } else if (
      event === "subscription.cancelled" ||
      event === "subscription.halted" ||
      event === "subscription.completed" ||
      event === "subscription.paused"
    ) {
      await downgradeToFree({
        userId,
        externalId,
        status: event.replace("subscription.", ""),
      });
    } else if (event === "payment.failed") {
      await downgradeToFree({ userId, externalId, status: "past_due" });
    } else if (event === "refund.processed" || event === "refund.created") {
      await downgradeToFree({ userId, externalId, status: "refunded" });
    }

    return Response.json({ ok: true, provider: "razorpay", event });
  }

  if (stripeSig) {
    if (!verifyStripeSignature(rawBody, stripeSig)) {
      return Response.json({ error: "Invalid signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const event = String(payload.type ?? "unknown");
    const eventId = String(payload.id || crypto.createHash("sha256").update(rawBody).digest("hex"));

    const isFresh = await recordWebhookEventOnce(eventId, "stripe", event);
    if (!isFresh) return Response.json({ ok: true, duplicate: true });

    const obj = payload.data?.object ?? {};
    const externalId: string | undefined =
      typeof obj.subscription === "string"
        ? obj.subscription
        : typeof obj.id === "string" && event.startsWith("customer.subscription")
          ? obj.id
          : undefined;
    const userId: string | undefined =
      obj.client_reference_id ||
      obj.metadata?.userId ||
      obj.subscription_details?.metadata?.userId ||
      obj.parent?.subscription_details?.metadata?.userId;
    const periodEnd = unixSecondsToDate(
      obj.current_period_end ?? obj.lines?.data?.[0]?.period?.end,
    );

    if (
      event === "checkout.session.completed" ||
      event === "invoice.payment_succeeded" ||
      event === "invoice.paid" ||
      event === "customer.subscription.created"
    ) {
      await activateProSubscription({
        userId,
        provider: "stripe",
        externalId,
        periodEnd,
      });
    } else if (event === "customer.subscription.updated") {
      const subStatus = String(obj.status ?? "");
      if (subStatus === "active" || subStatus === "trialing") {
        await activateProSubscription({
          userId,
          provider: "stripe",
          externalId,
          periodEnd,
        });
      } else {
        await downgradeToFree({ userId, externalId, status: subStatus || "cancelled" });
      }
    } else if (event === "customer.subscription.deleted") {
      await downgradeToFree({ userId, externalId, status: "cancelled" });
    } else if (event === "invoice.payment_failed") {
      await downgradeToFree({ userId, externalId, status: "past_due" });
    } else if (event === "charge.refunded") {
      await downgradeToFree({ userId, externalId, status: "refunded" });
    }

    return Response.json({ ok: true, provider: "stripe", event });
  }

  return Response.json({ error: "Missing webhook signature" }, { status: 400 });
}
