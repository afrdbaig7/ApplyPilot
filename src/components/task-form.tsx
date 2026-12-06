"use client";
import { useState, type ReactNode } from "react";

export function TaskForm({
  action,
  children,
  submit,
}: {
  action: (data: FormData) => Promise<string>;
  children: ReactNode;
  submit: string;
}) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    setMessage("");
    try {
      const result = await action(data);
      setMessage(result);
    } catch {
      setMessage("Unable to save. Check your connection and sign in again if needed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)}>
      {children}
      <button disabled={pending}>{pending ? "Saving…" : submit}</button>
      <small role="status">{message}</small>
    </form>
  );
}
