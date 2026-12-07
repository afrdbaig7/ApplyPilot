import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const db = new PrismaClient();

test("public /jobs search, SEO JSON-LD, resume-ranked match, and one-click save to tracker", async ({
  page,
}) => {
  const uid = randomUUID().slice(0, 8);
  const companySlug = `acme-qa-${uid}`;
  const fresherUrl = `https://example.test/jobs/${uid}-fresher`;
  const seniorUrl = `https://example.test/jobs/${uid}-senior`;
  const email = `${uid}@example.test`;

  try {
    await db.job.createMany({
      data: [
        {
          source: "greenhouse",
          externalId: `qa-fresher-${uid}`,
          company: `Acme QA ${uid}`,
          companySlug,
          title: `Junior React Developer ${uid}`,
          location: "Bengaluru, India (Remote)",
          country: "India",
          remote: true,
          seniority: "entry",
          isFresher: true,
          employmentType: "full-time",
          skills: ["React", "TypeScript", "SQL"],
          url: fresherUrl,
          description: "Build interfaces with React, TypeScript, and PostgreSQL.",
          descriptionHtml: "<p>Build interfaces with <strong>React</strong>, TypeScript, and PostgreSQL.</p>",
        },
        {
          source: "lever",
          externalId: `qa-senior-${uid}`,
          company: `Beta Corp ${uid}`,
          companySlug: `beta-corp-${uid}`,
          title: `Staff Rust Architect ${uid}`,
          location: "San Francisco, CA",
          country: "United States",
          remote: false,
          seniority: "lead",
          isFresher: false,
          employmentType: "full-time",
          skills: ["Rust", "Kubernetes"],
          url: seniorUrl,
          description: "Systems engineering in Rust.",
          descriptionHtml: "<p>Systems engineering in Rust.</p>",
        },
      ],
    });

    await page.goto("/jobs");
    await page.getByLabel("Search jobs").fill(uid);
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.locator("article").getByRole("heading", { name: `Junior React Developer ${uid}` })).toBeVisible();
    await expect(page.locator("article").getByRole("heading", { name: `Staff Rust Architect ${uid}` })).toBeVisible();

    await page.getByRole("button", { name: "Fresher & Intern" }).click();
    await expect(page.locator("article").getByRole("heading", { name: `Junior React Developer ${uid}` })).toBeVisible();
    await expect(page.locator("article").getByRole("heading", { name: `Staff Rust Architect ${uid}` })).toHaveCount(0);

    await page.goto(`/jobs/company/${companySlug}`);
    await expect(page.getByRole("heading", { name: `Acme QA ${uid} Open Jobs` })).toBeVisible();
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLd).toContain("JobPosting");
    expect(jsonLd).toContain(`Junior React Developer ${uid}`);

    const sitemapRes = await page.request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain(`/jobs/company/${companySlug}`);

    const robotsRes = await page.request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("Sitemap:");

    // Sign up, save a resume with React & TypeScript, rank jobs, and save one to tracker.
    await page.goto("/signup?next=workspace");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(randomUUID());
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your workspace" })).toBeVisible();
    await page.waitForLoadState("networkidle");

    await page.getByLabel("Version name").fill("Frontend Resume");
    await page
      .getByLabel("Resume text", { exact: true })
      .fill("Experience\n- Built apps with React, TypeScript, and SQL\n\nSkills\nReact, TypeScript, SQL");
    await page.getByRole("button", { name: "Save resume version" }).click();
    await expect(page.getByRole("link", { name: /Frontend Resume · View and export/ })).toBeVisible();

    await page.goto(`/jobs?q=${encodeURIComponent(uid)}&sort=match`);
    await expect(page.getByText(/matches React/i).first()).toBeVisible();

    await page.getByRole("button", { name: "Save", exact: true }).first().click();
    await expect(page.getByRole("button", { name: "Saved", exact: true }).first()).toBeVisible();

    await page.goto("/workspace#tracker");
    await expect(page.locator("#tracker").getByText(`Junior React Developer ${uid}`)).toBeVisible();
  } finally {
    await db.user.deleteMany({ where: { email } });
    await db.job.deleteMany({ where: { url: { in: [fresherUrl, seniorUrl] } } });
    await db.$disconnect();
  }
});
