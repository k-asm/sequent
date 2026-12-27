import assert from "node:assert/strict";
import { test } from "node:test";
import { checkProof } from "../src/domain/check.ts";
import { parseGoal } from "../src/adapters/parse.ts";
import { saveProof, loadProof } from "../src/adapters/record.ts";
import { renderTex } from "../src/adapters/render/tex.ts";
import { renderSvg } from "../src/adapters/render/svg.ts";

const source = "p_1 ⇒ p_1∧p_1";
const goal = parseGoal(source, "LJ");
assert.equal(goal.system, "LJ");
const atom = goal.sequent.left[0]!;
const proof = checkProof(goal, {
  system: "LJ",
  root: 1,
  steps: [
    {
      rule: "id",
      principal: null,
      premises: [],
      conclusion: { left: [atom], right: [atom] },
    },
    {
      rule: "andR",
      principal: { side: "right", index: 0 },
      premises: [0, 0],
      conclusion: goal.sequent,
    },
  ],
});
assert.ok(proof);
const measure = (text: string) => text.length * 10;

test("both formats expand shared premises and preserve the inference label", () => {
  const tex = renderTex(proof, 3);
  assert.equal(tex.kind, "output");
  assert.ok(tex.text.startsWith("\\begin{prooftree}\n"));
  assert.ok(tex.text.endsWith("\n\\end{prooftree}"));
  assert.equal(tex.text.match(/\\AxiomC/g)?.length, 2);
  assert.match(tex.text, /\\BinaryInfC/);
  assert.ok(tex.text.includes("p\\_1"));
  const svg = renderSvg(proof, 3, measure);
  assert.equal(svg.kind, "output");
  assert.match(svg.text, /^<svg .*viewBox=/);
  assert.equal(svg.text.match(/<text /g)?.length, 4);
  assert.ok(svg.text.includes("∧R"));
});

test("expansion limits leave the record available for import", () => {
  assert.deepEqual(renderTex(proof, 2), { kind: "limit" });
  assert.deepEqual(renderSvg(proof, 2, measure), { kind: "limit" });
  assert.deepEqual(loadProof(saveProof(source, proof), 2).proof, proof);
});
