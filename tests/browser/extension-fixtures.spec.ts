import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";

const FAKE_PROFILE = {
  "given-name": "Asha",
  "family-name": "Nair",
  name: "Asha Nair",
  email: "asha@example.test",
  tel: "+91-9876543210",
  "address-level2": "Bengaluru",
  organization: "Acme Tech",
  linkedin: "https://linkedin.com/in/asha-nair",
  url: "https://github.com/asha-nair",
  "work-auth": "Yes",
  "notice-period": "30 days",
  relocate: "Yes",
};

const FAKE_RESUME = {
  name: "asha-resume.pdf",
  type: "application/pdf",
  data: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF").toString("base64"),
};

test.describe("ATS extension fixtures", () => {
  test("Greenhouse adapter builds review plan, protects EEO, attaches resume, and never submits", async ({ page }) => {
    await page.setContent(await readFile("tests/extension/fixtures/greenhouse.html", "utf8"));
    await page.addScriptTag({ path: "extension/autofill.js" });

    const out = await page.evaluate(
      ({ profile, resume }) => {
        const api = (window as any).ApplyPilotAutofill;
        const plan = api.buildReviewPlan(profile, "", resume);
        const beforeFillFirst = (document.getElementById("first_name") as HTMLInputElement).value;
        let submitted = false;
        document.getElementById("application_form")?.addEventListener("submit", (e) => {
          e.preventDefault();
          submitted = true;
        });
        const filled = api.fillApplicationPage(profile, {}, resume);
        return {
          adapterId: plan.adapterId,
          proposalCount: plan.proposals.length,
          beforeFillFirst,
          filledCount: filled.count,
          unansweredCount: filled.unansweredPrompts.length,
          first: (document.getElementById("first_name") as HTMLInputElement).value,
          email: (document.getElementById("email") as HTMLInputElement).value,
          auth: (document.getElementById("q_auth") as HTMLSelectElement).value,
          eeo: (document.getElementById("eeo_gender") as HTMLSelectElement).value,
          resumeFiles: (document.getElementById("resume") as HTMLInputElement).files?.length ?? 0,
          submitted,
        };
      },
      { profile: FAKE_PROFILE, resume: FAKE_RESUME },
    );

    expect(out.adapterId).toBe("greenhouse");
    expect(out.beforeFillFirst).toBe("");
    expect(out.proposalCount).toBeGreaterThanOrEqual(5);
    expect(out.first).toBe("Asha");
    expect(out.email).toBe("asha@example.test");
    expect(out.auth).toBe("1");
    expect(out.eeo).toBe("");
    expect(out.resumeFiles).toBe(1);
    expect(out.unansweredCount).toBe(1);
    expect(out.submitted).toBe(false);
  });

  test("Lever, Ashby, SmartRecruiters, and Workable adapters fill profile, answer bank, and resumes cleanly", async ({
    page,
  }) => {
    const scenarios = [
      {
        fixture: "tests/extension/fixtures/lever.html",
        adapter: "lever",
        checks: [
          ['input[name="name"]', "Asha Nair"],
          ['input[name="org"]', "Acme Tech"],
          ['input[name="urls[LinkedIn]"]', "https://linkedin.com/in/asha-nair"],
          ['input[name="cards[0][field0]"]', "30 days"],
        ],
      },
      {
        fixture: "tests/extension/fixtures/ashby.html",
        adapter: "ashby",
        checks: [
          ['input[name="_systemfield_name"]', "Asha Nair"],
          ['input[name="_systemfield_email"]', "asha@example.test"],
          ['#ashby_relocate', "Yes"],
        ],
      },
      {
        fixture: "tests/extension/fixtures/smartrecruiters.html",
        adapter: "smartrecruiters",
        checks: [
          ['input[name="firstName"]', "Asha"],
          ['input[name="lastName"]', "Nair"],
          ['input[name="city"]', "Bengaluru"],
        ],
      },
      {
        fixture: "tests/extension/fixtures/workable.html",
        adapter: "workable",
        checks: [
          ['input[name="firstname"]', "Asha"],
          ['input[name="company"]', "Acme Tech"],
        ],
      },
    ];

    for (const s of scenarios) {
      await page.setContent(await readFile(s.fixture, "utf8"));
      await page.addScriptTag({ path: "extension/autofill.js" });
      const res = await page.evaluate(
        ({ profile, resume, selectors }) => {
          const api = (window as any).ApplyPilotAutofill;
          const result = api.fillApplicationPage(profile, {}, resume, {
            answerBank: [{ question: "Notice period", answer: "30 days" }],
          });
          const values = Object.fromEntries(
            selectors.map(([sel]: [string]) => [sel, (document.querySelector(sel) as HTMLInputElement)?.value]),
          );
          const files = (document.querySelector('input[type="file"]') as HTMLInputElement)?.files?.length ?? 0;
          return { adapterId: result.adapterId, values, files };
        },
        { profile: FAKE_PROFILE, resume: FAKE_RESUME, selectors: s.checks },
      );

      expect(res.adapterId).toBe(s.adapter);
      expect(res.files).toBe(1);
      for (const [sel, expected] of s.checks) {
        expect(res.values[sel], `${s.adapter} -> ${sel}`).toBe(expected);
      }
    }
  });

  test("Workday adapter fills Shadow DOM fields in Step 2, extracts fallback job metadata, and flags Step 3+", async ({
    page,
  }) => {
    await page.setContent(await readFile("tests/extension/fixtures/workday.html", "utf8"));
    await page.addScriptTag({ path: "extension/autofill.js" });

    const step2 = await page.evaluate(
      ({ profile, resume }) => {
        const api = (window as any).ApplyPilotAutofill;
        const job = api.extractJobContext(document, location);
        const fill = api.fillApplicationPage(profile, {}, resume);
        const shadowEmail = (
          document.getElementById("shadow-host")?.shadowRoot?.getElementById("wd_email_shadow") as HTMLInputElement
        )?.value;
        return {
          adapterId: fill.adapterId,
          unsupported: fill.unsupportedStepNotice,
          first: (document.getElementById("wd_first") as HTMLInputElement).value,
          city: (document.getElementById("wd_city") as HTMLInputElement).value,
          shadowEmail,
          job,
        };
      },
      { profile: FAKE_PROFILE, resume: FAKE_RESUME },
    );

    expect(step2.adapterId).toBe("workday");
    expect(step2.unsupported).toBe("");
    expect(step2.first).toBe("Asha");
    expect(step2.city).toBe("Bengaluru");
    expect(step2.shadowEmail).toBe("asha@example.test");
    expect(step2.job.title).toBe("Backend Developer");
    expect(step2.job.company).toBe("Northwind");

    // Step 3+ ("My Experience") must show unsupported notice instead of guessing.
    await page.evaluate(() => {
      document.getElementById("wd_first")?.remove();
      document.querySelector('[data-automation-id="progressBar"]')!.textContent = "Step 3 of 5: My Experience";
    });
    const step3 = await page.evaluate(
      ({ profile }) => (window as any).ApplyPilotAutofill.buildReviewPlan(profile, "", null),
      { profile: FAKE_PROFILE },
    );
    expect(step3.unsupportedStepNotice).toContain("My Information");
  });

  test("Firefox MV3 zip bundle includes gecko manifest, background scripts, and sidebar_action", async () => {
    const zip = unzipSync(new Uint8Array(await readFile("public/applypilot-copilot-firefox.zip")));
    const manifest = JSON.parse(Buffer.from(zip["manifest.json"]).toString("utf8"));
    expect(manifest.browser_specific_settings?.gecko?.id).toBe("copilot@applypilot.app");
    expect(manifest.background?.scripts).toEqual(["background.js"]);
    expect(manifest.sidebar_action?.default_panel).toBe("sidepanel.html");
    expect(manifest.permissions).not.toContain("sidePanel");
  });
});
