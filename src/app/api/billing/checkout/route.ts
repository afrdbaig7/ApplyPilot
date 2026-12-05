import { getSessionUserId } from "@/lib/auth";
import { billingProvider, calculateGstBreakdown } from "@/lib/billing";
import { db } from "@/lib/db";

export async function POST() {
  const userId = await getSessionUserId();
  if (!userId) return Response.json({ error: "Sign in to manage billing." }, { status: 401 });

  const provider = billingProvider();
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
  const breakdown = calculateGstBreakdown();

  if (provider === "razorpay") {
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/payment_links", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: breakdown.totalInr * 100,
        currency: "INR",
        description: "ApplyPilot Pro (Monthly · incl. 18% GST)",
        customer: { email: user?.email },
        notes: { userId, plan: "PRO" },
      }),
    });
    if (!res.ok) return Response.json({ error: "Could not initialize Razorpay checkout." }, { status: 502 });
    const link = (await res.json()) as { short_url?: string };
    return Response.json({ provider, url: link.short_url, breakdown });
  }

  if (provider === "stripe") {
    const origin = (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
    const params = new URLSearchParams({
      mode: "subscription",
      "line_items[0][price]": process.env.STRIPE_PRICE_ID!,
      "line_items[0][quantity]": "1",
      success_url: `${origin}/workspace/account?upgraded=1`,
      cancel_url: `${origin}/workspace/account`,
      client_reference_id: userId,
    });
    if (user?.email) params.set("customer_email", user.email);
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
      body: params,
    });
    if (!res.ok) return Response.json({ error: "Could not initialize Stripe checkout." }, { status: 502 });
    const session = (await res.json()) as { url?: string };
    return Response.json({ provider, url: session.url, breakdown });
  }

  return Response.json(
    {
      provider: "none",
      error: "Configure RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET or STRIPE_SECRET_KEY/STRIPE_PRICE_ID to enable live billing.",
      breakdown,
    },
    { status: 503 }
  );
}
