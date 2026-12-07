import { z } from "zod";

export const TAILOR_PROMPT_VERSION = "tailor.v1";

export const extractedRequirementsSchema = z.object({
  mustHave: z.array(z.string().trim().min(1).max(120)).max(25).default([]),
  niceToHave: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  tools: z.array(z.string().trim().min(1).max(80)).max(25).default([]),
  seniority: z.string().trim().max(40).default("unspecified"),
  responsibilities: z.array(z.string().trim().min(1).max(200)).max(15).default([]),
});

export type ExtractedRequirements = z.infer<typeof extractedRequirementsSchema>;

export const proposedEditSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  section: z.enum(["summary", "experience", "skills", "projects"]),
  before: z.string().trim().min(1).max(600),
  after: z.string().trim().min(1).max(600),
  requirementIds: z.array(z.string().trim().min(1).max(120)).max(10).default([]),
  reason: z.string().trim().min(1).max(240),
});

export const tailorEditsResponseSchema = z.object({
  edits: z.array(proposedEditSchema).max(12),
});

export const REQUIREMENTS_SYSTEM_PROMPT = [
  "You extract structured hiring requirements from a job posting.",
  "Return strict JSON matching:",
  '{"mustHave":[],"niceToHave":[],"tools":[],"seniority":"","responsibilities":[]}',
  "Keep entries concise. Never copy company hype or boilerplate.",
].join(" ");

export const TAILOR_EDITS_SYSTEM_PROMPT = [
  "You suggest targeted, truthful resume edits for a candidate.",
  "Return strict JSON matching:",
  '{"edits":[{"section":"summary|experience|skills|projects","before":"exact line from source","after":"revised line","requirementIds":["matching skill"],"reason":"short explanation"}]}',
  "STRICT TRUTH RULES:",
  "1. Never invent an employer, job title, degree, credential, date, or metric not already present in the source resume or verified achievements.",
  "2. Only adjust phrasing, active verbs, keyword alignment, or emphasis of existing facts.",
  "3. Keep 'before' verbatim from the source resume.",
].join(" ");
