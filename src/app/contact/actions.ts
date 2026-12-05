"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { allowAttempt, emailInput, extractClientIp } from "@/lib/accounts";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendSupportReceiptEmail } from "@/lib/email";

export async function submitSupportTicket(form: FormData) {
  const email = emailInput.safeParse(form.get("email"));
  const subject = z.string().trim().min(3).max(160).safeParse(form.get("subject"));
  const message = z.string().trim().min(10).max(4000).safeParse(form.get("message"));
  if (!email.success || !subject.success || !message.success) {
    return "Enter a valid email, subject, and message (at least 10 characters).";
  }

  const hdrs = await headers();
  const ip = extractClientIp((n) => hdrs.get(n));
  if (!(await allowAttempt(`support:${ip}`, 10))) {
    return "Too many messages sent recently. Please try again later.";
  }

  const userId = await getSessionUserId();
  const ticket = await db.supportTicket.create({
    data: {
      userId,
      email: email.data,
      subject: subject.data,
      message: message.data,
    },
    select: { id: true },
  });

  await sendSupportReceiptEmail(email.data, ticket.id, subject.data).catch(() => {});
  return `Message received (ref #${ticket.id.slice(-6)}). We reply within 12 hours.`;
}
