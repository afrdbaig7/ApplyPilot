"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROFILE_SECTIONS, validateProfileSlug } from "@/lib/profiles";

const profileSchema = z.object({
  enabled: z.boolean(),
  slug: z.string().trim().min(3).max(40),
  headline: z.string().trim().max(160).default(""),
  bio: z.string().trim().max(1000).default(""),
  visibleSections: z.array(z.enum(PROFILE_SECTIONS)).default(["summary", "experience", "education", "skills", "projects"]),
  showEmail: z.boolean().default(false),
  showPhone: z.boolean().default(false),
  allowIndexing: z.boolean().default(false),
});

export async function savePublicProfile(form: FormData) {
  const userId = await requireOwner();
  const slugCheck = validateProfileSlug(String(form.get("slug") ?? ""));
  if (!slugCheck.ok) return slugCheck.error;

  const visibleSections = form
    .getAll("visibleSections")
    .map((v) => String(v))
    .filter((v): v is (typeof PROFILE_SECTIONS)[number] =>
      (PROFILE_SECTIONS as readonly string[]).includes(v),
    );

  const parsed = profileSchema.safeParse({
    enabled: form.get("enabled") === "on",
    slug: slugCheck.slug,
    headline: String(form.get("headline") ?? ""),
    bio: String(form.get("bio") ?? ""),
    visibleSections,
    showEmail: form.get("showEmail") === "on",
    showPhone: form.get("showPhone") === "on",
    allowIndexing: form.get("allowIndexing") === "on",
  });

  if (!parsed.success) {
    return "Enter valid profile settings (headline up to 160 chars, bio up to 1,000 chars).";
  }

  const taken = await db.profile.findFirst({
    where: { slug: parsed.data.slug, userId: { not: userId } },
    select: { id: true },
  });
  if (taken) {
    return `The handle "/p/${parsed.data.slug}" is already claimed.`;
  }

  await db.profile.upsert({
    where: { userId },
    create: { userId, ...parsed.data },
    update: parsed.data,
  });

  revalidatePath("/workspace/account");
  revalidatePath(`/p/${parsed.data.slug}`);
  return parsed.data.enabled
    ? `Public profile saved at /p/${parsed.data.slug}.`
    : "Profile settings saved (currently private).";
}
