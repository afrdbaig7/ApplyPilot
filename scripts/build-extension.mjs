import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { zipSync } from "fflate";

const files = [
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

const entries = Object.fromEntries(files.map((file) => [file, readFileSync(`extension/${file}`)]));
const outPath = "public/applypilot-form-filler.zip";
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, zipSync(entries));
console.log(`Built ${outPath} (${files.length} files).`);
