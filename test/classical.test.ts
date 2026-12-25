import assert from "node:assert/strict";
import { test } from "node:test";
import { parseGoal } from "../src/adapters/parse.ts";
import { proveClassical } from "../src/adapters/engine/ts/classical.ts";
import { prove } from "../src/application/prove.ts";
import type { ProofEngine } from "../src/application/prove.ts";

const engine: ProofEngine = {
  async prove(goal, budget) {
    if (goal.system !== "LK") throw new Error("Expected LK");
    return proveClassical(goal.sequent, budget);
  },
};
const budget = { maxStates: 1000, maxNodes: 1000 };
test("G3cp produces checked LK proofs with ordered and repeated contexts", async () => {
  for (const source of [
    "⇒ p ∨ ¬p",
    "p, p, q, p→r ⇒ s, r, s",
    "p∧q, r ⇒ q",
    "⇒ s, p→p",
    "p∨q ⇒ q∨p",
    "p,q ⇒ p∧q",
    "p,⊥ ⇒",
    "⇒ ((p→q)→p)→p",
    "p→q,p ⇒ q",
  ]) {
    const result = await prove(engine, parseGoal(source, "LK"), budget);
    assert.equal(result.kind, "proved", source);
  }
});
test("open branches and limits are distinguished", async () => {
  for (const source of ["⇒", "p ⇒ q", "⇒ p∧q", "p∨q ⇒ p", "⇒ ⊥"]) {
    assert.equal(
      (await prove(engine, parseGoal(source, "LK"), budget)).kind,
      "unprovable",
      source,
    );
  }
  const goal = parseGoal("⇒ p∨¬p", "LK");
  assert.deepEqual(await prove(engine, goal, { ...budget, maxStates: 1 }), {
    kind: "limit",
    stage: "search",
  });
  assert.deepEqual(await prove(engine, goal, { ...budget, maxNodes: 1 }), {
    kind: "limit",
    stage: "convert",
  });
});
