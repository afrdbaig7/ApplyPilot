import { extractBasicRequirements } from "./tailor-basic";
import { mapRequirementsToEvidence } from "./tailor-evidence";

export type OutreachKind = "recruiter_note" | "referral_request" | "connection_message" | "follow_up";

export function buildGroundedOutreachDraft(input: {
  kind: OutreachKind;
  recipientName?: string;
  recipientRole?: string;
  company: string;
  title: string;
  resumeBody: string;
  jobDescription?: string;
  achievements?: string[];
  followUpDate?: string | null;
}): string {
  const greetingName = input.recipientName?.trim() || "there";
  const roleLabel = input.recipientRole?.trim() || "";
  const reqs = extractBasicRequirements(input.jobDescription || "");
  const coverage = mapRequirementsToEvidence(reqs, input.resumeBody, input.achievements || []);
  const coveredEvidence = coverage.items.map((r) => r.evidence).filter(Boolean);
  const topProof = input.achievements?.[0] || coveredEvidence[0] || "";

  if (input.kind === "connection_message") {
    const base = `Hi ${greetingName}, I applied for ${input.title} at ${input.company}.${
      topProof ? ` Highlight: ${topProof}` : ""
    } Would appreciate connecting!`;
    return base.length > 300 ? base.slice(0, 297).trimEnd() + "..." : base;
  }

  if (input.kind === "referral_request") {
    return [
      `Hi ${greetingName},`,
      `I noticed ${input.company} is hiring for ${input.title}${roleLabel ? ` (${roleLabel})` : ""}.`,
      topProof
        ? `My background aligns directly: ${topProof}`
        : `My experience on my resume aligns closely with the ${input.title} requirements.`,
      `If you are open to it after reviewing my resume, I would be grateful for a referral or quick guidance on the team's process.`,
      "Thank you!",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (input.kind === "follow_up") {
    return [
      `Hi ${greetingName},`,
      `I am following up on my application for ${input.title} at ${input.company}${
        input.followUpDate ? ` (follow-up date: ${input.followUpDate})` : ""
      }.`,
      topProof ? `Relevant highlight from my work: ${topProof}` : "",
      `I remain excited about the opportunity and would be glad to share any further details.`,
      "Best regards,",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  return [
    `Hi ${greetingName},`,
    `I recently applied for the ${input.title} role at ${input.company}${roleLabel ? ` (${roleLabel})` : ""}.`,
    topProof
      ? `One relevant highlight from my resume: ${topProof}`
      : `My background covers the key skills listed for ${input.title}.`,
    `Could you point me to the right person or share if the team is currently scheduling initial conversations?`,
    "Thank you for your time,",
  ]
    .filter(Boolean)
    .join("\n\n");
}
