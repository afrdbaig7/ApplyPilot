const DEFAULT_ORIGIN = globalThis.APPLYPILOT_DEFAULT_ORIGIN || "http://localhost:3000";

const connStateEl = document.getElementById("conn-state");
const statusEl = document.getElementById("status");
const appOriginInput = document.getElementById("app-origin");
const apiTokenInput = document.getElementById("api-token");
const byokUrlInput = document.getElementById("byok-url");
const byokModelInput = document.getElementById("byok-model");
const byokKeyInput = document.getElementById("byok-key");
const siteOriginInput = document.getElementById("site-origin");

function setStatus(msg) {
  statusEl.textContent = msg;
}

function originPattern(rawUrl) {
  const parsed = new URL(rawUrl);
  return `${parsed.origin}/*`;
}

async function loadOptions() {
  const stored = await chrome.storage.local.get([
    "appOrigin",
    "apiToken",
    "workspaceCache",
    "byokBaseUrl",
    "byokModel",
    "byokApiKey",
  ]);
  appOriginInput.value = stored.appOrigin || DEFAULT_ORIGIN;
  if (stored.apiToken) apiTokenInput.value = stored.apiToken;
  if (stored.byokBaseUrl) byokUrlInput.value = stored.byokBaseUrl;
  if (stored.byokModel) byokModelInput.value = stored.byokModel;
  if (stored.byokApiKey) byokKeyInput.value = stored.byokApiKey;

  if (stored.workspaceCache?.user?.email) {
    connStateEl.textContent = `Connected as ${stored.workspaceCache.user.email} (${stored.appOrigin || DEFAULT_ORIGIN})`;
  } else {
    connStateEl.textContent = "Not currently synced with an ApplyPilot account.";
  }
}

document.getElementById("save-conn").addEventListener("click", async () => {
  const raw = appOriginInput.value.trim() || DEFAULT_ORIGIN;
  try {
    const pattern = originPattern(raw);
    if (chrome.permissions?.request && !raw.startsWith("http://localhost:3000") && !raw.startsWith("https://applypilot.app")) {
      await chrome.permissions.request({ origins: [pattern] }).catch(() => false);
    }
    await chrome.storage.local.set({
      appOrigin: new URL(raw).origin,
      apiToken: apiTokenInput.value.trim(),
    });
    const res = await chrome.runtime.sendMessage({ type: "APPLYPILOT_SYNC_WORKSPACE" });
    if (res?.ok) {
      connStateEl.textContent = `Connected as ${res.workspaceCache.user?.email || "account"}`;
      setStatus("Saved origin and synced workspace.");
    } else {
      setStatus(res?.unauthenticated ? "Origin saved. Sign in at ApplyPilot or paste a valid token." : res?.error || "Saved origin.");
    }
  } catch {
    setStatus("Enter a valid http:// or https:// origin URL.");
  }
});

document.getElementById("disconnect").addEventListener("click", async () => {
  const res = await chrome.runtime.sendMessage({ type: "APPLYPILOT_DISCONNECT" });
  apiTokenInput.value = "";
  connStateEl.textContent = "Disconnected from ApplyPilot.";
  setStatus(res?.ok ? "Disconnected and cleared cached workspace credentials." : "Cleared local connection settings.");
});

document.getElementById("save-byok").addEventListener("click", async () => {
  const rawUrl = byokUrlInput.value.trim();
  const model = byokModelInput.value.trim();
  const apiKey = byokKeyInput.value.trim();
  if (!rawUrl || !model || !apiKey) {
    setStatus("Enter base URL, model name, and API key for BYOK.");
    return;
  }
  try {
    const pattern = originPattern(rawUrl);
    if (chrome.permissions?.request) {
      const granted = await chrome.permissions.request({ origins: [pattern] });
      if (!granted) {
        setStatus("Host permission was declined for your BYOK endpoint.");
        return;
      }
    }
    await chrome.storage.local.set({
      byokBaseUrl: rawUrl.replace(/\/$/, ""),
      byokModel: model,
      byokApiKey: apiKey,
    });
    setStatus("BYOK provider saved locally. Drafts will bypass ApplyPilot servers and quotas.");
  } catch {
    setStatus("Enter a valid HTTPS base URL for your model provider.");
  }
});

document.getElementById("clear-byok").addEventListener("click", async () => {
  byokUrlInput.value = "";
  byokModelInput.value = "";
  byokKeyInput.value = "";
  await chrome.storage.local.remove(["byokBaseUrl", "byokModel", "byokApiKey"]);
  setStatus("Cleared local BYOK settings.");
});

document.getElementById("grant-site").addEventListener("click", async () => {
  const raw = siteOriginInput.value.trim();
  if (!raw) return;
  try {
    const pattern = originPattern(raw);
    const granted = await chrome.permissions.request({ origins: [pattern] });
    if (!granted) {
      setStatus("Site permission was not granted.");
      return;
    }
    if (chrome.scripting?.registerContentScripts) {
      const id = `custom-${new URL(raw).hostname.replace(/[^a-z0-9]/gi, "-")}`;
      await chrome.scripting.unregisterContentScripts({ ids: [id] }).catch(() => {});
      await chrome.scripting.registerContentScripts([
        {
          id,
          matches: [pattern],
          js: ["config.js", "autofill.js", "content.js"],
          allFrames: true,
          runAt: "document_idle",
        },
      ]);
    }
    setStatus(`Enabled ApplyPilot Copilot on ${new URL(raw).origin}.`);
  } catch {
    setStatus("Enter a valid site URL (for example https://careers.example.com).");
  }
});

void loadOptions();
