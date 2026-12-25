import assert from "node:assert/strict";
import { test } from "node:test";
import { ruleExample } from "../src/rule-examples.ts";
import { ruleGroups, rules } from "../src/rules.ts";
import { renderSvg } from "../src/adapters/render/svg.ts";
import { label } from "../src/adapters/render/format.ts";

test("each documented rule has a checked diagram ending in that rule", () => {
  const keys = [...ruleGroups.common, ...ruleGroups.LK, ...ruleGroups.LJ];
  assert.deepEqual([...keys].sort(), Object.keys(rules).sort());
  for (const key of keys) {
    const proof = ruleExample(key);
    assert.equal(proof.steps[proof.root]?.rule, key);
    const svg = renderSvg(proof, 10, (text) => text.length * 12);
    assert.equal(svg.kind, "output");
    if (proof.root) assert.ok(svg.text.includes(label(key, false)));
  }
});
