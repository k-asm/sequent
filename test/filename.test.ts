import assert from "node:assert/strict";
import { test } from "node:test";
import { proofStem } from "../src/adapters/filename.ts";
import { parseGoal } from "../src/adapters/parse.ts";

test("equivalent spellings of a sequent share a short ASCII download stem", async () => {
  const stem = await proofStem(parseGoal("⇒ p∨¬p", "LK"));
  assert.match(stem, /^LK-[0-9a-f]{16}$/);
  assert.equal(stem, await proofStem(parseGoal("|- (p | (p -> ⊥))", "LK")));
});

test("the digest includes the calculus, order and multiplicity", async () => {
  const stems = await Promise.all(
    [
      parseGoal("p,q ⇒ p", "LK"),
      parseGoal("p,q ⇒ p", "LJ"),
      parseGoal("q,p ⇒ p", "LK"),
      parseGoal("p,p,q ⇒ p", "LK"),
    ].map(proofStem),
  );
  assert.equal(new Set(stems.map((s) => s.slice(3))).size, 4);
});
