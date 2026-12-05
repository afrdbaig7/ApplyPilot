import { activateProSubscription, verifyRazorpaySignature } from "@/lib/billing";

export async function POST(request: Request) {
  const raw = await request.text();
  const razorpaySig = request.headers.get("x-razorpay-signature");
  if (razorpaySig && process.env.RAZORPAY_WEBHOOK_SECRET) {
    if (!verifyRazorpaySignature(raw, razorpaySig, process.env.RAZORPAY_WEBHOOK_SECRET)) {
      return Response.json({ error: "Invalid signature" }, { status: 400 });
    }
    const payload = JSON.parse(raw) as {
      event?: string;
      payload?: { payment?: { entity?: { id?: string; notes?: { userId?: string } } } };
    };
    const userId = payload.payload?.payment?.entity?.notes?.userId;
    if (userId && (payload.event === "payment.captured" || payload.event === "subscription.charged")) {
      await activateProSubscription(userId, "razorpay", payload.payload?.payment?.entity?.id);
    }
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Unsupported or unverified billing webhook." }, { status: 400 });
}
