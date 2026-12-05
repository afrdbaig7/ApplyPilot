"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";

const KEY = "applypilot-cookie-ack-v1";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getSnapshot() {
  try {
    return !localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export function CookieNotice() {
  const visible = useSyncExternalStore(subscribe, getSnapshot, () => false);
  if (!visible) return null;

  return (
    <aside
      aria-label="Cookie notice"
      className="fixed bottom-4 left-4 z-40 max-w-sm rounded-lg border border-border bg-white p-3.5 text-xs text-muted-foreground shadow-lg"
    >
      <p>
        ApplyPilot uses essential session cookies to keep you signed in. Read our{" "}
        <Link href="/privacy" className="underline text-foreground">
          Privacy Policy
        </Link>
        .
      </p>
      <button
        type="button"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1");
          } catch {}
          for (const listener of listeners) listener();
        }}
        className="mt-2 rounded bg-ink px-3 py-1 text-[11px] font-medium text-white"
      >
        Got it
      </button>
    </aside>
  );
}
