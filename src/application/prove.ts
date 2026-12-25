import { optimizeProof } from "../domain/optimize.ts";
import { checkProof, type CheckedProof } from "../domain/check.ts";
import type { Goal, Proof } from "../domain/proof.ts";

export type Budget = { readonly maxStates: number; readonly maxNodes: number };
type Failure =
  | { kind: "unprovable" }
  | { kind: "limit"; stage: "search" | "convert" }
  | { kind: "error"; message: string };

export type EngineResult = Failure | { kind: "candidate"; proof: Proof };
export interface ProofEngine {
  prove(goal: Goal, budget: Budget): Promise<EngineResult>;
}

export type ProveResult = Failure | { kind: "proved"; proof: CheckedProof };

export async function prove(
  engine: ProofEngine,
  goal: Goal,
  budget: Budget,
): Promise<ProveResult> {
  try {
    const result = await engine.prove(goal, budget);
    if (result.kind !== "candidate") return result;
    if (result.proof.steps.length > budget.maxNodes) {
      return { kind: "limit", stage: "convert" };
    }
    const proof = checkProof(goal, result.proof);
    if (!proof) return { kind: "error", message: "Invalid proof" };
    return {
      kind: "proved",
      proof: optimizeProof(goal, proof, budget.maxNodes),
    };
  } catch (error) {
    return {
      kind: "error",
      message: error instanceof Error ? error.message : "Proof engine failed",
    };
  }
}
