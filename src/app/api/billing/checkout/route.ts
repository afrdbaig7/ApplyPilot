import { getSessionUserId } from "@/lib/auth";
import { billingProvider, calculateGstBreakdown } from "@/lib/billing";
import { db } from "@/lib/db";
import { FUNNEL_EVENTS, trackEvent } from "@/lib/telemetry";

export async function POST() {
  const userId = await getSessionUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const provider = billingProvider();
  if (provider === "none") {
    return Response.json(
      { error: "Subscription billing is not configured on this deployment yet.", pricing: calculateGstBreakdown() },
      { status: 503 },
    );
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, name: true, plan: true } });
  if (!user) return Response.json({ error: "Account not found" }, { status: 404 });

  await trackEvent(userId, FUNNEL_EVENTS.UPGRADE_CLICKED, { provider });

  const origin = process.env.NEXTAUTH_URL || "http://localhost:3000";

  if (provider === "razorpay") {
    const basic = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/subscriptions", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        plan_id: process.env.RAZORPAY_PLAN_ID,
        total_count: 120,
        quantity: 1,
        customer_notify: 1,
        notes: { userId, userEmail: user.email, plan: "PRO" },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      return Response.json({ error: "Unable to create Razorpay subscription checkout." }, { status: 502 });
    }
    const data = await response.json();

    if (typeof data.id === "string" && user.plan !== "PRO") {
      await db.subscription.upsert({
        where: { userId },
        create: {
          userId,
          provider: "razorpay",
          externalId: data.id,
          plan: "FREE",
          status: "created",
        },
        update: {
          provider: "razorpay",
          externalId: data.id,
          status: "created",
        },
      });
    }

    return Response.json({ url: data.short_url, subscriptionId: data.id, provider: "razorpay" });
  }

  const params = new URLSearchParams({
    mode: "subscription",
    success_url: `${origin}/workspace/account?checkout=success`,
    cancel_url: `${origin}/workspace/account?checkout=cancel`,
    client_reference_id: userId,
    customer_email: user.email,
    "line_items[0][price]": process.env.STRIPE_PRO_PRICE_ID!,
    "line_items[0][quantity]": "1",
    "metadata[userId]": userId,
    "subscription_data[metadata][userId]": userId,
  });

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    return Response.json({ error: "Unable to create Stripe checkout session." }, { status: 502 });
  }
  const data = await response.json();
  return Response.json({ url: data.url, sessionId: data.id, provider: "stripe" });
}
