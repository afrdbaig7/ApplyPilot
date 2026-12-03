"use client";
import { useActionState, type ReactNode } from "react";
export function TaskForm({ action, children, submit }: { action: (data: FormData) => Promise<string>; children: ReactNode; submit: string }) {
  const [message, send, pending] = useActionState(async (_: string, data: FormData) => {
    try { return await action(data); } catch { return "Unable to save. Check your connection and sign in again if needed."; }
  }, "");
  return <form action={send}>{children}<button disabled={pending}>{pending ? "Saving…" : submit}</button><small role="status">{message}</small></form>;
}
