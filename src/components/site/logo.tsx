"use client";

import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="grid size-8 place-items-center rounded-lg bg-ink">
        <Send className="size-4 -translate-x-px -translate-y-px rotate-[-8deg] text-white" />
      </span>
      <span className="text-lg font-semibold tracking-tight text-foreground">
        Apply<span className="font-normal text-muted-foreground">Pilot</span>
      </span>
    </span>
  );
}
