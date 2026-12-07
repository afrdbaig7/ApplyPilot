"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, MessageCircleQuestion, X } from "lucide-react";

const QUICK_LINKS = [
  {
    href: "#ats",
    label: "How does the ATS readiness check work?",
    note: "Upload your resume to check extractable text, sections, dates, and bullets.",
  },
  {
    href: "/workspace",
    label: "Where are my resumes and applications saved?",
    note: "In your private workspace, with full JSON export and deletion anytime.",
  },
  {
    href: "/applypilot-form-filler.zip",
    label: "How do I use the Chrome extension?",
    note: "Download and load unpacked to fill contact fields and saved answers on the current page.",
  },
  {
    href: "/contact",
    label: "Need help or want to report an issue?",
    note: "Send a support message anytime.",
  },
];

export function FloatingHelp() {
  const [open, setOpen] = React.useState(false);
  const [showTop, setShowTop] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-end gap-2.5">
      <AnimatePresence>
        {showTop ? (
          <motion.button
            key="top"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Back to top"
            className="grid size-11 place-items-center rounded-full border border-border bg-white text-foreground shadow-[0_2px_12px_rgba(14,21,23,0.12)] transition-colors hover:bg-muted"
          >
            <ArrowUp className="size-4" />
          </motion.button>
        ) : null}
      </AnimatePresence>

      <div className="relative">
        <AnimatePresence>
          {open ? (
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="absolute bottom-[calc(100%+12px)] right-0 w-[320px] overflow-hidden rounded-xl border border-border bg-white shadow-[0_8px_40px_rgba(14,21,23,0.16)]"
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="text-sm font-semibold">Questions? Ask away.</p>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close help"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="py-2">
                {QUICK_LINKS.map((q) => (
                  <a
                    key={q.href}
                    href={q.href}
                    onClick={() => setOpen(false)}
                    className="block px-4 py-2.5 transition-colors hover:bg-muted"
                  >
                    <span className="block text-[13px] font-medium text-foreground">
                      {q.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {q.note}
                    </span>
                  </a>
                ))}
                <a
                  href="mailto:hello@applypilot.app"
                  className="block border-t border-border px-4 py-3 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  Prefer email? Write to{" "}
                  <span className="font-semibold text-foreground">
                    hello@applypilot.app
                  </span>
                </a>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <button
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Ask a question"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium text-foreground shadow-[0_2px_12px_rgba(14,21,23,0.12)] transition-all hover:-translate-y-0.5 hover:shadow-[0_4px_18px_rgba(14,21,23,0.16)]"
        >
          <span className="size-2 rounded-full bg-teal" aria-hidden />
          {open ? "Close" : "Ask a question"}
          {open ? null : (
            <MessageCircleQuestion className="size-4 text-muted-foreground" />
          )}
        </button>
      </div>
    </div>
  );
}
