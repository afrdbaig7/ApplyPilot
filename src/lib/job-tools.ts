const stopWords = new Set(
  "that this with from have your will into work team years about looking role experience working skills responsibilities qualifications including join our for and the you are".split(
    " "
  )
);

export function keywords(text: string) {
  return new Set(
    (text.toLowerCase().match(/[a-z][a-z0-9+#.-]{2,}/g) ?? [])
      .map((word) => word.replace(/[.-]+$/, ""))
      .filter((word) => !stopWords.has(word))
  );
}

export function overlap(source: string, target: string) {
  const words = keywords(source);
  return [...keywords(target)].filter((word) => words.has(word));
}

// Preserves chronological order inside experience blocks; prioritizes matching items only inside Skills lines.
export function tailorResume(body: string, posting: string) {
  const postingWords = keywords(posting);
  return body.replace(/(^skills\s*:\s*|^skills[ \t]*\n)([^\n]+)/im, (_, heading, row) => {
    const parts = String(row)
      .split(/[,;|]/)
      .map((s) => s.trim())
      .filter(Boolean);
    parts.sort((a, b) => {
      const aMatch = [...keywords(a)].filter((w) => postingWords.has(w)).length;
      const bMatch = [...keywords(b)].filter((w) => postingWords.has(w)).length;
      return bMatch - aMatch;
    });
    return heading + parts.join(", ");
  });
}

export const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected", "Closed"] as const;

export function formatDayInZone(date: Date, timeZone = "UTC") {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function streak(days: string[], now = new Date(), timeZone = "UTC") {
  const active = new Set(days);
  const cursor = new Date(now);
  const day = () => formatDayInZone(cursor, timeZone);
  if (!active.has(day())) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let total = 0;
  while (active.has(day())) {
    total++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return total;
}
