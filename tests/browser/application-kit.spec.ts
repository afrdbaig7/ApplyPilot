import { test, expect } from "@playwright/test";
import { Document, Packer, Paragraph, PageBreak } from "docx";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
test("import, restore a draft, review a match and keep the application history", async ({ page }) => {
    const email = randomUUID() + "@example.test";
    try {
        await page.goto("/signup?next=workspace"); await page.getByLabel("Email", { exact: true }).fill(email);
        await page.getByLabel("Password", { exact: true }).fill(randomUUID()); await page.getByRole("button", { name: "Create account", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Your workspace" })).toBeVisible();
        await page.waitForLoadState("networkidle");
        const file = await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph("Experience"), new Paragraph("Responsible for building SQL reports in 2024"), new Paragraph({ children: [new PageBreak()] }), new Paragraph("Education"), new Paragraph("Degree in 2020")] }] }));
        const upload = page.getByLabel("Import resume");
        await upload.setInputFiles({ name: "resume.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: file });
        await expect(page.getByRole("textbox", { name: "Resume text", exact: true })).toHaveValue(/Degree in 2020/);
        await page.getByLabel("Version name").fill("Original"); await page.getByRole("combobox", { name: "Template", exact: true }).selectOption("Modern");
        await expect(page.getByText("Draft saved", { exact: true })).toBeVisible(); await page.reload(); await expect(page.getByLabel("Version name")).toHaveValue("Original");
        await page.getByRole("button", { name: "Save resume version" }).click(); const link = page.getByRole("link", { name: /Original · View and export/ });
        await expect(link).toBeVisible(); const path = await link.getAttribute("href"); const pdf = await page.request.get(path + "/download?format=pdf");
        expect(pdf.status()).toBe(200);
        const toolsPage = await page.context().newPage(); await toolsPage.goto("/workspace/tools#ats");
        const ats = toolsPage.locator("#ats"); const result = ats.getByText("Resume writing score");
        const atsUpload = ats.getByLabel("Upload resume for ATS check");
        await expect(result).toHaveCount(0);
        await atsUpload.setInputFiles({ name: "resume.pdf", mimeType: "application/pdf", buffer: await pdf.body() });
        await expect(result).toBeVisible(); await expect(ats.getByRole("textbox", { name: "Extracted resume text" })).toHaveValue(/SQL reports/);
        await atsUpload.setInputFiles({ name: "empty.txt", mimeType: "text/plain", buffer: Buffer.from("   ") });
        await expect(ats.getByRole("alert")).toBeVisible(); await expect(result).toHaveCount(0);
        await atsUpload.setInputFiles({ name: "resume.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: file });
        await expect(result).toBeVisible(); await toolsPage.close();
        await upload.setInputFiles({ name: "resume.pdf", mimeType: "application/pdf", buffer: await pdf.body() });
        await expect(page.getByText("Imported. Review the text below.")).toBeVisible(); await expect(page.getByRole("textbox", { name: "Resume text", exact: true })).toHaveValue(/SQL reports[\s\S]*2020/);
        const tracker = page.locator("#tracker"); await tracker.getByLabel("Job title").fill("Analyst"); await tracker.getByLabel("Employer").fill("Acme");
        await tracker.getByLabel("Posting URL").fill("https://example.com/analyst"); await tracker.getByLabel("Job description").fill("SQL required. Python preferred.");
        await tracker.getByRole("button", { name: "Save posting" }).click(); await tracker.getByLabel("Resume used").selectOption({ label: "Original" });
        for (const stage of ["Applied", "Interview", "Offer"] as const) { await tracker.getByLabel("Stage").selectOption(stage); await tracker.getByRole("button", { name: "Update application" }).click(); await expect(tracker.getByRole("button", { name: "Update application" })).toBeEnabled(); await expect.poll(() => db.stageEvent.count({ where: { stage, application: { user: { email } } } })).toBe(1); }
        await tracker.getByText("Open application workspace").click(); await expect(page.getByText("No matching passage found", { exact: false }).first()).toBeVisible();
        await page.getByRole("button", { name: "Accept edit" }).click(); await page.getByRole("button", { name: "Save tailored version" }).click();
        await expect(page.getByText("Resume version saved.")).toBeVisible(); await page.getByLabel("Verified achievement").fill("Reduced query time by 12%."); await page.getByRole("button", { name: "Save achievement" }).click();
        await page.getByLabel("Reduced query time by 12%.").check(); await page.getByRole("button", { name: "Draft from my evidence" }).click(); await page.getByRole("button", { name: "Save letter" }).click();
        await expect(page.getByText("Download letter PDF")).toBeVisible(); await page.getByLabel("Follow-up date").fill("2027-01-05"); await page.getByRole("button", { name: "Save reminder" }).click();
        const calendar = page.getByText("Add to calendar"); await expect(calendar).toBeVisible(); const href = await calendar.evaluate(el => (el as HTMLAnchorElement).href); expect(await (await page.request.get(href)).text()).toContain("DTSTART;VALUE=DATE:20270105");
        await page.reload(); await expect(page.getByRole("textbox", { name: "Letter", exact: true })).toHaveValue(/Reduced query time/);
    } finally { await db.user.deleteMany({ where: { email } }); await db.$disconnect(); }
});
