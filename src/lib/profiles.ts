export const PROFILE_SECTIONS = ["summary", "experience", "education", "skills", "projects"] as const;
export type ProfileSectionKey = (typeof PROFILE_SECTIONS)[number];

export const RESERVED_PROFILE_SLUGS = new Set([
  "admin",
  "administrator",
  "root",
  "system",
  "login",
  "signup",
  "logout",
  "workspace",
  "account",
  "settings",
  "billing",
  "api",
  "jobs",
  "agencies",
  "privacy",
  "terms",
  "contact",
  "fresher",
  "compare",
  "p",
  "profile",
  "pricing",
  "faq",
  "support",
  "help",
  "applypilot",
  "sitemap",
  "robots",
]);

export function validateProfileSlug(raw: string): { ok: true; slug: string } | { ok: false; error: string } {
  const slug = raw.trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(slug)) {
    return {
      ok: false,
      error: "Choose 3 to 40 lowercase letters, digits, or hyphens (cannot start or end with a hyphen).",
    };
  }
  if (RESERVED_PROFILE_SLUGS.has(slug)) {
    return { ok: false, error: `"${slug}" is a reserved URL slug. Pick another handle.` };
  }
  return { ok: true, slug };
}
