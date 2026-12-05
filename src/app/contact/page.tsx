import Link from "next/link";
import { TaskForm } from "@/components/task-form";
import { submitSupportTicket } from "./actions";

export const metadata = {
  title: "Contact & Support — ApplyPilot",
  description: "Reach ApplyPilot support or submit a privacy/grievance inquiry.",
};

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-16 space-y-6">
      <nav>
        <Link href="/" className="text-sm underline">
          ← Back to ApplyPilot
        </Link>
      </nav>
      <section className="work-card">
        <h1 className="text-2xl font-semibold">Contact &amp; Support</h1>
        <p className="text-sm text-muted-foreground">
          Questions about your account, billing, or data deletion? Send a message below or email{" "}
          <a href="mailto:hello@applypilot.app" className="underline">
            hello@applypilot.app
          </a>
          .
        </p>
        <TaskForm action={submitSupportTicket} submit="Send message">
          <label>
            Your email
            <input type="email" name="email" required maxLength={254} />
          </label>
          <label>
            Subject
            <input name="subject" required minLength={3} maxLength={160} placeholder="Account, billing, or privacy" />
          </label>
          <label>
            Message
            <textarea name="message" required minLength={10} maxLength={4000} rows={5} />
          </label>
        </TaskForm>
      </section>
    </main>
  );
}
