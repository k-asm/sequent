import { checkProof, equal, type CheckedProof } from "./check.ts";
import type { Formula, Goal, Proof, Sequent, Step, System } from "./proof.ts";
import { expandedSize } from "./size.ts";

type Judgment = Sequent<System>;
type Context = readonly Formula[];
type StructuralRule = "exchange" | "weakening" | "contraction";
const limit = Symbol("optimization limit");

// A principal occurrence is supplied by the logical rule. Keep other occurrences
// available for the surrounding context, even if they have the same formula.
function without(context: Context, ...principal: Formula[]): Formula[] {
  const remaining = context.slice();
  for (const formula of principal) {
    const index = remaining.findIndex((item) => equal(item, formula));
    if (index >= 0) remaining.splice(index, 1);
  }
  return remaining;
}

function shared(first: Context, second: Context): Context {
  const extra = second.slice();
  for (const formula of first) {
    const index = extra.findIndex((item) => equal(item, formula));
    if (index >= 0) extra.splice(index, 1);
  }
  return [...first, ...extra];
}

export function optimizeProof(
  goal: Goal,
  original: CheckedProof,
  maxNodes: number,
): CheckedProof {
  if (original.steps.length < 2) return original;
  const steps: Step<System>[] = [];
  const cores: number[] = [];
  // Bound context comparisons and copying as well as the number of new steps.
  let work = maxNodes * 64;

  function spend(units: number) {
    work -= units;
    if (work < 0) throw limit;
  }

  function add(step: Step<System>): number {
    if (steps.length >= maxNodes) throw limit;
    spend(step.conclusion.left.length + step.conclusion.right.length + 1);
    return steps.push(step) - 1;
  }

  function conclusion(id: number): Judgment {
    return steps[id]!.conclusion;
  }

  function align(id: number, target: Judgment): number {
    for (const side of ["left", "right"] as const) {
      const context = conclusion(id)[side].slice();
      const expected = target[side];
      spend((context.length + expected.length) * (context.length + 1));
      function emit(rule: StructuralRule, index: number) {
        id = add({
          rule: side === "left" ? `${rule}L` : `${rule}R`,
          principal: { side, index },
          premises: [id],
          conclusion: { ...conclusion(id), [side]: context.slice() },
        });
      }
      function swap(index: number) {
        [context[index], context[index + 1]] = [
          context[index + 1]!,
          context[index]!,
        ];
        emit("exchange", index);
      }

      // Contract surplus copies before inserting missing formulas. This avoids
      // moving a freshly weakened formula across the same context twice.
      for (let index = context.length - 1; index >= 0; index--) {
        const formula = context[index]!;
        const needed = expected.filter((item) => equal(item, formula)).length;
        if (!needed) throw limit;
        const present = context
          .slice(0, index + 1)
          .filter((item) => equal(item, formula)).length;
        if (present <= needed) continue;
        const match = context
          .slice(0, index)
          .findLastIndex((item) => equal(item, formula));
        for (let at = index - 1; at > match; at--) swap(at);
        context.splice(match, 1);
        emit("contraction", match);
      }
      for (const [index, formula] of expected.entries()) {
        const found = context.findIndex(
          (item, at) => at >= index && equal(item, formula),
        );
        if (found < 0) {
          context.splice(index, 0, formula);
          emit("weakening", index);
        } else {
          for (let at = found - 1; at >= index; at--) swap(at);
        }
      }
    }
    return id;
  }

  // Discharge only the required occurrences. If a premise uses the same
  // formula repeatedly, contract surplus copies before applying the rule.
  function residual(
    context: Context,
    original: Context,
    ...operands: Formula[]
  ): Context {
    const remaining = without(context, ...operands);
    const available = original.slice();
    return remaining.filter((formula) => {
      const index = available.findIndex((item) => equal(item, formula));
      if (index < 0) return false;
      available.splice(index, 1);
      return true;
    });
  }

  // Each logical inference receives the smallest contexts constructed for its
  // premises. The final alignment restores the exact order and multiplicity.
  function rebuild(
    step: Step<System>,
    first: number,
    second: number | undefined,
  ): number {
    const x = conclusion(first);
    const y = second === undefined ? x : conclusion(second);
    const principal = step.principal!;
    const formula = step.conclusion[principal.side][principal.index]!;
    if (formula.kind === "atom" || formula.kind === "bottom") throw limit;
    const { left: a, right: b } = formula;
    spend(
      (x.left.length + x.right.length + y.left.length + y.right.length + 1) **
        2,
    );
    switch (step.rule) {
      case "impL": {
        const gamma = residual(y.left, step.conclusion.left.slice(0, -1), b);
        const delta = residual(x.right, step.conclusion.right, a);
        const left = [...x.left, ...gamma, formula];
        return add({
          rule: "impL",
          principal: { side: "left", index: left.length - 1 },
          premises: [
            align(first, { left: x.left, right: [a, ...delta] }),
            align(second!, { left: [...gamma, b], right: y.right }),
          ],
          conclusion: { left, right: [...delta, ...y.right] },
        });
      }
      case "andL":
      case "orL": {
        const operands = step.rule === "andL" ? [a, b] : [a];
        const gamma = residual(
          x.left,
          step.conclusion.left.slice(0, -1),
          ...operands,
        );
        const left =
          step.rule === "orL"
            ? shared(
                gamma,
                residual(y.left, step.conclusion.left.slice(0, -1), b),
              )
            : gamma;
        const right = shared(x.right, y.right);
        const premise = align(first, { left: [...left, ...operands], right });
        const conclusion = { left: [...left, formula], right };
        const principal = { side: "left" as const, index: left.length };
        if (step.rule === "andL")
          return add({
            rule: "andL",
            principal,
            conclusion,
            premises: [premise],
          });
        return add({
          rule: "orL",
          principal,
          conclusion,
          premises: [premise, align(second!, { left: [...left, b], right })],
        });
      }
      case "andR": {
        const left = shared(x.left, y.left);
        const delta = shared(
          residual(x.right, step.conclusion.right.slice(1), a),
          residual(y.right, step.conclusion.right.slice(1), b),
        );
        return add({
          rule: "andR",
          principal,
          premises: [
            align(first, { left, right: [a, ...delta] }),
            align(second!, { left, right: [b, ...delta] }),
          ],
          conclusion: { left, right: [formula, ...delta] },
        });
      }
      case "impR":
      case "orR":
      case "orR0":
      case "orR1": {
        const left =
          step.rule === "impR"
            ? residual(x.left, step.conclusion.left, a)
            : x.left;
        const operands =
          step.rule === "orR" ? [a, b] : [step.rule === "orR0" ? a : b];
        const delta = residual(
          x.right,
          step.conclusion.right.slice(1),
          ...operands,
        );
        const premise = align(first, {
          left: step.rule === "impR" ? [...left, a] : left,
          right: [...operands, ...delta],
        });
        return add({
          rule: step.rule,
          principal,
          premises: [premise],
          conclusion: { left, right: [formula, ...delta] },
        });
      }
      default:
        throw limit;
    }
  }

  try {
    for (const step of original.steps) {
      if (step.rule === "id" || step.rule === "bottomL") {
        cores.push(add(step));
      } else if (
        step.rule.startsWith("weakening") ||
        step.rule.startsWith("exchange") ||
        step.rule.startsWith("contraction")
      ) {
        cores.push(cores[step.premises[0]!]!);
      } else {
        const [first, second] = step.premises;
        cores.push(
          rebuild(
            step,
            cores[first!]!,
            second === undefined ? undefined : cores[second]!,
          ),
        );
      }
    }
    const root = align(cores[original.root]!, goal.sequent);
    // All logical rules come from the checked original. The checker below
    // verifies the reconstructed contexts and the rules allowed by the system.
    const candidate = { system: original.system, steps, root } as Proof;
    const originalSize = expandedSize(original);
    if (expandedSize(candidate, originalSize) >= originalSize) return original;
    return checkProof(goal, candidate) ?? original;
  } catch (error) {
    if (error === limit) return original;
    throw error;
  }
}
