import Link from "next/link";
import { TaskForm } from "@/components/task-form";
import { requestPasswordReset } from "./actions";

export const metadata = { title: "Forgot password — ApplyPilot" };

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto max-w-md px-5 py-20">
      <section className="work-card">
        <h1>Reset your password</h1>
        <p>Enter your account email and we will send a single-use reset link.</p>
        <TaskForm action={requestPasswordReset} submit="Send reset link">
          <label>
            Email
            <input type="email" name="email" required maxLength={254} autoComplete="email" />
          </label>
        </TaskForm>
        <p>
          <Link href="/login">Back to log in</Link>
        </p>
      </section>
    </main>
  );
}
