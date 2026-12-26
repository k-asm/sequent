import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGoal } from "../src/adapters/parse.ts";
import { saveProof, loadProof } from "../src/adapters/record.ts";
import { typescriptEngine } from "../src/adapters/engine/ts/index.ts";
import { prove } from "../src/application/prove.ts";

async function generate(source: string, system: "LK" | "LJ") {
  const result = await prove(typescriptEngine, parseGoal(source, system), {
    maxStates: 1000,
    maxNodes: 1000,
  });
  assert.equal(result.kind, "proved");
  return result.proof;
}

test("records restore the same proof without searching", async () => {
  for (const [source, system] of [
    ["⇒ p∨¬p", "LK"],
    ["q,(p→q)→r ⇒ r", "LJ"],
  ] as const) {
    const proof = await generate(source, system);
    assert.deepEqual(loadProof(saveProof(source, proof), 1000), {
      source,
      proof,
    });
    assert.throws(() => saveProof("⇒ p", proof));
  }
});

test("import rejects altered metadata, formulae, inference rules and references", async () => {
  const source = "⇒ p→p";
  const json = saveProof(source, await generate(source, "LJ"));
  for (const change of [
    { format: 2 },
    { rules: 0 },
    { source: "⇒ q→q" },
    { goal: { left: [], right: [] } },
    { root: 0 },
    { steps: [{ rule: "id", conclusion: { left: [null], right: [] } }] },
    {
      steps: [
        {
          rule: "unknown",
          premises: [],
          principal: null,
          conclusion: { left: [], right: [] },
        },
      ],
    },
  ]) {
    assert.throws(() =>
      loadProof(JSON.stringify({ ...JSON.parse(json), ...change }), 1000),
    );
  }
  assert.throws(() => loadProof(json, 1));
  const data = JSON.parse(json);
  data.steps[1].premises = [1];
  assert.throws(() => loadProof(JSON.stringify(data), 1000));
});

test("the cut-free record format rejects cut even with valid premises", () => {
  const goal = parseGoal("p ⇒ p", "LK").sequent;
  const record = {
    format: 1,
    rules: 1,
    system: "LK",
    source: "p ⇒ p",
    goal,
    root: 1,
    steps: [
      { rule: "id", conclusion: goal, premises: [], principal: null },
      { rule: "cut", conclusion: goal, premises: [0, 0], principal: null },
    ],
  };
  assert.throws(
    () => loadProof(JSON.stringify(record), 10),
    /証明ファイルの形式/,
  );
});
