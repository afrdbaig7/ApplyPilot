import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const db = new PrismaClient();

test("Group D: public agencies/fresher/compare pages, outreach drafts, opt-in profile, export & full cascade deletion", async ({
  page,
}) => {
  const uid = randomUUID().slice(0, 8);
  const email = `${uid}@example.test`;
  const slug = `qa-user-${uid}`;
  let createdUserId = "";

  try {
    // 1. Public pages (/agencies, /fresher, /compare/lazee-dev)
    await page.goto("/agencies");
    await expect(page.getByRole("heading", { name: /Technology staffing/i })).toBeVisible();
    await page.getByLabel("Filter agencies by name").fill("Turing");
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Turing" })).toBeVisible();

    await page.goto("/fresher");
    await expect(page.getByRole("heading", { name: /first engineering or analyst interview/i })).toBeVisible();

    await page.goto("/compare/lazee-dev");
    await expect(page.getByRole("heading", { name: /ApplyPilot vs lazee.dev/i })).toBeVisible();

    // 2. Sign up and populate workspace, public profile, answer bank, and saved search
    await page.goto("/signup?next=workspace");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(randomUUID());
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your workspace" })).toBeVisible();
    await page.waitForLoadState("networkidle");

    const userRow = await db.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
    createdUserId = userRow.id;

    await page.getByLabel("Version name").fill("QA Profile CV");
    await page
      .getByLabel("Resume text", { exact: true })
      .fill("Asha Nair\nExperience\nEngineer · Acme · 2024\n- Reduced latency by 15%\nSkills\nTypeScript, SQL");
    await page.getByRole("button", { name: "Save resume version" }).click();
    await expect(page.getByRole("link", { name: /QA Profile CV · View and export/ })).toBeVisible();

    const tracker = page.locator("#tracker");
    await tracker.getByLabel("Job title").fill("Backend Engineer");
    await tracker.getByLabel("Employer").fill("Acme");
    await tracker.getByLabel("Posting URL").fill(`https://example.com/job-${uid}`);
    await tracker.getByRole("button", { name: "Save posting" }).click();
    await tracker.getByText("Open application workspace").click();
    await page.waitForURL("**/workspace/application/*");
    await page.waitForLoadState("networkidle");

    // 3. Outreach drafting inside application workspace
    const outreach = page.locator("#outreach");
    await outreach.getByLabel("Recipient name").fill("Riya");
    await outreach.getByLabel("Message type").selectOption("connection_message");
    await expect(outreach.getByLabel("Recipient name")).toHaveValue("Riya");
    await expect(outreach.getByLabel("Message type")).toHaveValue("connection_message");
    await outreach.getByRole("button", { name: "Draft outreach from facts" }).click();
    await expect(outreach.getByLabel("Editable outreach message")).toHaveValue(/Hi Riya/);

    // 4. Opt-in public profile (disabled 404 -> published with hidden email -> noindex check)
    expect((await page.request.get(`/p/${slug}`)).status()).toBe(404);
    await page.goto("/workspace/account");
    await page.getByLabel("Publish my profile at /p/slug").check();
    await page.getByLabel("Profile handle (slug)").fill(slug);
    await page.getByLabel("Headline").fill("TypeScript & SQL Engineer");
    await page.getByRole("button", { name: "Save public profile" }).click();
    await expect(page.getByText(`Public profile saved at /p/${slug}.`)).toBeVisible();

    await page.goto(`/p/${slug}`);
    await expect(page.getByRole("heading", { name: "Asha Nair" })).toBeVisible();
    await expect(page.getByText("TypeScript & SQL Engineer")).toBeVisible();
    await expect(page.getByText(email)).toHaveCount(0);
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robotsMeta).toContain("noindex");

    // 5. Populate AnswerBank & SavedSearch and verify full JSON export + zero leftovers after deletion
    await db.savedSearch.create({
      data: { userId: createdUserId, query: "TypeScript", unsubToken: `unsub_${uid}` },
    });
    await db.answerBank.create({
      data: { userId: createdUserId, question: "Notice period", normalizedQ: "notice period", answer: "30 days" },
    });

    const exportRes = await page.request.get("/api/account/export");
    expect(exportRes.status()).toBe(200);
    const exported = await exportRes.json();
    expect(exported.profile.slug).toBe(slug);
    expect(exported.savedSearches).toHaveLength(1);
    expect(exported.answerBank).toHaveLength(1);
    expect(exported.resumes).toHaveLength(1);

    await page.goto("/workspace/account");
    await page.getByLabel(/Type DELETE/).fill("DELETE");
    await page.getByRole("button", { name: "Delete account permanently" }).click();
    await page.waitForURL("**/");

    expect(await db.user.count({ where: { id: createdUserId } })).toBe(0);
    expect(await db.profile.count({ where: { userId: createdUserId } })).toBe(0);
    expect(await db.savedSearch.count({ where: { userId: createdUserId } })).toBe(0);
    expect(await db.answerBank.count({ where: { userId: createdUserId } })).toBe(0);
    expect(await db.resume.count({ where: { userId: createdUserId } })).toBe(0);
    expect(await db.application.count({ where: { userId: createdUserId } })).toBe(0);
  } finally {
    if (createdUserId) {
      await db.user.deleteMany({ where: { id: createdUserId } });
    }
    await db.$disconnect();
  }
});
