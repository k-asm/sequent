import type { Proof } from "./proof.ts";

// Count occurrences in the unfolded tree without duplicating shared subproofs.
export function expandedSize(proof: Proof, limit = Infinity): number {
  const sizes: number[] = [];
  for (const step of proof.steps) {
    let size = 1;
    for (const id of step.premises) size += sizes[id]!;
    if (size > limit) return Infinity;
    sizes.push(size);
  }
  return sizes[proof.root]!;
}
