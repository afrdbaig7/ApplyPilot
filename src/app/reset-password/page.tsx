import Link from "next/link";
import { TaskForm } from "@/components/task-form";
import { completePasswordReset } from "./actions";

export const metadata = { title: "Choose new password — ApplyPilot" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-5 py-20">
      <section className="work-card">
        <h1>Choose a new password</h1>
        <TaskForm action={completePasswordReset} submit="Update password">
          <input type="hidden" name="token" value={token} />
          <label>
            New password
            <input type="password" name="password" required minLength={12} maxLength={128} autoComplete="new-password" />
          </label>
        </TaskForm>
        <p>
          <Link href="/login">Go to log in</Link>
        </p>
      </section>
    </main>
  );
}
