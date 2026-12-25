import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGoal } from "../src/adapters/parse.ts";
import { searchIntuitionistic } from "../src/adapters/engine/ts/intuitionistic.ts";

function search(source: string, maxStates = 1000) {
  const goal = parseGoal(source, "LJ");
  assert.equal(goal.system, "LJ");
  return searchIntuitionistic(goal.sequent, maxStates);
}

test("G4ip handles all four antecedent forms and bottom", () => {
  for (const [source, rule] of [
    ["p,p→q ⇒ q", "atomImp"],
    ["p,q,(p∧q)→r ⇒ r", "andImp"],
    ["q,(p∨q)→r ⇒ r", "orImp"],
    ["q,(p→q)→r ⇒ r", "impImp"],
    ["⊥→p,q→q ⇒ q→q", "id"],
    ["q,⊥→p ⇒ q∨r", "bottomImp"],
  ] as const) {
    const result = search(source);
    assert.ok(result && result !== "limit");
    assert.equal(result.rule, rule);
  }
});
test("G4ip backtracks over disjunctions and implications", () => {
  for (const source of [
    "q ⇒ p∨q",
    "(p→q)→r,q ⇒ r",
    "(p→s)→t,(q→q)→r ⇒ r",
    "p∨q ⇒ q∨p",
    "⇒ ¬¬(p∨¬p)",
  ] as const) {
    const result = search(source);
    assert.ok(result && result !== "limit", source);
  }
  for (const source of [
    "⇒ p∨¬p",
    "p,(p→q)→r ⇒ r",
    "⇒ ((p→q)→p)→p",
    "⊥→p ⇒ p",
  ] as const) {
    assert.equal(search(source), null, source);
  }
  assert.equal(search("⇒ p∨¬p", 1), "limit");
});
