import { matches, checkProof, type CheckedProof } from "../domain/check.ts";
import type { Formula, Goal, Proof, Sequent, System } from "../domain/proof.ts";
import { parseGoal } from "./parse.ts";

type RecordV1 = Proof & {
  format: 1;
  rules: 1 | 2;
  source: string;
  goal: Goal["sequent"];
};
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function formula(value: unknown): value is Formula {
  if (!object(value)) return false;
  switch (value.kind) {
    case "atom":
      return (
        typeof value.name === "string" &&
        /^[\p{L}_][\p{L}\p{N}_]*$/u.test(value.name)
      );
    case "bottom":
      return true;
    case "and":
    case "or":
    case "imp":
      return formula(value.left) && formula(value.right);
    default:
      return false;
  }
}
function sequent(value: unknown, system: System): value is Sequent<System> {
  return (
    object(value) &&
    Array.isArray(value.left) &&
    Array.isArray(value.right) &&
    (system === "LK" || value.right.length === 1) &&
    value.left.every(formula) &&
    value.right.every(formula)
  );
}
function validStep(value: unknown, system: System): boolean {
  if (
    !object(value) ||
    !sequent(value.conclusion, system) ||
    typeof value.rule !== "string" ||
    !Array.isArray(value.premises) ||
    !value.premises.every(Number.isSafeInteger)
  )
    return false;
  return (
    value.principal === null ||
    (object(value.principal) &&
      (value.principal.side === "left" || value.principal.side === "right") &&
      Number.isSafeInteger(value.principal.index))
  );
}
function record(value: unknown, maxNodes: number): value is RecordV1 {
  if (
    !object(value) ||
    value.format !== 1 ||
    (value.rules !== 1 && value.rules !== 2) ||
    typeof value.source !== "string" ||
    (value.system !== "LK" && value.system !== "LJ") ||
    !Number.isSafeInteger(value.root) ||
    !Array.isArray(value.steps) ||
    value.steps.length > maxNodes
  )
    return false;
  const system = value.system;
  return (
    sequent(value.goal, system) &&
    value.steps.every(
      (step) =>
        validStep(step, system) && (value.rules === 2 || step.rule !== "cut"),
    )
  );
}

export function saveProof(source: string, proof: CheckedProof): string {
  const goal = parseGoal(source, proof.system);
  if (!checkProof(goal, proof)) throw new Error("終式と証明が一致しません");
  const data: RecordV1 = {
    ...proof,
    format: 1,
    rules: proof.steps.some((step) => step.rule === "cut") ? 2 : 1,
    source,
    goal: goal.sequent,
  };
  return JSON.stringify(data);
}

export function loadProof(
  json: string,
  maxNodes: number,
): { source: string; proof: CheckedProof } {
  const data: unknown = JSON.parse(json);
  if (!record(data, maxNodes)) throw new Error("証明ファイルの形式が不正です");
  const goal = parseGoal(data.source, data.system);
  const proof = checkProof(goal, {
    system: data.system,
    steps: data.steps,
    root: data.root,
  } as Proof);
  if (!proof || !matches(data.goal, goal.sequent.left, goal.sequent.right))
    throw new Error("証明の検査に失敗しました");
  return { source: data.source, proof };
}
