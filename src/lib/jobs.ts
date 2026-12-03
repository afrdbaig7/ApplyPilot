import { z } from "zod";
export const boards = [{ slug: "zoox", name: "Zoox" }, {slug:"wealthsimple",name:"Wealthsimple"}, { slug: "palantir", name: "Palantir" }, { slug: "spotify", name: "Spotify" }];
const posting = z.object({
  text: z.string(), hostedUrl: z.url().startsWith("https://"), descriptionPlain: z.string().nullish(),
  categories: z.object({ location: z.string().optional() }).optional(),
  salaryRange: z.object({ currency: z.string(), interval: z.string(), min: z.number(), max: z.number() }).nullish(),
});
export async function loadJobs() {
  const feeds = await Promise.allSettled(boards.map(async board => {
    const res = await fetch("https://api.lever.co/v0/postings/" + board.slug + "?mode=json&limit=100", { next: { revalidate: 900 }, signal: AbortSignal.timeout(6500) });
    if (!res.ok) throw new Error("Board unavailable");
    const rows = z.array(z.unknown()).parse(await res.json());
    return rows.flatMap(row => {
      const item = posting.safeParse(row);
      if (!item.success) return [];
      const { text, hostedUrl, categories, salaryRange, descriptionPlain } = item.data;
      return [{ company: board.name, title: text, url: hostedUrl, location: categories?.location ?? "", salary: salaryRange ?? null, description: (descriptionPlain ?? "").slice(0, 10000) }];
    });
  }));
  const rows=feeds.flatMap(result=>result.status==="fulfilled"?result.value:[]);
  return {checkedAt:new Date().toISOString(),jobs:[...new Map(rows.map(j=>[j.url,j])).values()],
    unavailable: boards.filter((_, i) => feeds[i].status === "rejected").map(b => b.name) };
}
