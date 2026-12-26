import type { Formula, Goal, Proof, Sequent, Step, System } from "./proof.ts";

declare const checked: unique symbol;
export type CheckedProof = Proof & { readonly [checked]: true };
type Context = readonly Formula[];
type Judgment = Sequent<System>;

export function equal(a: Formula, b: Formula): boolean {
  if (a.kind === "atom") return b.kind === "atom" && a.name === b.name;
  if (a.kind === "bottom") return b.kind === "bottom";
  return a.kind === b.kind && equal(a.left, b.left) && equal(a.right, b.right);
}

function same(a: Context, b: Context): boolean {
  return (
    a.length === b.length && a.every((formula, i) => equal(formula, b[i]!))
  );
}

export function matches(
  actual: Judgment,
  left: Context,
  right: Context,
): boolean {
  return same(actual.left, left) && same(actual.right, right);
}

function validStep(
  system: System,
  step: Step<System>,
  premises: Judgment[],
): boolean {
  const { left, right } = step.conclusion;
  const { rule, principal } = step;
  if (system === "LJ" && right.length !== 1) return false;
  if (rule === "id")
    return (
      !principal && !premises.length && left.length === 1 && same(left, right)
    );
  if (rule === "bottomL")
    return (
      !principal &&
      !premises.length &&
      left.length === 1 &&
      left[0]?.kind === "bottom" &&
      (system === "LJ" || !right.length)
    );

  if (rule === "cut") {
    const [first, second] = premises;
    const a = first?.right[0];
    return (
      principal === null &&
      premises.length === 2 &&
      !!a &&
      first!.right.length === 1 &&
      !!second?.left[0] &&
      equal(a, second.left[0]) &&
      matches(
        step.conclusion,
        [...first!.left, ...second.left.slice(1)],
        second.right,
      )
    );
  }

  const isLeft = rule.endsWith("L");
  const side = isLeft ? "left" : "right";
  if (!principal || principal.side !== side) return false;
  const index = principal.index;
  const context = step.conclusion[side];
  const formula = context[index];
  const [first, second] = premises;
  if (!formula || !Number.isInteger(index) || !first) return false;
  if (
    premises.length !==
    (rule === "andR" || rule === "orL" || rule === "impL" ? 2 : 1)
  )
    return false;

  if (
    rule === "exchangeL" ||
    rule === "exchangeR" ||
    rule === "weakeningL" ||
    rule === "weakeningR" ||
    rule === "contractionL" ||
    rule === "contractionR"
  ) {
    if (!isLeft && system === "LJ") return false;
    const before = context.slice(0, index);
    const after = context.slice(index + 1);
    const other = isLeft ? "right" : "left";
    if (!same(first[other], step.conclusion[other])) return false;
    if (rule === "exchangeL" || rule === "exchangeR") {
      const next = after[0];
      return (
        !!next &&
        same(first[side], [...before, next, formula, ...after.slice(1)])
      );
    }
    if (rule === "weakeningL" || rule === "weakeningR")
      return same(first[side], [...before, ...after]);
    return same(first[side], [...before, formula, formula, ...after]);
  }

  if (
    index !== (isLeft ? left.length - 1 : 0) ||
    formula.kind === "atom" ||
    formula.kind === "bottom"
  )
    return false;
  const { left: a, right: b } = formula;
  const gamma = left.slice(0, -1);
  const delta = right.slice(1);
  switch (rule) {
    case "andL":
      return formula.kind === "and" && matches(first, [...gamma, a, b], right);
    case "andR":
      return (
        formula.kind === "and" &&
        matches(first, left, [a, ...delta]) &&
        matches(second!, left, [b, ...delta])
      );
    case "orL":
      return (
        formula.kind === "or" &&
        matches(first, [...gamma, a], right) &&
        matches(second!, [...gamma, b], right)
      );
    case "orR":
      return (
        system === "LK" &&
        formula.kind === "or" &&
        matches(first, left, [a, b, ...delta])
      );
    case "orR0":
    case "orR1":
      return (
        system === "LJ" &&
        formula.kind === "or" &&
        matches(first, left, [rule === "orR0" ? a : b])
      );
    case "impR":
      return (
        formula.kind === "imp" && matches(first, [...left, a], [b, ...delta])
      );
    case "impL":
      return (
        formula.kind === "imp" &&
        equalHead(first.right, a) &&
        equalHead(second!.left.slice(-1), b) &&
        same(gamma, [...first.left, ...second!.left.slice(0, -1)]) &&
        same(right, [...first.right.slice(1), ...second!.right])
      );
    default:
      return false;
  }
}

function equalHead(context: Context, formula: Formula): boolean {
  return !!context[0] && equal(context[0], formula);
}

export function checkProof(goal: Goal, proof: Proof): CheckedProof | null {
  const { steps, root, system } = proof;
  const last = steps[root];
  if (
    system !== goal.system ||
    root !== steps.length - 1 ||
    !last ||
    !matches(last.conclusion, goal.sequent.left, goal.sequent.right)
  )
    return null;
  const referenced = new Set<number>();
  for (const [index, step] of steps.entries()) {
    const premises: Judgment[] = [];
    for (const id of step.premises) {
      const premise = steps[id];
      if (!Number.isInteger(id) || !premise || id >= index) return null;
      referenced.add(id);
      premises.push(premise.conclusion);
    }
    if (!validStep(system, step, premises)) return null;
  }
  // Every non-root node must have a parent with a larger index.
  return referenced.size === root ? (proof as CheckedProof) : null;
}
