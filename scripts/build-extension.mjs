import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { strToU8, zipSync } from "fflate";

const EXTENSION_ORIGIN = (process.env.APPLYPILOT_EXTENSION_ORIGIN || "").trim().replace(/\/$/, "");

const files = [
  "manifest.json",
  "config.js",
  "autofill.js",
  "background.js",
  "content.js",
  "options.html",
  "options.js",
  "sidepanel.html",
  "sidepanel.js",
  "popup.html",
  "popup.js",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
];

function buildBaseEntries() {
  const entries = {};
  for (const file of files) {
    if (file === "config.js" && EXTENSION_ORIGIN) {
      entries[file] = strToU8(`globalThis.APPLYPILOT_DEFAULT_ORIGIN = ${JSON.stringify(EXTENSION_ORIGIN)};\n`);
    } else {
      entries[file] = readFileSync(`extension/${file}`);
    }
  }
  return entries;
}

function writeZip(outPath, entries) {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, zipSync(entries));
  console.log(`Built ${outPath} (${Object.keys(entries).length} files).`);
}

// 1. Chrome & Microsoft Edge MV3 bundle
const chromiumEntries = buildBaseEntries();
writeZip("public/applypilot-form-filler.zip", chromiumEntries);

// 2. Mozilla Firefox MV3 bundle (background scripts + sidebar_action + gecko id)
const baseManifest = JSON.parse(readFileSync("extension/manifest.json", "utf8"));
const firefoxManifest = {
  ...baseManifest,
  permissions: (baseManifest.permissions || []).filter((p) => p !== "sidePanel"),
  background: {
    scripts: ["background.js"],
  },
  sidebar_action: {
    default_panel: baseManifest.side_panel?.default_path || "sidepanel.html",
    default_title: baseManifest.name || "ApplyPilot Copilot",
    default_icon: baseManifest.action?.default_icon || {
      16: "icons/icon16.png",
      48: "icons/icon48.png",
    },
  },
  browser_specific_settings: {
    gecko: {
      id: "copilot@applypilot.app",
      strict_min_version: "128.0",
    },
  },
};
delete firefoxManifest.side_panel;

const firefoxEntries = {
  ...buildBaseEntries(),
  "manifest.json": strToU8(JSON.stringify(firefoxManifest, null, 2) + "\n"),
};
writeZip("public/applypilot-copilot-firefox.zip", firefoxEntries);
