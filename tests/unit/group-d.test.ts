import { describe, expect, it } from "vitest";
import { CURATED_AGENCIES } from "@/lib/agencies";
import { COMPETITORS } from "@/lib/compare-data";
import { buildGroundedOutreachDraft } from "@/lib/outreach";
import { validateProfileSlug } from "@/lib/profiles";
import { isThrowawayEmail } from "@/lib/referrals";

const RESUME = [
  "Asha Nair",
  "Experience",
  "Backend Developer · Acme · 2023 - 2025",
  "- Cut SQL query latency by 25% in TypeScript services",
  "Skills",
  "TypeScript, SQL",
].join("\n");

describe("Group D outreach, profiles, agencies, referrals, and comparisons", () => {
  it("builds grounded outreach drafts for recruiter, referral, connection (<=300 chars), and follow-up", () => {
    const recruiter = buildGroundedOutreachDraft({
      kind: "recruiter_note",
      recipientName: "Riya",
      recipientRole: "Technical Recruiter",
      company: "Acme",
      title: "Backend Engineer",
      resumeBody: RESUME,
    });
    expect(recruiter).toContain("Hi Riya");
    expect(recruiter).toContain("Backend Engineer");

    const referral = buildGroundedOutreachDraft({
      kind: "referral_request",
      recipientName: "Karan",
      company: "Acme",
      title: "Backend Engineer",
      resumeBody: RESUME,
    });
    expect(referral).toContain("referral");

    const conn = buildGroundedOutreachDraft({
      kind: "connection_message",
      recipientName: "Riya",
      company: "Acme",
      title: "Backend Engineer",
      resumeBody: RESUME,
      achievements: ["Cut SQL query latency by 25% across 4 core endpoints serving 100k daily users with TypeScript and PostgreSQL optimization passes"],
    });
    expect(conn.length).toBeLessThanOrEqual(300);

    const followUp = buildGroundedOutreachDraft({
      kind: "follow_up",
      recipientName: "Riya",
      company: "Acme",
      title: "Backend Engineer",
      resumeBody: RESUME,
      followUpDate: "2026-12-20",
    });
    expect(followUp).toContain("2026-12-20");
  });

  it("validates public profile slugs and blocks reserved route names", () => {
    expect(validateProfileSlug("admin").ok).toBe(false);
    expect(validateProfileSlug("login").ok).toBe(false);
    expect(validateProfileSlug("jobs").ok).toBe(false);
    expect(validateProfileSlug("-bad-").ok).toBe(false);
    expect(validateProfileSlug("ab").ok).toBe(false);
    expect(validateProfileSlug("Asha-Nair-2026")).toEqual({ ok: true, slug: "asha-nair-2026" });
  });

  it("detects throwaway email domains for referral anti-abuse", () => {
    expect(isThrowawayEmail("bot@mailinator.com")).toBe(true);
    expect(isThrowawayEmail("spam@yopmail.com")).toBe(true);
    expect(isThrowawayEmail("asha@gmail.com")).toBe(false);
  });

  it("ships 30+ verified company-level staffing agencies with no personal emails", () => {
    expect(CURATED_AGENCIES.length).toBeGreaterThanOrEqual(30);
    for (const agency of CURATED_AGENCIES) {
      expect(agency.website).toMatch(/^https:\/\//);
      expect(agency.sourceUrl).toMatch(/^https:\/\//);
      expect(agency.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(JSON.stringify(agency)).not.toContain("@");
    }
  });

  it("includes verifiable dates and public sources on competitor compare entries", () => {
    for (const entry of Object.values(COMPETITORS)) {
      expect(entry.website).toMatch(/^https:\/\//);
      expect(entry.lastChecked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entry.rows.length).toBeGreaterThanOrEqual(3);
    }
  });
});
