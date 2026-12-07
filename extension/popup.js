const form = document.querySelector("form");
const statusEl = document.querySelector("[role=status]");
const syncStatusEl = document.getElementById("sync-status");
const workspaceResumesEl = document.getElementById("workspace-resumes");
const workspaceResumeSelect = document.getElementById("workspace-resume");
const resumeFormatSelect = document.getElementById("resume-format");
const savedResumeBar = document.getElementById("saved-resume-bar");
const savedResumeName = document.getElementById("saved-resume-name");
const floatingToggle = document.getElementById("floating-toggle");
const telemetryToggle = document.getElementById("telemetry-toggle");
const appOriginInput = document.getElementById("app-origin");
const apiTokenInput = document.getElementById("api-token");

let cachedWorkspace = null;

function readFormProfile() {
  return Object.fromEntries(new FormData(form));
}

function showSavedResume(savedResume) {
  if (savedResume?.name && savedResume?.data) {
    savedResumeName.textContent = `Saved resume ready: ${savedResume.name}`;
    savedResumeBar.hidden = false;
  } else {
    savedResumeName.textContent = "";
    savedResumeBar.hidden = true;
  }
}

function renderWorkspace(cache) {
  cachedWorkspace = cache || null;
  if (!cache?.user?.email) return;
  syncStatusEl.textContent = `Connected: ${cache.user.email} (${cache.resumes?.length || 0} resumes)`;
  if (cache.resumes?.length) {
    workspaceResumeSelect.innerHTML = "";
    for (const resume of cache.resumes) {
      const option = document.createElement("option");
      option.value = resume.id;
      option.textContent = `${resume.title} (${resume.template})`;
      workspaceResumeSelect.appendChild(option);
    }
    workspaceResumesEl.hidden = false;
  } else {
    workspaceResumesEl.hidden = true;
  }
}

chrome.storage.local
  .get([
    "profile",
    "savedResume",
    "workspaceCache",
    "selectedResumeId",
    "showFloatingWidget",
    "shareTelemetry",
    "appOrigin",
    "apiToken",
  ])
  .then(({ profile, savedResume, workspaceCache, selectedResumeId, showFloatingWidget, shareTelemetry, appOrigin, apiToken }) => {
    for (const [key, value] of Object.entries(profile ?? {})) {
      const input = form.elements.namedItem(key);
      if (input && typeof value === "string") input.value = value;
    }
    if (workspaceCache?.user?.email && !form.elements.namedItem("email").value) {
      form.elements.namedItem("email").value = workspaceCache.user.email;
    }
    if (workspaceCache?.user?.name && !form.elements.namedItem("name").value) {
      form.elements.namedItem("name").value = workspaceCache.user.name;
    }
    showSavedResume(savedResume);
    renderWorkspace(workspaceCache);
    if (selectedResumeId && workspaceResumeSelect.querySelector(`option[value="${CSS.escape(selectedResumeId)}"]`)) {
      workspaceResumeSelect.value = selectedResumeId;
    }
    floatingToggle.checked = showFloatingWidget !== false;
    telemetryToggle.checked = shareTelemetry === true;
    appOriginInput.value = appOrigin || "http://localhost:3000";
    if (apiToken) apiTokenInput.value = apiToken;
  });

form.addEventListener("input", (event) => {
  if (
    event.target === floatingToggle ||
    event.target === telemetryToggle ||
    event.target === appOriginInput ||
    event.target === apiTokenInput
  ) {
    return;
  }
  chrome.storage.local.set({ profile: readFormProfile() }).catch(() => {});
});

floatingToggle.addEventListener("change", () => {
  chrome.storage.local.set({ showFloatingWidget: floatingToggle.checked }).catch(() => {});
});

telemetryToggle.addEventListener("change", () => {
  chrome.storage.local.set({ shareTelemetry: telemetryToggle.checked }).catch(() => {});
});

appOriginInput.addEventListener("change", () => {
  const value = appOriginInput.value.trim() || "http://localhost:3000";
  chrome.storage.local.set({ appOrigin: value }).catch(() => {});
});

apiTokenInput.addEventListener("change", () => {
  chrome.storage.local.set({ apiToken: apiTokenInput.value.trim() }).catch(() => {});
});

async function readLocalResumeFile(file) {
  if (!file) return null;
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a resume under 5 MB.");
  }
  const inferredType = file.name.toLowerCase().endsWith(".pdf")
    ? "application/pdf"
    : file.name.toLowerCase().endsWith(".docx")
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : "application/octet-stream";

  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        data: String(reader.result).split(",")[1],
        name: file.name,
        type: file.type || inferredType,
      });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

document.getElementById("resume-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const savedResume = await readLocalResumeFile(file);
    await chrome.storage.local.set({ savedResume });
    showSavedResume(savedResume);
    statusEl.textContent = `Saved ${savedResume.name} across steps.`;
  } catch (err) {
    statusEl.textContent = err instanceof Error ? err.message : "Could not read resume file.";
  }
});

document.getElementById("clear-resume").addEventListener("click", async () => {
  document.getElementById("resume-file").value = "";
  await chrome.storage.local.remove("savedResume");
  showSavedResume(null);
  statusEl.textContent = "Cleared saved resume attachment.";
});

async function ensureAutofillInjected(tabId) {
  try {
    await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: ["autofill.js"] });
  } catch {
    // Mocked test environments or already-injected tabs continue directly.
  }
}

document.getElementById("sync").addEventListener("click", async () => {
  syncStatusEl.textContent = "Syncing with ApplyPilot…";
  try {
    const res = await chrome.runtime.sendMessage({ type: "APPLYPILOT_SYNC_WORKSPACE" });
    if (res?.ok && res.workspaceCache) {
      renderWorkspace(res.workspaceCache);
      if (res.workspaceCache.user?.email && !form.elements.namedItem("email").value) {
        form.elements.namedItem("email").value = res.workspaceCache.user.email;
      }
      if (res.workspaceCache.user?.name && !form.elements.namedItem("name").value) {
        form.elements.namedItem("name").value = res.workspaceCache.user.name;
      }
      await chrome.storage.local.set({ profile: readFormProfile() });
      statusEl.textContent = "Synced resumes and account details from ApplyPilot.";
    } else if (res?.unauthenticated) {
      syncStatusEl.textContent = `Sign in at ${res.origin} first, then click Sync.`;
      statusEl.textContent = "Not signed in to ApplyPilot.";
    } else {
      syncStatusEl.textContent = res?.error || "Could not sync workspace.";
    }
  } catch {
    syncStatusEl.textContent = "Could not reach ApplyPilot background worker.";
  }
});

document.getElementById("attach-workspace-resume").addEventListener("click", async () => {
  const resumeId = workspaceResumeSelect.value;
  if (!resumeId) return;
  const format = resumeFormatSelect.value;
  const resumeTitle = cachedWorkspace?.resumes?.find((r) => r.id === resumeId)?.title || "resume";
  statusEl.textContent = "Preparing workspace resume…";
  try {
    const res = await chrome.runtime.sendMessage({
      type: "APPLYPILOT_SELECT_RESUME",
      resumeId,
      format,
      title: resumeTitle,
    });
    if (res?.ok && res.savedResume) {
      showSavedResume(res.savedResume);
      statusEl.textContent = `Ready to attach ${res.savedResume.name}.`;
    } else {
      statusEl.textContent = res?.error || "Could not load resume from workspace.";
    }
  } catch {
    statusEl.textContent = "Could not load workspace resume.";
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const profile = readFormProfile();
  const parseCustom =
    globalThis.ApplyPilotAutofill?.parseCustomAnswers ||
    ((raw) => {
      const answers = {};
      for (const row of String(raw ?? "").split("\n").map((s) => s.trim()).filter(Boolean)) {
        const split = row.indexOf("=");
        if (split < 1) return null;
        answers[row.slice(0, split).trim().toLowerCase()] = row.slice(split + 1).trim();
      }
      return answers;
    });

  const answers = parseCustom(profile.answers);
  if (!answers) {
    statusEl.textContent = "Enter each custom answer as Question = Answer.";
    return;
  }

  try {
    await chrome.storage.local.set({ profile });
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab");

    const fileInput = document.getElementById("resume-file");
    let attachment = null;
    if (fileInput.files[0]) {
      attachment = await readLocalResumeFile(fileInput.files[0]);
      await chrome.storage.local.set({ savedResume: attachment });
      showSavedResume(attachment);
    } else {
      const stored = await chrome.storage.local.get("savedResume");
      attachment = stored.savedResume || null;
    }

    await ensureAutofillInjected(tab.id);
    const frameResults = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      args: [profile, answers, attachment],
      func: (details, custom, attachmentFile) => {
        if (!window.ApplyPilotAutofill) return { count: 0, unanswered: 0 };
        const res = window.ApplyPilotAutofill.fillApplicationPage(details, custom, attachmentFile);
        return { count: res.count, unanswered: res.unansweredPrompts.length };
      },
    });
    const filled = (frameResults || []).reduce((sum, r) => sum + (r?.result?.count ?? 0), 0);
    const unanswered = (frameResults || []).reduce((sum, r) => sum + (r?.result?.unanswered ?? 0), 0);
    if (telemetryToggle.checked && tab.url && /^https?:/.test(tab.url)) {
      chrome.runtime
        .sendMessage({
          type: "APPLYPILOT_TELEMETRY",
          payload: { hostname: new URL(tab.url).hostname, filledCount: filled, unansweredCount: unanswered },
        })
        .catch(() => {});
    }
    statusEl.textContent = unanswered
      ? `${filled} fields filled. ${unanswered} open question(s) can be drafted below.`
      : `${filled} fields filled. Review this page, then repeat on the next step.`;
  } catch (err) {
    statusEl.textContent =
      err instanceof Error && err.message.includes("5 MB")
        ? err.message
        : "Open the employer form in a regular browser tab and try again.";
  }
});

document.getElementById("draft-answers").addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab");
    await ensureAutofillInjected(tab.id);
    const { profile, savedResume, workspaceCache, selectedResumeId } = await chrome.storage.local.get([
      "profile",
      "savedResume",
      "workspaceCache",
      "selectedResumeId",
    ]);
    const answers = globalThis.ApplyPilotAutofill.parseCustomAnswers(profile?.answers || "") || {};
    const [scan] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [profile || {}, answers, savedResume || null],
      func: (details, custom, attachmentFile) => {
        const res = window.ApplyPilotAutofill.fillApplicationPage(details, custom, attachmentFile);
        const job = window.ApplyPilotAutofill.extractJobContext(document, location);
        return {
          prompts: res.unansweredPrompts.slice(0, 4).map((p, idx) => {
            p.element.dataset.applypilotPromptIdx = String(idx);
            return { idx, question: p.question };
          }),
          job,
        };
      },
    });

    const prompts = scan?.result?.prompts || [];
    if (!prompts.length) {
      statusEl.textContent = "No empty open-ended textareas found on this page.";
      return;
    }

    const resume =
      workspaceCache?.resumes?.find((r) => r.id === selectedResumeId) || workspaceCache?.resumes?.[0];
    const job = scan.result.job;
    statusEl.textContent = "Drafting answers from your resume…";

    const drafted = [];
    let modelUnavailableMsg = "";
    for (const prompt of prompts) {
      const res = await chrome.runtime.sendMessage({
        type: "APPLYPILOT_DRAFT_ANSWER",
        payload: {
          question: prompt.question,
          jobTitle: job.title,
          company: job.company,
          jobDescription: job.description,
          resumeBody: resume?.body || "",
        },
      });
      if (res?.unauthenticated) {
        statusEl.textContent = "Sign in and sync ApplyPilot first to draft answers.";
        return;
      }
      if (res?.error === "model_unavailable") {
        modelUnavailableMsg = res.message || "No AI model configured. Add a key in extension options or enter manually.";
        continue;
      }
      if (res?.ok && res.answer) {
        drafted.push({ idx: prompt.idx, answer: res.answer });
      }
    }

    if (drafted.length) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        args: [drafted],
        func: (items) => {
          for (const item of items) {
            const el = document.querySelector(`[data-applypilot-prompt-idx="${item.idx}"]`);
            if (el && !el.value) {
              window.ApplyPilotAutofill.setNativeValue(el, item.answer);
            }
          }
        },
      });
      statusEl.textContent = `Drafted ${drafted.length} answer(s) grounded in your resume.`;
    } else {
      statusEl.textContent = modelUnavailableMsg || "Could not draft answers right now.";
    }
  } catch {
    statusEl.textContent = "Open an application form in a regular browser tab and try again.";
  }
});

document.getElementById("open-sidepanel")?.addEventListener("click", async () => {
  try {
    const win = await chrome.windows?.getCurrent();
    if (chrome.sidePanel?.open && win?.id) {
      await chrome.sidePanel.open({ windowId: win.id });
      window.close();
      return;
    }
    statusEl.textContent = "Side panel unavailable in this browser view; continue using the popup.";
  } catch {
    statusEl.textContent = "Open Side Panel from Chrome's toolbar to review across iframes.";
  }
});

document.getElementById("capture-job").addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab");
    await ensureAutofillInjected(tab.id);
    const [extracted] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.ApplyPilotAutofill.extractJobContext(document, location),
    });
    const job = extracted?.result;
    if (!job?.url) {
      statusEl.textContent = "Open a job posting page to save it.";
      return;
    }
    statusEl.textContent = "Saving job to ApplyPilot tracker…";
    const res = await chrome.runtime.sendMessage({ type: "APPLYPILOT_CAPTURE_JOB", payload: job });
    if (res?.ok) {
      statusEl.textContent = `Saved ${job.title} at ${job.company} to tracker.`;
    } else if (res?.unauthenticated) {
      statusEl.textContent = "Sign in to ApplyPilot first, then retry.";
    } else {
      statusEl.textContent = res?.error || "Could not save this posting.";
    }
  } catch {
    statusEl.textContent = "Open a job posting in a regular browser tab and try again.";
  }
});

document.getElementById("learn").addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab");
    await ensureAutofillInjected(tab.id);
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.ApplyPilotAutofill.learnContactFields(document),
    });
    let imported = 0;
    for (const [name, value] of Object.entries(result.result ?? {})) {
      const field = form.elements.namedItem(name);
      if (field && !field.value) {
        field.value = value;
        imported++;
      }
    }
    await chrome.storage.local.set({ profile: readFormProfile() });
    statusEl.textContent = imported
      ? `Imported ${imported} fields. Review these details before filling.`
      : "No matching filled contact fields found on this page.";
  } catch {
    statusEl.textContent = "Open an employer form and try again.";
  }
});
