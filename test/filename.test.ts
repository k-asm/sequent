import assert from "node:assert/strict";
import { test } from "node:test";
import { proofFilename } from "../src/adapters/filename.ts";

test("downloads use a common sequent name with the selected system and extension", () => {
  assert.equal(
    proofFilename("LJ", "p, p -> q |- q", "json"),
    "LJ-p,p→q⇒q.json",
  );
  assert.equal(proofFilename("LK", "⇒ p ∨ ¬p", "svg"), "LK-⇒p∨¬p.svg");
  assert.equal(proofFilename("LK", "|- p | !p", "tex"), "LK-⇒p∨¬p.tex");
});
test("long sequents retain distinct names and exclude path separators", () => {
  const prefix = "変数".repeat(60);
  const first = proofFilename("LK", prefix + "⇒p", "svg");
  assert.notEqual(first, proofFilename("LK", prefix + "⇒q", "svg"));
  assert.ok(Buffer.byteLength(first) < 255);
  assert.doesNotMatch(proofFilename("LK", "../a,b\\c⇒p", "tex"), /[\\/]/);
});
