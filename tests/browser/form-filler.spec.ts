import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { unzipSync } from "fflate";

const EXTENSION_FILES = [
  "manifest.json",
  "autofill.js",
  "background.js",
  "content.js",
  "popup.html",
  "popup.js",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
];

function stripScripts(html: string) {
  return html
    .replace('<script src="autofill.js"></script>', "")
    .replace('<script src="popup.js"></script>', "");
}

test("the packaged form filler fills inputs, selects, radios, and persists resume across steps", async ({ page }) => {
  const html = stripScripts(await readFile("extension/popup.html", "utf8"));
  await page.setContent(html);
  await page.evaluate(() => {
    const target = document.createElement("section");
    target.innerHTML =
      '<label>Current employer<input id="employer"></label>' +
      '<label>Why this role?<textarea id="why"></textarea></label>' +
      '<label>City<select id="city"><option value=""></option><option value="P">Pune</option></select></label>' +
      '<fieldset><legend>Require visa sponsorship?</legend><label><input type="radio" name="sponsor" value="Yes"> Yes</label><label><input type="radio" name="sponsor" value="No" id="sponsor-no"> No</label></fieldset>' +
      '<label>Email<input type="email" id="existing" value="keep@example.test"></label>' +
      '<label>LinkedIn URL<input id="linkedin" placeholder="LinkedIn URL"></label>' +
      '<label>Resume<input id="cv" type="file"></label>';
    document.body.append(target);
    const store: Record<string, unknown> = {};
    (window as any).chrome = {
      storage: {
        local: {
          get: async (keys: string | string[]) => {
            const list = Array.isArray(keys) ? keys : [keys];
            return Object.fromEntries(list.map((k) => [k, store[k]]));
          },
          set: async (v: Record<string, unknown>) => Object.assign(store, v),
          remove: async (k: string) => {
            delete store[k];
          },
        },
      },
      tabs: { query: async () => [{ id: 1 }] },
      scripting: {
        executeScript: async ({ func, args = [], files }: any) => {
          if (files) return [];
          return [{ result: func(...args) }];
        },
      },
    };
  });
  await page.addScriptTag({ content: await readFile("extension/autofill.js", "utf8") });
  await page.addScriptTag({ content: await readFile("extension/popup.js", "utf8") });

  await page.locator('[name="organization"]').fill("Acme");
  await page.locator('[name="address-level2"]').fill("Pune");
  await page.locator('[name="linkedin"]').fill("https://linkedin.com/in/example");
  await page.getByText("ATS presets (work auth, CTC, notice, salary)").click();
  await page.locator('[name="sponsorship"]').fill("No");
  await page.locator('[name="answers"]').fill("Why this role? = I build reporting tools.");
  await page
    .locator("#resume-file")
    .setInputFiles({ name: "resume.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await expect(page.locator("#saved-resume-name")).toHaveText("Saved resume ready: resume.pdf");

  await page.getByRole("button", { name: "Fill this page", exact: true }).click();

  await expect(page.locator("#why")).toHaveValue("I build reporting tools.");
  await expect(page.locator("#city")).toHaveValue("P");
  await expect(page.locator("#employer")).toHaveValue("Acme");
  await expect(page.locator("#linkedin")).toHaveValue("https://linkedin.com/in/example");
  await expect(page.locator("#sponsor-no")).toBeChecked();
  await expect(page.locator("#existing")).toHaveValue("keep@example.test");
  await expect.poll(() => page.locator("#cv").evaluate((el: any) => el.files[0]?.name)).toBe("resume.pdf");
});

test("reads contact fields from page labels and keeps zip bundle synced", async ({ page }) => {
  const html = stripScripts(await readFile("extension/popup.html", "utf8"));
  await page.setContent(html);
  await page.evaluate(() => {
    const target = document.createElement("section");
    target.innerHTML =
      '<label>First name *<input id="fn" value="Asha"></label>' +
      '<label>Email<input type="email" id="em" value="asha@example.test"></label>' +
      '<label>Current employer<input id="co" value="Noor Labs"></label>';
    document.body.append(target);
    const store: Record<string, unknown> = {};
    (window as any).chrome = {
      storage: {
        local: {
          get: async (keys: string | string[]) => {
            const list = Array.isArray(keys) ? keys : [keys];
            return Object.fromEntries(list.map((k) => [k, store[k]]));
          },
          set: async (v: Record<string, unknown>) => Object.assign(store, v),
          remove: async (k: string) => {
            delete store[k];
          },
        },
      },
      tabs: { query: async () => [{ id: 1 }] },
      scripting: {
        executeScript: async ({ func, args = [], files }: any) => {
          if (files) return [];
          return [{ result: func(...args) }];
        },
      },
    };
  });
  await page.addScriptTag({ content: await readFile("extension/autofill.js", "utf8") });
  await page.addScriptTag({ content: await readFile("extension/popup.js", "utf8") });
  await page.getByRole("button", { name: "Read contact fields from this page", exact: true }).click();

  await expect(page.locator('[name="given-name"]')).toHaveValue("Asha");
  await expect(page.locator('[name="email"]')).toHaveValue("asha@example.test");
  await expect(page.locator('[name="organization"]')).toHaveValue("Noor Labs");

  const zip = unzipSync(new Uint8Array(await readFile("public/applypilot-form-filler.zip")));
  for (const name of EXTENSION_FILES) {
    expect(Buffer.from(zip[name])).toEqual(await readFile(`extension/${name}`));
  }
});

test("extension APIs sync workspace resumes, capture postings, and draft answers for signed-in users", async ({
  page,
}) => {
  const db = new PrismaClient();
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  try {
    expect((await page.request.get("/api/extension/workspace")).status()).toBe(401);

    await page.goto("/signup?next=workspace");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your workspace" })).toBeVisible();
    await page.waitForLoadState("networkidle");

    await page.getByLabel("Version name").fill("Platform CV");
    await page.getByLabel("Resume text", { exact: true }).fill("Experience\n- Built SQL and TypeScript pipelines cutting latency 35%");
    await page.getByRole("button", { name: "Save resume version" }).click();
    await expect(page.getByRole("link", { name: /Platform CV · View and export/ })).toBeVisible();

    const syncRes = await page.request.get("/api/extension/workspace");
    expect(syncRes.status()).toBe(200);
    const workspace = await syncRes.json();
    expect(workspace.user.email).toBe(email);
    expect(workspace.resumes[0].title).toBe("Platform CV");

    const captureRes = await page.request.post("/api/extension/capture", {
      data: {
        title: "Backend Engineer",
        company: "Acme Corp",
        url: "https://jobs.lever.co/acme/12345",
        description: "SQL and TypeScript required.",
      },
    });
    expect(captureRes.status()).toBe(200);
    const captured = await captureRes.json();
    expect(captured.ok).toBe(true);

    const answerRes = await page.request.post("/api/extension/answer", {
      data: {
        question: "Why are you a fit for this role?",
        jobTitle: "Backend Engineer",
        company: "Acme Corp",
        jobDescription: "SQL and TypeScript required.",
        resumeBody: workspace.resumes[0].body,
      },
    });
    expect(answerRes.status()).toBe(422);
    const unavailable = await answerRes.json();
    expect(unavailable.error).toBe("model_unavailable");

    const saveBankRes = await page.request.post("/api/extension/workspace", {
      data: {
        answerBankItem: {
          question: "Why are you a fit for this role?",
          answer: "I cut SQL pipeline latency by 35% in TypeScript production services.",
        },
      },
    });
    expect(saveBankRes.status()).toBe(200);

    const bankAnswerRes = await page.request.post("/api/extension/answer", {
      data: {
        question: "Why are you a fit for this role?",
        jobTitle: "Backend Engineer",
        company: "Acme Corp",
        jobDescription: "SQL and TypeScript required.",
        resumeBody: workspace.resumes[0].body,
      },
    });
    expect(bankAnswerRes.status()).toBe(200);
    const drafted = await bankAnswerRes.json();
    expect(drafted.source).toBe("answer_bank");
    expect(drafted.answer).toContain("35%");

    const markAppliedRes = await page.request.post("/api/extension/capture", {
      data: {
        title: "Backend Engineer",
        company: "Acme Corp",
        url: "https://jobs.lever.co/acme/12345",
        status: "Applied",
      },
    });
    expect(markAppliedRes.status()).toBe(200);

    await page.goto("/workspace");
    await expect(page.locator("#tracker").getByText("Backend Engineer")).toBeVisible();
  } finally {
    await db.user.deleteMany({ where: { email } });
    await db.$disconnect();
  }
});
