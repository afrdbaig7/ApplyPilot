import { db } from "./db";

export type SeedStaffingFirm = {
  slug: string;
  name: string;
  website: string;
  specialties: string[];
  regions: string[];
  sourceUrl: string;
  verifiedAt: string;
};

// Company-level entries compiled from public agency websites (no personal recruiter contacts).
export const CURATED_AGENCIES: SeedStaffingFirm[] = [
  { slug: "turing", name: "Turing", website: "https://www.turing.com", specialties: ["Engineering", "AI/ML", "Data"], regions: ["India", "US", "Remote", "Global"], sourceUrl: "https://www.turing.com/jobs", verifiedAt: "2026-12-07" },
  { slug: "toptal", name: "Toptal", website: "https://www.toptal.com", specialties: ["Engineering", "Product", "Contract"], regions: ["Remote", "Global"], sourceUrl: "https://www.toptal.com/talent", verifiedAt: "2026-12-07" },
  { slug: "andela", name: "Andela", website: "https://www.andela.com", specialties: ["Engineering", "Data", "Contract"], regions: ["Remote", "Global"], sourceUrl: "https://www.andela.com/talent", verifiedAt: "2026-12-07" },
  { slug: "robert-half", name: "Robert Half", website: "https://www.roberthalf.com", specialties: ["Engineering", "Finance", "Contract"], regions: ["US", "UK", "Global"], sourceUrl: "https://www.roberthalf.com/us/en/jobs", verifiedAt: "2026-12-07" },
  { slug: "randstad-digital", name: "Randstad Digital", website: "https://www.randstaddigital.com", specialties: ["Engineering", "Data", "Cloud"], regions: ["India", "US", "UK", "Global"], sourceUrl: "https://www.randstaddigital.com/careers", verifiedAt: "2026-12-07" },
  { slug: "teksystems", name: "TEKsystems", website: "https://www.teksystems.com", specialties: ["Engineering", "Cloud", "Contract"], regions: ["India", "US", "UK", "Global"], sourceUrl: "https://www.teksystems.com/en/careers", verifiedAt: "2026-12-07" },
  { slug: "michael-page-india", name: "Michael Page India", website: "https://www.michaelpage.co.in", specialties: ["Engineering", "Product", "Finance"], regions: ["India", "Global"], sourceUrl: "https://www.michaelpage.co.in/jobs", verifiedAt: "2026-12-07" },
  { slug: "hays-tech", name: "Hays", website: "https://www.hays.com", specialties: ["Engineering", "Data", "Contract"], regions: ["UK", "US", "Global"], sourceUrl: "https://www.hays.com/tech", verifiedAt: "2026-12-07" },
  { slug: "teamlease-digital", name: "TeamLease Digital", website: "https://www.teamleasedigital.com", specialties: ["Engineering", "Data", "Contract"], regions: ["India"], sourceUrl: "https://www.teamleasedigital.com", verifiedAt: "2026-12-07" },
  { slug: "quess-it-staffing", name: "Quess Corp IT Staffing", website: "https://www.quesscorp.com", specialties: ["Engineering", "Contract"], regions: ["India"], sourceUrl: "https://www.quesscorp.com/technology-solutions/", verifiedAt: "2026-12-07" },
  { slug: "adecco-india", name: "Adecco India", website: "https://www.adecco.co.in", specialties: ["Engineering", "Operations", "Contract"], regions: ["India", "Global"], sourceUrl: "https://www.adecco.co.in/jobs/", verifiedAt: "2026-12-07" },
  { slug: "kelly-services", name: "Kelly", website: "https://www.kellyservices.com", specialties: ["Engineering", "Science", "Contract"], regions: ["US", "Global"], sourceUrl: "https://www.kellyservices.com/global/careers/", verifiedAt: "2026-12-07" },
  { slug: "kforce", name: "Kforce", website: "https://www.kforce.com", specialties: ["Engineering", "Data", "Contract"], regions: ["US"], sourceUrl: "https://www.kforce.com/find-work/", verifiedAt: "2026-12-07" },
  { slug: "insight-global", name: "Insight Global", website: "https://insightglobal.com", specialties: ["Engineering", "Cloud", "Contract"], regions: ["US", "UK", "India"], sourceUrl: "https://jobs.insightglobal.com/", verifiedAt: "2026-12-07" },
  { slug: "apex-systems", name: "Apex Systems", website: "https://www.apexsystems.com", specialties: ["Engineering", "Cybersecurity", "Data"], regions: ["US", "India", "Global"], sourceUrl: "https://www.apexsystems.com/careers", verifiedAt: "2026-12-07" },
  { slug: "korn-ferry", name: "Korn Ferry", website: "https://www.kornferry.com", specialties: ["Executive", "Product", "Engineering"], regions: ["India", "US", "UK", "Global"], sourceUrl: "https://www.kornferry.com/careers", verifiedAt: "2026-12-07" },
  { slug: "robert-walters", name: "Robert Walters", website: "https://www.robertwaltersgroup.com", specialties: ["Engineering", "Finance", "Product"], regions: ["UK", "India", "Global"], sourceUrl: "https://www.robertwalters.co.in", verifiedAt: "2026-12-07" },
  { slug: "spencer-stuart", name: "Spencer Stuart", website: "https://www.spencerstuart.com", specialties: ["Executive", "Product"], regions: ["US", "UK", "India", "Global"], sourceUrl: "https://www.spencerstuart.com/who-we-are", verifiedAt: "2026-12-07" },
  { slug: "russell-reynolds", name: "Russell Reynolds Associates", website: "https://www.russellreynolds.com", specialties: ["Executive", "Engineering"], regions: ["US", "UK", "India", "Global"], sourceUrl: "https://www.russellreynolds.com/en/contact", verifiedAt: "2026-12-07" },
  { slug: "egon-zehnder", name: "Egon Zehnder", website: "https://www.egonzehnder.com", specialties: ["Executive"], regions: ["India", "US", "UK", "Global"], sourceUrl: "https://www.egonzehnder.com/offices", verifiedAt: "2026-12-07" },
  { slug: "hired-by-lhh", name: "LHH", website: "https://www.lhh.com", specialties: ["Engineering", "Executive", "Product"], regions: ["US", "UK", "Global"], sourceUrl: "https://www.lhh.com/us/en/search-jobs", verifiedAt: "2026-12-07" },
  { slug: "manpowergroup", name: "ManpowerGroup / Experis", website: "https://www.experis.com", specialties: ["Engineering", "Cloud", "Contract"], regions: ["India", "US", "UK", "Global"], sourceUrl: "https://www.experis.com/en/jobs", verifiedAt: "2026-12-07" },
  { slug: "collabera", name: "Collabera", website: "https://www.collabera.com", specialties: ["Engineering", "Data", "Contract"], regions: ["India", "US"], sourceUrl: "https://www.collabera.com/jobs/", verifiedAt: "2026-12-07" },
  { slug: "xpheno", name: "Xpheno", website: "https://www.xpheno.com", specialties: ["Engineering", "Product", "Data"], regions: ["India"], sourceUrl: "https://www.xpheno.com", verifiedAt: "2026-12-07" },
  { slug: "ciell-hr", name: "CIEL HR", website: "https://www.cielhr.com", specialties: ["Engineering", "Operations", "Contract"], regions: ["India"], sourceUrl: "https://www.cielhr.com", verifiedAt: "2026-12-07" },
  { slug: "abc-consultants", name: "ABC Consultants", website: "https://www.abcconsultants.in", specialties: ["Engineering", "Executive", "Operations"], regions: ["India"], sourceUrl: "https://www.abcconsultants.in", verifiedAt: "2026-12-07" },
  { slug: "flexiple", name: "Flexiple", website: "https://flexiple.com", specialties: ["Engineering", "Design", "Contract"], regions: ["India", "Remote", "Global"], sourceUrl: "https://flexiple.com/freelance-jobs", verifiedAt: "2026-12-07" },
  { slug: "uplers", name: "Uplers", website: "https://www.uplers.com", specialties: ["Engineering", "AI/ML", "Remote"], regions: ["India", "Remote", "Global"], sourceUrl: "https://www.uplers.com/talent/", verifiedAt: "2026-12-07" },
  { slug: "instahyre", name: "Instahyre", website: "https://www.instahyre.com", specialties: ["Engineering", "Product", "Data"], regions: ["India"], sourceUrl: "https://www.instahyre.com/candidate/opportunities/", verifiedAt: "2026-12-07" },
  { slug: "cutshort", name: "Cutshort", website: "https://cutshort.io", specialties: ["Engineering", "Product", "Data"], regions: ["India", "Remote"], sourceUrl: "https://cutshort.io/jobs", verifiedAt: "2026-12-07" },
  { slug: "wellfound-talent", name: "Wellfound", website: "https://wellfound.com", specialties: ["Engineering", "Product", "Design"], regions: ["US", "India", "Remote", "Global"], sourceUrl: "https://wellfound.com/jobs", verifiedAt: "2026-12-07" },
  { slug: "harvey-nash", name: "Harvey Nash", website: "https://www.harveynash.com", specialties: ["Engineering", "Cybersecurity", "Contract"], regions: ["UK", "US", "Global"], sourceUrl: "https://www.harveynash.com/jobs", verifiedAt: "2026-12-07" },
];

export async function ensureStaffingFirms() {
  await db.staffingFirm.createMany({
    data: CURATED_AGENCIES.map((f) => ({
      slug: f.slug,
      name: f.name,
      website: f.website,
      specialties: f.specialties,
      regions: f.regions,
      sourceUrl: f.sourceUrl,
      verifiedAt: new Date(f.verifiedAt),
      hidden: false,
    })),
    skipDuplicates: true,
  });
}

export async function listStaffingFirms(filters?: {
  q?: string;
  region?: string;
  specialty?: string;
}) {
  await ensureStaffingFirms();
  const q = filters?.q?.trim();
  const region = filters?.region?.trim();
  const specialty = filters?.specialty?.trim();

  return db.staffingFirm.findMany({
    where: {
      hidden: false,
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
      ...(region && region !== "all" ? { regions: { has: region } } : {}),
      ...(specialty && specialty !== "all" ? { specialties: { has: specialty } } : {}),
    },
    orderBy: { name: "asc" },
  });
}
