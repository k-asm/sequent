import assert from "node:assert/strict";
import { test } from "node:test";
import { prove, type ProofEngine } from "../src/application/prove.ts";
import type { Goal } from "../src/domain/proof.ts";

const p = { kind: "atom", name: "p" } as const;
const goal: Goal = { system: "LJ", sequent: { left: [p], right: [p] } };
const budget = { maxStates: 10, maxNodes: 10 };
const engine: ProofEngine = {
  async prove() {
    return {
      kind: "candidate",
      proof: {
        system: "LJ",
        root: 0,
        steps: [
          {
            rule: "id",
            principal: null,
            premises: [],
            conclusion: goal.sequent,
          },
        ],
      },
    };
  },
};

test("only a checked candidate for the requested goal becomes a proof", async () => {
  assert.equal((await prove(engine, goal, budget)).kind, "proved");
  const other: Goal = { system: "LJ", sequent: { left: [], right: [p] } };
  assert.equal((await prove(engine, other, budget)).kind, "error");
  assert.deepEqual(await prove(engine, goal, { ...budget, maxNodes: 0 }), {
    kind: "limit",
    stage: "convert",
  });
});

test("engine failure and search limits remain distinct from unprovability", async () => {
  const failed: ProofEngine = {
    async prove() {
      throw new Error("engine failure");
    },
  };
  assert.equal((await prove(failed, goal, budget)).kind, "error");
  const limited: ProofEngine = {
    async prove() {
      return { kind: "limit", stage: "search" };
    },
  };
  assert.deepEqual(await prove(limited, goal, budget), {
    kind: "limit",
    stage: "search",
  });
});
