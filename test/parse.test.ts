import assert from "node:assert/strict";
import { test } from "node:test";
import { parseGoal, ParseError } from "../src/adapters/parse.ts";

test("ASCII and Unicode syntax preserve precedence, associativity and duplicates", () => {
  const goal = parseGoal("p, p |- !p & q | r -> s -> t", "LJ");
  assert.deepEqual(goal, parseGoal("p,p ⇒ (((p→⊥)∧q)∨r)→(s→t)", "LJ"));
  assert.deepEqual(goal.sequent.left, [
    { kind: "atom", name: "p" },
    { kind: "atom", name: "p" },
  ]);
  assert.deepEqual(parseGoal("⇒", "LK").sequent, { left: [], right: [] });
  assert.equal(parseGoal("⊥ ⇒ p,q", "LK").sequent.right.length, 2);
});

test("errors identify the offending token or end of input", () => {
  for (const [source, start, end] of [
    ["⇒ p,q", 3, 4],
    ["⇒", 1, 1],
    ["p ⇒ (q", 6, 6],
    ["p, ⇒ q", 3, 4],
    ["⇒ p @", 4, 5],
  ] as const) {
    assert.throws(
      () => parseGoal(source, "LJ"),
      (error) =>
        error instanceof ParseError &&
        error.start === start &&
        error.end === end,
    );
  }
});
