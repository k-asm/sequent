import { introduceCuts } from "../src/domain/cut.ts";
import { expandedSize } from "../src/domain/size.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { typescriptEngine } from "../src/adapters/engine/ts/index.ts";
import { parseGoal } from "../src/adapters/parse.ts";
import { prove } from "../src/application/prove.ts";
import type { Formula, Sequent, System } from "../src/domain/proof.ts";

// Each row lists the worlds accessible from that world, including itself.
const single = [[0]];
const frames = {
  LK: [single],
  LJ: [single, [[0, 1], [1]], [[0, 1, 2], [1, 2], [2]], [[0, 1, 2], [1], [2]]],
};

function models(frame: number[][]) {
  const valuations: number[] = [];
  for (let mask = 0; mask < 2 ** frame.length; mask++) {
    const holds = (world: number) => Boolean(mask & (1 << world));
    if (frame.every((above, world) => !holds(world) || above.every(holds)))
      valuations.push(mask);
  }
  return valuations.flatMap((p) =>
    valuations.map((q) => {
      function forces(formula: Formula, world: number): boolean {
        switch (formula.kind) {
          case "atom":
            assert.ok(formula.name === "p" || formula.name === "q");
            return Boolean((formula.name === "p" ? p : q) & (1 << world));
          case "bottom":
            return false;
          case "and":
            return forces(formula.left, world) && forces(formula.right, world);
          case "or":
            return forces(formula.left, world) || forces(formula.right, world);
          case "imp":
            return frame[world]!.every(
              (next) =>
                !forces(formula.left, next) || forces(formula.right, next),
            );
        }
      }
      return {
        frame,
        p,
        q,
        refutes: ({ left, right }: Sequent<System>) =>
          left.every((f) => forces(f, 0)) && !right.some((f) => forces(f, 0)),
      };
    }),
  );
}

const atoms = ["p", "q", "⊥"];
const formulas = [...atoms];
for (const a of atoms)
  for (const b of atoms)
    for (const op of ["∧", "∨", "→"]) formulas.push(`(${a}${op}${b})`);

for (const system of ["LK", "LJ"] as const) {
  const interpretations = frames[system].flatMap(models);
  test(`${system} semantics distinguish excluded middle and detect false sequents`, () => {
    assert.equal(interpretations.length, system === "LK" ? 4 : 54);
    const refuted = (source: string) =>
      interpretations.some((m) => m.refutes(parseGoal(source, system).sequent));
    assert.ok(refuted("p ⇒ q"));
    assert.equal(refuted("⇒ p∨¬p"), system === "LJ");
  });

  test(`${system} generated proofs have no semantic counterexample at any step`, async () => {
    let proved = 0;
    for (const a of formulas) {
      for (const b of formulas) {
        const sources = [
          `${a} ⇒ ${b}`,
          `${a}, ${a}→${b} ⇒ ${b}`,
          `${a}∨${b} ⇒ ${b}∨${a}`,
          system === "LK"
            ? `${a}, ${b} ⇒ ${b}, ${a}, ${b}`
            : `${a}, ${b} ⇒ ${b}∧${a}`,
        ];
        for (const source of sources) {
          const goal = parseGoal(source, system);
          const result = await prove(typescriptEngine, goal, {
            maxNodes: 10000,
            maxStates: 10000,
          });
          if (result.kind === "unprovable") continue;
          assert.equal(result.kind, "proved", source);
          proved++;
          for (const [index, step] of result.proof.steps.entries()) {
            const counterexample = interpretations.find((m) =>
              m.refutes(step.conclusion),
            );
            if (counterexample)
              assert.fail(
                `${source}, step ${index} (${step.rule}) refuted by ${JSON.stringify(counterexample)}`,
              );
          }
        }
      }
    }
    assert.equal(proved, 3147);
    const a = "((p→q)→((q→p)→(p→p)))";
    const goal = parseGoal("⇒ " + a + "∧" + a, system);
    const result = await prove(typescriptEngine, goal, {
      maxNodes: 10000,
      maxStates: 10000,
    });
    assert.equal(result.kind, "proved");
    const shortened = introduceCuts(goal, result.proof, 10000);
    assert.ok(expandedSize(shortened) < expandedSize(result.proof));
    for (const step of shortened.steps)
      assert.ok(interpretations.every((m) => !m.refutes(step.conclusion)));
  });
}
