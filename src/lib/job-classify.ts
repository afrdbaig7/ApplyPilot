export type JobSeniority = "intern" | "entry" | "mid" | "senior" | "lead";
export type EmploymentType = "full-time" | "internship" | "contract" | "part-time";

export type JobClassification = {
  isFresher: boolean;
  seniority: JobSeniority;
  remote: boolean;
  country: string;
  employmentType: EmploymentType;
  skills: string[];
};

const SKILL_PATTERNS: [string, RegExp][] = [
  ["TypeScript", /\btypescript\b|\bts\b/i],
  ["JavaScript", /\bjavascript\b|\becmascript\b/i],
  ["React", /\breact(?:\.js|js)?\b/i],
  ["Next.js", /\bnext\.?js\b/i],
  ["Node.js", /\bnode(?:\.js|js)?\b/i],
  ["Python", /\bpython\b/i],
  ["Java", /\bjava\b(?!script)/i],
  ["Go", /\bgolang\b|\bgo\s+(?:developer|engineer|backend|services)\b/i],
  ["Rust", /\brust\b/i],
  ["C++", /\bc\+\+\b|\bcpp\b/i],
  ["C#", /\bc#\b|\.net\b/i],
  ["SQL", /\bsql\b|\bpostgres(?:ql)?\b|\bmysql\b|\bsqlite\b/i],
  ["MongoDB", /\bmongodb\b|\bmongo\b/i],
  ["Redis", /\bredis\b/i],
  ["Kafka", /\bkafka\b/i],
  ["GraphQL", /\bgraphql\b/i],
  ["REST API", /\brest\s*apis?\b|\brestful\b/i],
  ["AWS", /\baws\b|\bamazon web services\b|\bec2\b|\bs3\b|\blambda\b/i],
  ["GCP", /\bgcp\b|\bgoogle cloud\b/i],
  ["Azure", /\bazure\b/i],
  ["Docker", /\bdocker\b|\bcontainers?\b/i],
  ["Kubernetes", /\bkubernetes\b|\bk8s\b/i],
  ["Terraform", /\bterraform\b/i],
  ["CI/CD", /\bci\/?cd\b|\bgithub actions\b/i],
  ["Git", /\bgit\b/i],
  ["Tailwind CSS", /\btailwind\b/i],
  ["CSS", /\bcss\b|\bscss\b/i],
  ["HTML", /\bhtml5?\b/i],
  ["Figma", /\bfigma\b/i],
  ["Product Management", /\bproduct management\b|\broadmap\b|\bprd\b/i],
  ["Excel", /\bexcel\b|\bspreadsheets?\b/i],
  ["Tableau", /\btableau\b/i],
  ["Power BI", /\bpower\s*bi\b/i],
  ["Machine Learning", /\bmachine learning\b|\bdeep learning\b|\bml\b/i],
  ["PyTorch", /\bpytorch\b/i],
  ["TensorFlow", /\btensorflow\b/i],
  ["LLM", /\bllms?\b|\brag\b|\blangchain\b|\bgenerative ai\b/i],
  ["Playwright", /\bplaywright\b/i],
  ["Selenium", /\bselenium\b/i],
  ["Linux", /\blinux\b|\bunix\b/i],
  ["Spark", /\bspark\b|\bpyspark\b/i],
  ["dbt", /\bdbt\b/i],
  ["Snowflake", /\bsnowflake\b/i],
  ["Flutter", /\bflutter\b/i],
  ["React Native", /\breact native\b/i],
  ["Kotlin", /\bkotlin\b/i],
  ["Swift", /\bswift\b/i],
  ["Ruby", /\bruby\b|\brails\b/i],
  ["PHP", /\bphp\b|\blaravel\b/i],
];

const INDIA_CITIES =
  /\b(india|bengaluru|bangalore|mumbai|delhi|ncr|gurgaon|gurugram|noida|hyderabad|pune|chennai|kolkata|ahmedabad|jaipur|kochi|indore|chandigarh|bhubaneswar)\b/i;
const US_LOCATIONS =
  /\b(united states|usa|u\.s\.|san francisco|new york|nyc|seattle|austin|boston|chicago|los angeles|california|texas|washington|mountain view|palo alto|menlo park|remote\s*-\s*us|remote,\s*us)\b/i;
const UK_LOCATIONS = /\b(united kingdom|uk|london|manchester|edinburgh|cambridge|bristol)\b/i;
const CANADA_LOCATIONS = /\b(canada|toronto|vancouver|montreal|ottawa|waterloo)\b/i;
const GERMANY_LOCATIONS = /\b(germany|berlin|munich|hamburg|frankfurt)\b/i;
const SINGAPORE_LOCATIONS = /\bsingapore\b/i;

export function extractSkills(text: string): string[] {
  const found: string[] = [];
  for (const [label, regex] of SKILL_PATTERNS) {
    if (regex.test(text)) found.push(label);
  }
  return found;
}

export function deriveCountry(location: string, title = "", description = ""): string {
  const primary = `${location} ${title}`;
  if (INDIA_CITIES.test(primary)) return "India";
  if (US_LOCATIONS.test(primary)) return "United States";
  if (UK_LOCATIONS.test(primary)) return "United Kingdom";
  if (CANADA_LOCATIONS.test(primary)) return "Canada";
  if (GERMANY_LOCATIONS.test(primary)) return "Germany";
  if (SINGAPORE_LOCATIONS.test(primary)) return "Singapore";

  // Secondary check against description only if location gave no clear region
  if (INDIA_CITIES.test(description)) return "India";
  if (US_LOCATIONS.test(description)) return "United States";
  if (UK_LOCATIONS.test(description)) return "United Kingdom";
  if (CANADA_LOCATIONS.test(description)) return "Canada";
  return "Global";
}

export function deriveEmploymentType(title: string, location = "", description = ""): EmploymentType {
  if (/\b(intern|internship|apprentice|co-op|summer analyst|trainee)\b/i.test(title)) {
    return "internship";
  }
  if (/\b(contract|contractor|freelance|fixed[- ]term|consultant)\b/i.test(title)) {
    return "contract";
  }
  if (/\bpart[- ]?time\b/i.test(`${title} ${location}`)) {
    return "part-time";
  }
  if (/\binternship duration\b/i.test(description) && /\bintern\b/i.test(title)) {
    return "internship";
  }
  return "full-time";
}

export function deriveSeniority(title: string, description = ""): { seniority: JobSeniority; isFresher: boolean } {
  const cleanTitle = title.trim();

  if (/\b(intern|internship|apprentice|co-op|trainee)\b/i.test(cleanTitle)) {
    return { seniority: "intern", isFresher: true };
  }
  if (
    /\b(staff|principal|distinguished|director|vp|vice president|head of|chief|architect|engineering manager|em)\b/i.test(
      cleanTitle,
    )
  ) {
    return { seniority: "lead", isFresher: false };
  }
  if (/\b(senior|sr\.?|lead|iii|l5|l6|sde[- ]?iii|sde[- ]?3)\b/i.test(cleanTitle)) {
    return { seniority: "senior", isFresher: false };
  }
  if (
    /\b(fresher|freshers|new grad|graduate|campus|junior|jr\.?|associate|entry[- ]level|sde[- ]?1|sde[- ]?i|software engineer\s*i\b|engineer\s*i\b|analyst\s*i\b|level\s*1)\b/i.test(
      cleanTitle,
    )
  ) {
    return { seniority: "entry", isFresher: true };
  }

  // Fallback on explicit 0-2 years signals inside description when title has no seniority marker
  if (
    /\b(0[-–]1|0[-–]2|1\+|0\+|fresh graduates?|recent graduates?|entry[- ]level)\b/i.test(description) &&
    !/\b([3-9]\+|[3-9]\s*-\s*\d+\s*years|senior|staff|lead)\b/i.test(cleanTitle)
  ) {
    return { seniority: "entry", isFresher: true };
  }

  return { seniority: "mid", isFresher: false };
}

export function deriveRemote(location: string, title = "", description = ""): boolean {
  if (/\b(remote|work from home|wfh|distributed|anywhere)\b/i.test(`${location} ${title}`)) {
    return true;
  }
  if (/\bfully remote\b|\b100% remote\b/i.test(description)) {
    return true;
  }
  return false;
}

export function classifyJob(input: {
  title: string;
  location?: string;
  description?: string;
}): JobClassification {
  const title = input.title ?? "";
  const location = input.location ?? "";
  const description = input.description ?? "";

  const employmentType = deriveEmploymentType(title, location, description);
  const { seniority, isFresher } = deriveSeniority(title, description);
  const remote = deriveRemote(location, title, description);
  const country = deriveCountry(location, title, description);
  const skills = extractSkills(`${title}\n${description}`);

  return {
    isFresher,
    seniority,
    remote,
    country,
    employmentType,
    skills,
  };
}
