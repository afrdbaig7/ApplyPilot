"use client";

import * as React from "react";
import {
  ArrowRight,
  BadgeCheck,

  FileSearch,
  Flame,
  FlaskConical,
  Gauge,
  IndianRupee,
  Menu,
  ScanSearch,
  Search,
  ListTodo,
  X,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "/enter/ats", label: "ATS checker" },
  { href: "/enter/tailor", label: "Tailoring" },
  { href: "#extras", label: "Extra tools" },
  { href: "/enter/apply", label: "Apply" },

  { href: "#faq", label: "FAQ" },
];

const SEARCH_ITEMS = [
  { href: "#how", label: "How it works", icon: ListTodo, group: "Product" },
  { href: "#features", label: "Core features", icon: BadgeCheck, group: "Product" },
  { href: "/enter/ats", label: "ATS score checker", icon: Gauge, group: "Product" },
  { href: "/enter/tailor", label: "Resume tailoring demo", icon: FileSearch, group: "Product" },
  { href: "/enter/apply", label: "Apply in three minutes", icon: ArrowRight, group: "Product" },
  { href: "/enter/ghost", label: "Ghost Job Detector", icon: ScanSearch, group: "Extra tools" },
  { href: "/enter/interview", label: "Interview Practice", icon: ScanSearch, group: "Extra tools" },
  { href: "/enter/salary", label: "Salary Radar", icon: IndianRupee, group: "Extra tools" },
  { href: "/enter/ablab", label: "A/B Resume Lab", icon: FlaskConical, group: "Extra tools" },
  { href: "/enter/streaks", label: "Daily Streaks", icon: Flame, group: "Extra tools" },

  { href: "#faq", label: "FAQ", icon: BadgeCheck, group: "Company" },
];

export function Navbar({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  // Render the command dialog only after hydration. Radix generates its ids
  // with React.useId, whose tree path can differ between the SSR pass and the
  // hydration pass (Next 16 dev instrumentation / Suspense boundaries), which
  // would otherwise throw a hydration mismatch for this always-rendered dialog.
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <header
      className={
        "sticky top-0 z-50 w-full transition-colors duration-300 " +
        (scrolled
          ? "border-b border-border bg-white/90 backdrop-blur-xl"
          : "border-b border-transparent bg-white")
      }
    >
      <nav className="mx-auto flex h-[68px] w-full max-w-[1200px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <a href="#top" aria-label="ApplyPilot home" className="shrink-0">
          <Logo />
        </a>

        <div className="hidden items-center gap-7 lg:flex">
          {LINKS.slice(0, 6).map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="whitespace-nowrap text-[15px] text-muted-foreground transition-colors hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setOpen(true)}
            className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-white px-3 text-[13px] text-muted-foreground transition-colors hover:border-muted-foreground/40 hover:text-foreground sm:inline-flex"
            aria-label="Search the page"
          >
            <Search className="size-3.5" />
            Search
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              ⌘K
            </kbd>
          </button>
          <Button
            variant="outline"
            className="inline-flex h-9 rounded-lg border-border px-3.5 text-[13px] font-medium shadow-none hover:bg-muted md:inline-flex"
            asChild
          >
            <a href={signedIn?"/workspace":"/login"}>{signedIn?"My workspace":"Log in"}</a>
          </Button>
          <Button asChild className="h-9 gap-1.5 rounded-lg bg-ink px-3.5 text-[13px] font-medium text-white hover:bg-ink/85">
            <a href={signedIn?"/enter/apply":"/signup"}>{signedIn?"Applications":"Sign up"}</a>
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Open menu"
            className="size-9 rounded-lg border-border shadow-none lg:hidden"
            onClick={() => setMenu((v) => !v)}
          >
            {menu ? <X className="size-4" /> : <Menu className="size-4" />}
          </Button>
        </div>
      </nav>

      {menu ? (
        <div className="border-t border-border bg-white lg:hidden">
          <div className="mx-auto flex max-w-[1200px] flex-col px-4 py-3 sm:px-6">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenu(false)}
                className="rounded-lg px-2 py-2.5 text-[15px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {l.label}
              </a>
            ))}
            <Button asChild className="mt-2 w-full gap-2 rounded-lg bg-ink text-white">
              <a href={signedIn?"/workspace":"/login"}>{signedIn?"My workspace":"Log in"}</a>
            </Button>
          </div>
        </div>
      ) : null}

      {mounted ? (
        <CommandDialog
          open={open}
          onOpenChange={setOpen}
          title="Search ApplyPilot"
          description="Jump to any tool on this page"
        >
          <CommandInput placeholder="Type a tool or section…" />
          <CommandList className="thin-scroll">
            <CommandEmpty>Nothing matches that.</CommandEmpty>
            {["Product", "Extra tools", "Company"].map((g) => (
              <CommandGroup key={g} heading={g}>
                {SEARCH_ITEMS.filter((i) => i.group === g).map((i) => (
                  <CommandItem
                    key={i.href}
                    value={i.label}
                    onSelect={() => {
                      setOpen(false);
                      if (i.href.startsWith("/")) { window.location.assign(i.href); return; }
                      document
                        .querySelector(i.href)
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    <i.icon className="text-muted-foreground" />
                    {i.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </CommandDialog>
      ) : null}
    </header>
  );
}
