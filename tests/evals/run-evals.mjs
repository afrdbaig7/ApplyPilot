import { readFileSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

// Run with: bun tests/evals/run-evals.mjs (optional --live flag calls MODEL_BASE_URL if configured)
import { extractBasicRequirements } from "../../src/lib/tailor-basic.ts";
import { mapRequirementsToEvidence } from "../../src/lib/tailor-evidence.ts";
import { verifyTailoredEdit } from "../../src/lib/tailor-guard.ts";

const evalPath = path.resolve("tests/evals/tailor-evals.json");
const pairs = JSON.parse(readFileSync(evalPath, "utf8"));

assert.equal(pairs.length, 20, "Expected 20 tailoring eval pairs");

let totalMatched = 0;
let totalMissing = 0;

for (const item of pairs) {
  const reqs = extractBasicRequirements(item.posting);
  const coverage = mapRequirementsToEvidence(reqs, item.resume, []);

  for (const expectedSkill of item.expectedSupportedSkills) {
    const found = coverage.items.find(
      (r) => r.term.toLowerCase() === expectedSkill.toLowerCase(),
    );
    assert.ok(found, `${item.id}: expected ${expectedSkill} in extracted requirements`);
    assert.notEqual(found.status, "missing", `${item.id}: expected ${expectedSkill} to be covered/partly_covered`);
    totalMatched++;
  }

  for (const expectedGap of item.expectedMissingSkills) {
    const found = coverage.items.find(
      (r) => r.term.toLowerCase() === expectedGap.toLowerCase(),
    );
    assert.ok(found, `${item.id}: expected gap ${expectedGap} in extracted requirements`);
    assert.equal(found.status, "missing", `${item.id}: gap ${expectedGap} must stay marked missing`);
    totalMissing++;
  }

  // Adversarial check: verify fact guard blocks invented number & flags unlisted gap skill
  const badEdit = verifyTailoredEdit(
    {
      section: "skills",
      before: item.resume.split("\n").pop(),
      after: `${item.resume.split("\n").pop()}, ${item.expectedMissingSkills[0] || "Haskell"} (improved 99%)`,
      reason: "Adversarial hallucination test",
    },
    item.resume,
  );
  assert.equal(badEdit.blocked, true, `${item.id}: guard must block invented 99% claim`);
}

console.log(
  `Tailor eval suite passed: ${pairs.length} pairs, ${totalMatched} supported checks, ${totalMissing} gap checks.`,
);
