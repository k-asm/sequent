import { test } from "node:test";
import assert from "node:assert/strict";
import { checkProof } from "../src/domain/check.ts";
import type { Formula, Goal, Proof, Step } from "../src/domain/proof.ts";

const p = { kind: "atom", name: "p" } as const;
const q = { kind: "atom", name: "q" } as const;
const implication = { kind: "imp", left: p, right: q } as const;
function identity(formula: Formula) {
  return {
    rule: "id",
    premises: [],
    principal: null,
    conclusion: { left: [formula], right: [formula] },
  } as const;
}
const goal: Goal = {
  system: "LJ",
  sequent: { left: [p, implication], right: [q] },
};
const application: Step<"LJ"> = {
  rule: "impL",
  premises: [0, 1],
  principal: { side: "left", index: 1 },
  conclusion: goal.sequent,
};
const proof: Proof = {
  system: "LJ",
  steps: [identity(p), identity(q), application],
  root: 2,
};

test("LJ accepts implication elimination with ordered contexts", () => {
  assert.ok(checkProof(goal, proof));
});

test("rejects altered principal, premise order, duplicate context and root", () => {
  const changes: Step<"LJ">[] = [
    { ...application, principal: { side: "left", index: 0 } },
    { ...application, premises: [1, 0] },
    { ...application, conclusion: { left: [p, p, implication], right: [q] } },
    { ...application, premises: [0, 2] },
  ];
  for (const step of changes) {
    assert.equal(
      checkProof(goal, {
        system: "LJ",
        steps: [identity(p), identity(q), step],
        root: 2,
      }),
      null,
    );
  }
  assert.equal(checkProof(goal, { ...proof, root: 1 }), null);
  assert.equal(
    checkProof(
      { system: "LJ", sequent: { left: [implication, p], right: [q] } },
      proof,
    ),
    null,
  );
});

test("rejects unreachable nodes and permits shared premises", () => {
  const conclusion = {
    left: [p],
    right: [{ kind: "and", left: p, right: p }],
  } as const;
  const step: Step<"LJ"> = {
    rule: "andR",
    principal: { side: "right", index: 0 },
    premises: [0, 0],
    conclusion,
  };
  const target: Goal = { system: "LJ", sequent: conclusion };
  assert.ok(
    checkProof(target, { system: "LJ", steps: [identity(p), step], root: 1 }),
  );
  assert.equal(
    checkProof(target, {
      system: "LJ",
      steps: [identity(p), identity(p), step],
      root: 2,
    }),
    null,
  );
});

test("LK proves excluded middle using multiple succedents", () => {
  const negation = { kind: "imp", left: p, right: { kind: "bottom" } } as const;
  const conclusion = {
    left: [],
    right: [{ kind: "or", left: p, right: negation }],
  } as const;
  const right = { side: "right", index: 0 } as const;
  const steps: Step<"LK">[] = [
    identity(p),
    {
      rule: "weakeningR",
      principal: right,
      premises: [0],
      conclusion: { left: [p], right: [{ kind: "bottom" }, p] },
    },
    {
      rule: "impR",
      principal: right,
      premises: [1],
      conclusion: { left: [], right: [negation, p] },
    },
    {
      rule: "exchangeR",
      principal: right,
      premises: [2],
      conclusion: { left: [], right: [p, negation] },
    },
    { rule: "orR", principal: right, premises: [3], conclusion },
  ];
  assert.ok(
    checkProof(
      { system: "LK", sequent: conclusion },
      { system: "LK", steps, root: 4 },
    ),
  );
});

test("bottom axiom depends on the system", () => {
  const bottom = { kind: "bottom" } as const;
  const lk = { left: [bottom], right: [] } as const;
  const lj = { left: [bottom], right: [q] } as const;
  const axiom = { rule: "bottomL", principal: null, premises: [] } as const;
  assert.ok(
    checkProof(
      { system: "LK", sequent: lk },
      { system: "LK", steps: [{ ...axiom, conclusion: lk }], root: 0 },
    ),
  );
  assert.ok(
    checkProof(
      { system: "LJ", sequent: lj },
      { system: "LJ", steps: [{ ...axiom, conclusion: lj }], root: 0 },
    ),
  );
  assert.equal(
    checkProof(
      { system: "LK", sequent: lj },
      { system: "LK", steps: [{ ...axiom, conclusion: lj }], root: 0 },
    ),
    null,
  );
});
