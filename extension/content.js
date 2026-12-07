(function () {
  if (window !== window.top) return;
  if (document.getElementById("applypilot-copilot-root")) return;

  const ATS_HOST =
    /(lever\.co|greenhouse\.io|ashbyhq\.com|myworkdayjobs\.com|smartrecruiters\.com|workable\.com|icims\.com|jobvite\.com|bamboohr\.com|indeed\.com|naukri\.com|wellfound\.com)/i;

  async function isApplyPilotPage() {
    const { appOrigin } = await chrome.storage.local.get("appOrigin");
    const configured = appOrigin || globalThis.APPLYPILOT_DEFAULT_ORIGIN || "http://localhost:3000";
    let expectedHost = "localhost";
    try {
      expectedHost = new URL(configured).host;
    } catch {
      // Keep default.
    }
    return (
      (location.host === expectedHost || location.hostname === "applypilot.app") &&
      /^\/($|login|signup|workspace|enter|jobs)/.test(location.pathname)
    );
  }

  async function isLikelyApplicationPage() {
    if (await isApplyPilotPage()) return false;
    if (ATS_HOST.test(location.hostname)) return true;
    if (/linkedin\.com/i.test(location.hostname) && /\/jobs\//i.test(location.pathname)) return true;
    const inputs = [...document.querySelectorAll("input,textarea,select")];
    const hasFile = inputs.some(
      (el) => el.type === "file" && /resume|cv|pdf|doc/i.test([el.name, el.id, el.accept, el.labels?.[0]?.textContent].join(" "))
    );
    const hasContact =
      inputs.some((el) => el.type === "email" || /email/i.test(el.name + el.id)) &&
      inputs.some((el) => /name|phone|linkedin/i.test(el.name + el.id + (el.labels?.[0]?.textContent || "")));
    return hasFile || hasContact;
  }

  async function init() {
    const { showFloatingWidget } = await chrome.storage.local.get("showFloatingWidget");
    if (showFloatingWidget === false || !(await isLikelyApplicationPage())) return;

    const host = document.createElement("div");
    host.id = "applypilot-copilot-root";
    host.style.cssText = "position:fixed;right:18px;bottom:18px;z-index:2147483647;font-family:system-ui,sans-serif;";
    const shadow = host.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        .pill { display:flex;align-items:center;gap:8px;background:#14534c;color:#fff;border:none;border-radius:999px;padding:10px 15px;font:600 13px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(14,21,23,.24); }
        .pill:hover { background:#0f3f39; }
        .card { width:290px;background:#fff;color:#152827;border:1px solid #d2dedb;border-radius:12px;padding:14px;box-shadow:0 12px 34px rgba(14,21,23,.2);display:none;gap:8px;flex-direction:column;font:13px/1.4 system-ui,sans-serif; }
        .card.open { display:flex; }
        .head { display:flex;align-items:center;justify-content:space-between;font-weight:700;font-size:14px; }
        .close { background:none;border:none;color:#556b68;font-size:16px;cursor:pointer;padding:2px 6px; }
        .btn { width:100%;padding:8px 10px;border-radius:7px;border:1px solid #14534c;background:#14534c;color:#fff;font:600 12.5px system-ui,sans-serif;cursor:pointer;text-align:center; }
        .btn.sec { background:#f3f7f6;color:#152827;border-color:#cbd8d5;font-weight:500; }
        .btn:disabled { opacity:.6;cursor:default; }
        .status { font-size:11.5px;color:#14534c;min-height:16px;margin:0; }
        .meta { font-size:11px;color:#556b68;margin:0; }
      </style>
      <div class="card" id="panel">
        <div class="head"><span>ApplyPilot Copilot</span><button class="close" id="close" aria-label="Close">×</button></div>
        <p class="meta" id="resume-label">Using saved profile</p>
        <button class="btn" id="fill">Fill this page</button>
        <button class="btn sec" id="draft">Draft open questions</button>
        <button class="btn sec" id="save">Save posting to tracker</button>
        <p class="status" id="status"></p>
      </div>
      <button class="pill" id="toggle">ApplyPilot · Fill form</button>
    `;

    document.documentElement.appendChild(host);

    const toggleBtn = shadow.getElementById("toggle");
    const panel = shadow.getElementById("panel");
    const statusEl = shadow.getElementById("status");
    const resumeLabel = shadow.getElementById("resume-label");

    async function refreshMeta() {
      const { savedResume, workspaceCache } = await chrome.storage.local.get(["savedResume", "workspaceCache"]);
      const parts = [];
      if (workspaceCache?.user?.email) parts.push(workspaceCache.user.email);
      if (savedResume?.name) parts.push(`Resume: ${savedResume.name}`);
      resumeLabel.textContent = parts.length ? parts.join(" · ") : "Local profile ready";
    }

    toggleBtn.addEventListener("click", () => {
      panel.classList.add("open");
      toggleBtn.style.display = "none";
      void refreshMeta();
    });
    shadow.getElementById("close").addEventListener("click", () => {
      panel.classList.remove("open");
      toggleBtn.style.display = "flex";
    });

    shadow.getElementById("fill").addEventListener("click", async () => {
      const api = globalThis.ApplyPilotAutofill;
      if (!api) return;
      const { profile, savedResume } = await chrome.storage.local.get(["profile", "savedResume"]);
      const answers = api.parseCustomAnswers(profile?.answers || "") || {};
      const { count, unansweredPrompts } = api.fillApplicationPage(profile || {}, answers, savedResume || null);
      statusEl.textContent =
        unansweredPrompts.length > 0
          ? `${count} fields filled. ${unansweredPrompts.length} open question(s) ready to draft.`
          : `${count} fields filled. Review before submitting.`;
    });

    shadow.getElementById("draft").addEventListener("click", async () => {
      const api = globalThis.ApplyPilotAutofill;
      if (!api) return;
      statusEl.textContent = "Drafting answers from your resume…";
      const { profile, savedResume, workspaceCache, selectedResumeId } = await chrome.storage.local.get([
        "profile",
        "savedResume",
        "workspaceCache",
        "selectedResumeId",
      ]);
      const answers = api.parseCustomAnswers(profile?.answers || "") || {};
      const { unansweredPrompts } = api.fillApplicationPage(profile || {}, answers, savedResume || null);
      if (!unansweredPrompts.length) {
        statusEl.textContent = "No empty open-ended questions found on this page.";
        return;
      }
      const resume =
        workspaceCache?.resumes?.find((r) => r.id === selectedResumeId) || workspaceCache?.resumes?.[0];
      const job = api.extractJobContext(document, location);
      let drafted = 0;
      for (const item of unansweredPrompts.slice(0, 4)) {
        const res = await chrome.runtime.sendMessage({
          type: "APPLYPILOT_DRAFT_ANSWER",
          payload: {
            question: item.question,
            jobTitle: job.title,
            company: job.company,
            jobDescription: job.description,
            resumeBody: resume?.body || "",
          },
        });
        if (res?.ok && res.answer) {
          api.setNativeValue(item.element, res.answer);
          drafted++;
        } else if (res?.unauthenticated) {
          statusEl.textContent = "Sign in to ApplyPilot to draft from your resume.";
          return;
        } else if (res?.error === "model_unavailable") {
          statusEl.textContent = res.message || "Model unavailable — add a BYOK key in options or enter manually.";
          return;
        }
      }
      statusEl.textContent = drafted
        ? `Drafted ${drafted} answer(s) grounded in your resume.`
        : "Could not draft answers right now.";
    });

    shadow.getElementById("save").addEventListener("click", async () => {
      const api = globalThis.ApplyPilotAutofill;
      if (!api) return;
      statusEl.textContent = "Saving posting…";
      const job = api.extractJobContext(document, location);
      const res = await chrome.runtime.sendMessage({ type: "APPLYPILOT_CAPTURE_JOB", payload: job });
      if (res?.ok) {
        statusEl.textContent = `Saved ${job.title} at ${job.company} to tracker.`;
      } else if (res?.unauthenticated) {
        statusEl.textContent = "Sign in to ApplyPilot first, then retry.";
      } else {
        statusEl.textContent = res?.error || "Could not save this posting.";
      }
    });
  }

  void init();
})();
