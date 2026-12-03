const stopWords = new Set("that this with from have your will into work team years about looking role experience working skills responsibilities qualifications including join our for and the you are".split(" "));
export function keywords(text: string) {
  return new Set((text.toLowerCase().match(/[a-z][a-z0-9+#.-]{2,}/g) ?? []).map(word => word.replace(/[.-]+$/, "")).filter(word => !stopWords.has(word)));
}
export function overlap(source: string, target: string) {
  const words = keywords(source);
  return [...keywords(target)].filter(word => words.has(word));
}
// Rank only adjacent bullet points, retaining each employer, heading and claim.
export function tailorResume(body: string, posting: string) {
  return body.replace(/^(?:[ \t]*[-*•][ \t]+[^\n]+(?:\n|$))+/gm, block => {
    const bullets = block.trimEnd().split("\n");
    bullets.sort((a, b) => overlap(b, posting).length - overlap(a, posting).length);
    return bullets.join("\n") + (block.endsWith("\n") ? "\n" : "");
  });
}
export const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected", "Closed"] as const;
export function streak(days: string[], now = new Date()) {
  const active = new Set(days);
  const date = new Date(now);
  const day = () => date.toISOString().slice(0, 10);
  if (!active.has(day())) date.setUTCDate(date.getUTCDate() - 1);
  let total = 0;
  while (active.has(day())) { total++; date.setUTCDate(date.getUTCDate() - 1); }
  return total;
}
