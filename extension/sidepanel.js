const statusEl = document.getElementById("status");
const quotaMetaEl = document.getElementById("quota-meta");
const jobTitleEl = document.getElementById("job-title");
const jobMetaEl = document.getElementById("job-meta");
const reviewSection = document.getElementById("review-section");
const proposalsContainer = document.getElementById("proposals");
const stepNoticeEl = document.getElementById("step-notice");
const questionsSection = document.getElementById("questions-section");
const questionsContainer = document.getElementById("questions");

let currentTabId = null;
let lastJob = null;
let framePlans = [];
let draftedAnswers = [];

async function ensureInjected(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    files: ["config.js", "autofill.js"],
  }).catch(() => {});
}

async function refreshSummary() {
  const { workspaceCache, savedResume, byokBaseUrl, byokApiKey } = await chrome.storage.local.get([
    "workspaceCache",
    "savedResume",
    "byokBaseUrl",
    "byokApiKey",
  ]);
  const parts = [];
  if (workspaceCache?.user?.email) parts.push(workspaceCache.user.email);
  if (savedResume?.name) parts.push(`Resume: ${savedResume.name}`);
  if (byokBaseUrl && byokApiKey) parts.push("AI: BYOK (0 quota)");
  else if (workspaceCache?.quota) parts.push(`AI quota left: ${workspaceCache.quota.remaining}/${workspaceCache.quota.dailyLimit}`);
  quotaMetaEl.textContent = parts.join(" · ") || "Local mode — sync workspace to load resumes and quota";
}

async function scanActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    statusEl.textContent = "Open a job application tab first.";
    return;
  }
  currentTabId = tab.id;
  await ensureInjected(tab.id);

  const { profile, savedResume, workspaceCache } = await chrome.storage.local.get([
    "profile",
    "savedResume",
    "workspaceCache",
  ]);
  const mergedProfile = { ...(workspaceCache?.profile || {}), ...(profile || {}) };
  const answerBank = workspaceCache?.answerBank || [];

  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id, allFrames: true },
    args: [mergedProfile, profile?.answers || "", savedResume || null, answerBank],
    func: (details, customText, attachment, bankRows) => {
      if (!window.ApplyPilotAutofill) return null;
      return window.ApplyPilotAutofill.buildReviewPlan(details, customText, attachment, { answerBank: bankRows });
    },
  });

  framePlans = (results || [])
    .filter((r) => r?.result)
    .map((r) => ({ frameId: r.frameId, plan: r.result }));

  const topPlan = framePlans.find((f) => f.frameId === 0)?.plan || framePlans[0]?.plan;
  if (!topPlan) {
    statusEl.textContent = "No inspectable fields found in this tab.";
    return;
  }

  lastJob = topPlan.job;
  jobTitleEl.textContent = lastJob?.title || "Detected application";
  jobMetaEl.textContent = `${lastJob?.company || "Employer"} · ATS adapter: ${topPlan.adapterId} · ${framePlans.length} frame(s)`;

  if (topPlan.unsupportedStepNotice) {
    stepNoticeEl.textContent = topPlan.unsupportedStepNotice;
    stepNoticeEl.hidden = false;
  } else {
    stepNoticeEl.hidden = true;
  }

  proposalsContainer.innerHTML = "";
  let proposalCount = 0;
  for (const { frameId, plan } of framePlans) {
    for (const p of plan.proposals) {
      proposalCount++;
      const box = document.createElement("div");
      box.className = "proposal";
      box.dataset.frameId = String(frameId);
      box.dataset.proposalId = p.id;
      box.innerHTML = `
        <div class="proposal-head">
          <span>${p.label}</span>
          <span class="badge">${p.source}</span>
        </div>
        <div class="row">
          <input value="">
          <label class="skip"><input type="checkbox"> Skip</label>
        </div>
      `;
      box.querySelector("input:not([type=checkbox])").value = p.value;
      proposalsContainer.appendChild(box);
    }
  }
  reviewSection.hidden = proposalCount === 0 && !topPlan.hasResumeInput && !topPlan.unsupportedStepNotice;

  questionsContainer.innerHTML = "";
  draftedAnswers = [];
  let qCount = 0;
  for (const { frameId, plan } of framePlans) {
    for (const q of plan.unansweredPrompts.slice(0, 6)) {
      if (qCount >= 6) break;
      qCount++;
      const item = document.createElement("div");
      item.className = "proposal";
      item.dataset.frameId = String(frameId);
      item.dataset.promptId = q.id;
      item.dataset.question = q.question;
      item.innerHTML = `
        <div class="proposal-head">
          <span>${q.question}</span>
          <span class="badge" data-badge>pending</span>
        </div>
        <textarea rows="2" placeholder="Click Draft open questions or type an answer"></textarea>
      `;
      questionsContainer.appendChild(item);
    }
  }
  questionsSection.hidden = qCount === 0;
  statusEl.textContent = `Scanned ${proposalCount} autofill field(s) and ${qCount} open question(s). Review before clicking Fill.`;
}

document.getElementById("scan").addEventListener("click", () => {
  void scanActiveTab();
});

document.getElementById("sync").addEventListener("click", async () => {
  statusEl.textContent = "Syncing workspace...";
  const res = await chrome.runtime.sendMessage({ type: "APPLYPILOT_SYNC_WORKSPACE" });
  await refreshSummary();
  statusEl.textContent = res?.ok ? "Synced ApplyPilot workspace." : res?.error || "Sign in to ApplyPilot first.";
});

document.getElementById("draft-all").addEventListener("click", async () => {
  const nodes = [...questionsContainer.querySelectorAll(".proposal")];
  if (!nodes.length) return;
  statusEl.textContent = "Drafting answers...";
  const { workspaceCache, selectedResumeId } = await chrome.storage.local.get(["workspaceCache", "selectedResumeId"]);
  const resume = workspaceCache?.resumes?.find((r) => r.id === selectedResumeId) || workspaceCache?.resumes?.[0];

  const res = await chrome.runtime.sendMessage({
    type: "APPLYPILOT_DRAFT_ANSWER",
    payload: {
      questions: nodes.map((n) => n.dataset.question),
      jobTitle: lastJob?.title || "",
      company: lastJob?.company || "",
      jobDescription: lastJob?.description || "",
      resumeBody: resume?.body || "",
    },
  });

  if (res?.unauthenticated) {
    statusEl.textContent = "Sign in to ApplyPilot or configure BYOK in options.";
    return;
  }
  if (!res?.ok) {
    statusEl.textContent = res?.message || res?.error || "Model unavailable — enter answers manually.";
    return;
  }

  const answers = res.answers || [];
  nodes.forEach((node, idx) => {
    const match = answers[idx] || answers.find((a) => a.question === node.dataset.question);
    if (match?.answer) {
      node.querySelector("textarea").value = match.answer;
      node.querySelector("[data-badge]").textContent = match.source || "model_draft";
    }
  });
  draftedAnswers = nodes;
  await refreshSummary();
  statusEl.textContent = "Drafts ready for your review. Click Fill reviewed fields to insert.";
});

document.getElementById("fill").addEventListener("click", async () => {
  if (!currentTabId) return;
  const { profile, savedResume, workspaceCache } = await chrome.storage.local.get([
    "profile",
    "savedResume",
    "workspaceCache",
  ]);
  const mergedProfile = { ...(workspaceCache?.profile || {}), ...(profile || {}) };
  const answerBank = workspaceCache?.answerBank || [];

  const byFrame = new Map();
  for (const box of proposalsContainer.querySelectorAll(".proposal")) {
    const frameId = Number(box.dataset.frameId || 0);
    const id = box.dataset.proposalId;
    const value = box.querySelector("input:not([type=checkbox])").value;
    const skip = box.querySelector("input[type=checkbox]").checked;
    if (!byFrame.has(frameId)) byFrame.set(frameId, {});
    byFrame.get(frameId)[id] = { value, skip };
  }

  let totalFilled = 0;
  let blockedUpload = false;

  for (const { frameId } of framePlans) {
    const approvedMap = byFrame.get(frameId) || {};
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: currentTabId, frameIds: [frameId] },
      args: [mergedProfile, profile?.answers || "", savedResume || null, answerBank, approvedMap],
      func: (details, customText, attachment, bankRows, map) => {
        if (!window.ApplyPilotAutofill) return { count: 0, resumeUploadBlocked: false };
        return window.ApplyPilotAutofill.fillApplicationPage(details, customText, attachment, {
          answerBank: bankRows,
          approvedMap: map,
        });
      },
    });
    totalFilled += res?.result?.count || 0;
    if (res?.result?.resumeUploadBlocked) blockedUpload = true;
  }

  // Insert reviewed open-ended answers without ever clicking Submit.
  for (const node of draftedAnswers) {
    const text = node.querySelector("textarea")?.value?.trim();
    if (!text) continue;
    const frameId = Number(node.dataset.frameId || 0);
    const question = node.dataset.question;
    await chrome.scripting.executeScript({
      target: { tabId: currentTabId, frameIds: [frameId] },
      args: [question, text],
      func: (q, val) => {
        for (const ta of document.querySelectorAll("textarea")) {
          if (ta.value) continue;
          const cap = ta.labels?.[0]?.textContent || ta.getAttribute("aria-label") || ta.placeholder || ta.name;
          if (cap && cap.trim() === q.trim()) {
            window.ApplyPilotAutofill.setNativeValue(ta, val);
            break;
          }
        }
      },
    });
    totalFilled++;
  }

  statusEl.textContent = blockedUpload
    ? `Filled ${totalFilled} fields. Please choose your resume file manually (browser blocked auto-attach). Review and submit yourself.`
    : `Filled ${totalFilled} approved fields. Review every entry before submitting.`;
});

async function captureWithStatus(markApplied) {
  if (!lastJob?.url) return;
  const res = await chrome.runtime.sendMessage({
    type: markApplied ? "APPLYPILOT_MARK_APPLIED" : "APPLYPILOT_CAPTURE_JOB",
    payload: lastJob,
  });
  statusEl.textContent = res?.ok
    ? `${markApplied ? "Marked Applied" : "Saved"}: ${lastJob.title} at ${lastJob.company}`
    : res?.error || "Sign in to ApplyPilot first.";
}

document.getElementById("capture").addEventListener("click", () => void captureWithStatus(false));
document.getElementById("applied").addEventListener("click", () => void captureWithStatus(true));

void refreshSummary().then(scanActiveTab);
