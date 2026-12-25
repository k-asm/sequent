import assert from "node:assert/strict";
import { test } from "node:test";
import { typescriptEngine } from "../src/adapters/engine/ts/index.ts";
import { parseGoal } from "../src/adapters/parse.ts";
import { prove } from "../src/application/prove.ts";
import { checkProof } from "../src/domain/check.ts";
import { optimizeProof } from "../src/domain/optimize.ts";
import { expandedSize } from "../src/domain/size.ts";
import type { System } from "../src/domain/proof.ts";

const budget = { maxStates: 10000, maxNodes: 10000 };

async function optimize(source: string, system: System) {
  const goal = parseGoal(source, system);
  const raw = await typescriptEngine.prove(goal, budget);
  assert.equal(raw.kind, "candidate");
  const original = checkProof(goal, raw.proof);
  assert.ok(original);
  const result = await prove(typescriptEngine, goal, budget);
  assert.equal(result.kind, "proved");
  assert.ok(checkProof(goal, result.proof));
  assert.ok(expandedSize(result.proof) <= expandedSize(original));
  return { goal, original, proof: result.proof };
}

test("LK and LJ keep only the structural steps needed for the requested context", async () => {
  for (const system of ["LK", "LJ"] as const) {
    for (const [source, rules] of [
      ["p, p→q ⇒ q", ["id", "id", "impL"]],
      ["p→q, p ⇒ q", ["id", "id", "impL", "exchangeL"]],
      ["p, p, p→q ⇒ q", ["id", "id", "impL", "weakeningL"]],
    ] as const) {
      const { proof } = await optimize(source, system);
      assert.deepEqual(
        proof.steps.map((step) => step.rule),
        rules,
      );
    }
  }
});

test("context adjustment retains necessary weakening and contraction", async () => {
  const projection = await optimize("p∧q ⇒ p", "LJ");
  assert.deepEqual(
    projection.proof.steps.map((step) => step.rule),
    ["id", "weakeningL", "andL"],
  );
  const negation = await optimize("⇒ ¬¬(p∨¬p)", "LJ");
  assert.ok(negation.proof.steps.some((step) => step.rule === "contractionL"));
  assert.ok(expandedSize(negation.proof) < expandedSize(negation.original));
  const multiple = await optimize("p, p→q ⇒ s, q, s", "LK");
  assert.ok(multiple.proof.steps.some((step) => step.rule === "weakeningR"));
});

test("the original proof is retained when optimization runs out of budget or cannot shorten it", async () => {
  const { goal, original } = await optimize("p, p→q ⇒ q", "LJ");
  assert.equal(optimizeProof(goal, original, 2), original);
  const unchanged = await optimize("⇒ p∨¬p", "LK");
  assert.equal(
    optimizeProof(unchanged.goal, unchanged.original, budget.maxNodes),
    unchanged.original,
  );
});

test("shared premises count twice in the expanded tree and remain shared in storage", async () => {
  const { proof } = await optimize("p ⇒ p∧p", "LK");
  assert.equal(proof.steps.length, 2);
  assert.equal(expandedSize(proof), 3);
  assert.deepEqual(proof.steps[proof.root]!.premises, [0, 0]);
});
