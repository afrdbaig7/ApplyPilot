export type ComparisonRow = {
  capability: string;
  applypilot: string;
  competitor: string;
};

export type CompetitorProfile = {
  slug: string;
  name: string;
  website: string;
  lastChecked: string;
  summary: string;
  rows: ComparisonRow[];
};

export const COMPETITORS: Record<string, CompetitorProfile> = {
  "lazee-dev": {
    slug: "lazee-dev",
    name: "lazee.dev",
    website: "https://lazee.dev",
    lastChecked: "2026-12-07",
    summary:
      "Public feature comparison based on lazee.dev's published homepage capabilities versus ApplyPilot's shipped workspace, extension, and job tools.",
    rows: [
      {
        capability: "Form autofill review step",
        applypilot: "Shows all proposed values and sources in a Side Panel before filling; never clicks Submit automatically.",
        competitor: "Markets automated form filling across application sites (per lazee.dev homepage).",
      },
      {
        capability: "AI outreach & emails",
        applypilot: "Generates editable recruiter/referral drafts in the workspace; you copy and send yourself.",
        competitor: "Offers automated cold email sending on paid plans (per lazee.dev pricing section).",
      },
      {
        capability: "Resume storage & versioning",
        applypilot: "Full structured & plain-text resume studio, line-level fact-guarded tailoring, and one-page ATS PDF export.",
        competitor: "Focuses on extension-led workflows alongside resume utilities.",
      },
      {
        capability: "Bring-your-own AI key (BYOK)",
        applypilot: "Supported in extension options; requests go straight from browser storage to your provider.",
        competitor: "Handled via hosted subscription tiers.",
      },
    ],
  },
  rezifi: {
    slug: "rezifi",
    name: "Rezifi",
    website: "https://rezifi.app",
    lastChecked: "2026-12-07",
    summary:
      "Comparison based on publicly documented feature sets of Rezifi and ApplyPilot.",
    rows: [
      {
        capability: "Tailoring transparency & fact guard",
        applypilot: "Extracts posting requirements, flags missing gaps honestly, blocks invented metrics/employers, and lets you accept/dismiss each edit.",
        competitor: "Provides automated AI resume tailoring workflows for target roles.",
      },
      {
        capability: "Job feed & matching",
        applypilot: "Indexes public Greenhouse, Lever, Ashby, Workable, and SmartRecruiters boards directly with keyword + skill overlap explanations.",
        competitor: "Offers curated job matching paired with application tools.",
      },
      {
        capability: "Application tracker",
        applypilot: "Includes both List and drag-and-drop Kanban views, stage timeline, CSV import, cover letters, and follow-up ICS reminders.",
        competitor: "Includes an application tracker integrated with extension workflows.",
      },
      {
        capability: "Open data export & deletion",
        applypilot: "Full one-click JSON export covering every user table and permanent cascading account deletion.",
        competitor: "Standard account management settings.",
      },
    ],
  },
};
