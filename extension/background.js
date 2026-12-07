if (typeof importScripts === "function") {
  try {
    importScripts("config.js");
  } catch {
    // Fallback handled below when config.js is loaded separately.
  }
}

const DEFAULT_ORIGIN = globalThis.APPLYPILOT_DEFAULT_ORIGIN || "http://localhost:3000";

async function getConfig() {
  const { appOrigin, apiToken } = await chrome.storage.local.get(["appOrigin", "apiToken"]);
  const raw = typeof appOrigin === "string" && appOrigin.trim() ? appOrigin.trim() : DEFAULT_ORIGIN;
  return {
    origin: raw.replace(/\/$/, ""),
    headers: typeof apiToken === "string" && apiToken.trim() ? { Authorization: `Bearer ${apiToken.trim()}` } : {},
  };
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function syncWorkspace() {
  const { origin, headers } = await getConfig();
  const response = await fetch(`${origin}/api/extension/workspace`, {
    credentials: "include",
    headers,
  });
  if (response.status === 401) {
    return { ok: false, unauthenticated: true, origin };
  }
  if (!response.ok) {
    return { ok: false, error: "Could not reach ApplyPilot workspace.", origin };
  }
  const data = await response.json();
  const workspaceCache = { ...data, origin, syncedAt: Date.now() };
  await chrome.storage.local.set({ workspaceCache });
  return { ok: true, workspaceCache };
}

async function selectWorkspaceResume(resumeId, format = "pdf", title = "resume") {
  const { origin, headers } = await getConfig();
  const response = await fetch(
    `${origin}/workspace/resumes/${encodeURIComponent(resumeId)}/download?format=${format === "docx" ? "docx" : "pdf"}`,
    { credentials: "include", headers },
  );
  if (!response.ok) {
    return { ok: false, error: response.status === 401 ? "Sign in to ApplyPilot first." : "Could not export resume." };
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength > 5 * 1024 * 1024) {
    return { ok: false, error: "Exported resume exceeds 5 MB limit." };
  }
  const ext = format === "docx" ? "docx" : "pdf";
  const safeName = `${String(title || "resume").replace(/[^\w.-]+/g, "_").slice(0, 60)}.${ext}`;
  const type =
    ext === "pdf"
      ? "application/pdf"
      : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const savedResume = {
    resumeId,
    name: safeName,
    type,
    data: bytesToBase64(bytes),
  };
  await chrome.storage.local.set({ savedResume, selectedResumeId: resumeId });
  return { ok: true, savedResume };
}

async function postJson(path, payload) {
  const { origin, headers } = await getConfig();
  const response = await fetch(`${origin}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    return {
      ok: false,
      unauthenticated: response.status === 401,
      error: body.error || "Request failed.",
      message: body.message || body.error || "Request failed.",
      origin,
    };
  }
  return { ok: true, ...body, origin };
}

async function draftWithByok(payload) {
  const { byokBaseUrl, byokModel, byokApiKey, workspaceCache, selectedResumeId } = await chrome.storage.local.get([
    "byokBaseUrl",
    "byokModel",
    "byokApiKey",
    "workspaceCache",
    "selectedResumeId",
  ]);
  if (!byokBaseUrl || !byokModel || !byokApiKey) {
    return { ok: false, configured: false };
  }
  const resume =
    workspaceCache?.resumes?.find((r) => r.id === selectedResumeId) || workspaceCache?.resumes?.[0];
  const questions = Array.isArray(payload.questions)
    ? payload.questions.slice(0, 6)
    : payload.question
      ? [payload.question]
      : [];
  if (questions.length === 0) return { ok: false, configured: true, error: "No questions to draft." };

  const response = await fetch(`${String(byokBaseUrl).replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${byokApiKey}`,
    },
    body: JSON.stringify({
      model: byokModel,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            'Answer each job application question concisely in first person using only facts from the provided resume and achievements. Never invent dates, metrics, degrees, or employers. Return JSON: {"answers":[{"question":"...","answer":"..."}]}.',
        },
        {
          role: "user",
          content: JSON.stringify({
            questions,
            jobTitle: payload.jobTitle || "",
            company: payload.company || "",
            jobDescription: String(payload.jobDescription || "").slice(0, 6000),
            resumeBody: payload.resumeBody || resume?.body || "",
            achievements: workspaceCache?.achievements || [],
          }),
        },
      ],
      max_tokens: 900,
    }),
  });
  if (!response.ok) {
    return { ok: false, configured: true, error: `BYOK provider returned HTTP ${response.status}.` };
  }
  const json = await response.json();
  const raw = json?.choices?.[0]?.message?.content || "{}";
  try {
    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed.answers) ? parsed.answers : [];
    return {
      ok: true,
      configured: true,
      source: "byok_model",
      answers: items.map((a) => ({
        question: String(a.question || ""),
        answer: String(a.answer || "").trim(),
        source: "byok_model",
      })),
    };
  } catch {
    return {
      ok: true,
      configured: true,
      source: "byok_model",
      answers: [{ question: questions[0], answer: String(raw).trim(), source: "byok_model" }],
    };
  }
}

async function disconnectAccount() {
  const { apiToken } = await chrome.storage.local.get("apiToken");
  if (apiToken) {
    await postJson("/api/extension/disconnect", {}).catch(() => {});
  }
  await chrome.storage.local.remove(["apiToken", "workspaceCache"]);
  return { ok: true };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    switch (message?.type) {
      case "APPLYPILOT_SYNC_WORKSPACE":
        sendResponse(await syncWorkspace());
        break;
      case "APPLYPILOT_SELECT_RESUME":
        sendResponse(await selectWorkspaceResume(message.resumeId, message.format, message.title));
        break;
      case "APPLYPILOT_CAPTURE_JOB":
        sendResponse(await postJson("/api/extension/capture", message.payload));
        break;
      case "APPLYPILOT_MARK_APPLIED":
        sendResponse(await postJson("/api/extension/capture", { ...message.payload, status: "Applied" }));
        break;
      case "APPLYPILOT_DRAFT_ANSWER": {
        const byok = await draftWithByok(message.payload || {});
        if (byok.configured) {
          if (byok.ok && !Array.isArray(message.payload?.questions)) {
            sendResponse({ ok: true, answer: byok.answers[0]?.answer || "", source: "byok_model" });
          } else {
            sendResponse(byok);
          }
          break;
        }
        sendResponse(await postJson("/api/extension/answer", message.payload));
        break;
      }
      case "APPLYPILOT_SAVE_ANSWER_BANK":
        sendResponse(await postJson("/api/extension/workspace", message.payload));
        break;
      case "APPLYPILOT_TELEMETRY":
        sendResponse(await postJson("/api/extension/telemetry", message.payload));
        break;
      case "APPLYPILOT_DISCONNECT":
        sendResponse(await disconnectAccount());
        break;
      default:
        sendResponse({ ok: false, error: "Unknown action." });
    }
  })().catch(() => {
    sendResponse({ ok: false, error: "Extension request failed." });
  });
  return true;
});
