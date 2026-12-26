import { checkProof, matches, type CheckedProof } from "./check.ts";
import type { Goal, Proof, Step, System } from "./proof.ts";

export function introduceCuts(
  goal: Goal,
  original: CheckedProof,
  maxNodes: number,
): CheckedProof {
  const { steps, root, system } = original;
  const sizes: bigint[] = [];
  const replace = new Set<number>();
  for (const [index, step] of steps.entries()) {
    const [first, second] = step.premises;
    sizes.push(step.premises.reduce((total, id) => total + sizes[id]!, 1n));
    if (step.rule !== "andR" || step.conclusion.right.length !== 1) continue;
    const premise = steps[first!]!.conclusion;
    if (
      sizes[second!]! > 3n &&
      matches(steps[second!]!.conclusion, premise.left, premise.right)
    )
      replace.add(index);
  }
  if (!replace.size) return original;

  // Keep shared branches that still have other consumers.
  const needed = new Set([root]);
  for (let i = root; i >= 0; i--) {
    if (!needed.has(i)) continue;
    const premises = steps[i]!.premises;
    for (const id of replace.has(i) ? premises.slice(0, 1) : premises)
      needed.add(id);
  }
  const output: Step<System>[] = [];
  const ids: number[] = [];
  for (const [index, step] of steps.entries()) {
    if (!needed.has(index)) continue;
    if (replace.has(index)) {
      const first = step.premises[0]!;
      const a = steps[first]!.conclusion.right[0]!;
      const id =
        output.push({
          rule: "id",
          principal: null,
          premises: [],
          conclusion: { left: [a], right: [a] },
        }) - 1;
      const conjunction =
        output.push({
          rule: "andR",
          principal: step.principal,
          premises: [id, id],
          conclusion: { left: [a], right: step.conclusion.right },
        }) - 1;
      output.push({
        rule: "cut",
        principal: null,
        premises: [ids[first]!, conjunction],
        conclusion: step.conclusion,
      });
    } else {
      const [a, b] = step.premises;
      output.push(
        a === undefined
          ? step
          : b === undefined
            ? ({ ...step, premises: [ids[a]!] } as Step<System>)
            : ({ ...step, premises: [ids[a]!, ids[b]!] } as Step<System>),
      );
    }
    if (output.length > maxNodes) return original;
    ids[index] = output.length - 1;
  }
  return (
    checkProof(goal, { system, steps: output, root: ids[root]! } as Proof) ??
    original
  );
}
