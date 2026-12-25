import type { CheckedProof } from "../../domain/check.ts";
import type { Formula, Rule, Sequent, System } from "../../domain/proof.ts";

export type Output = { kind: "output"; text: string } | { kind: "limit" };
export function fits(proof: CheckedProof, maxExpandedNodes: number): boolean {
  const sizes: number[] = [];
  for (const step of proof.steps) {
    let size = 1;
    for (const id of step.premises) size += sizes[id]!;
    if (size > maxExpandedNodes) return false;
    sizes.push(size);
  }
  return true;
}

const labels: Record<Rule<System>, string> = {
  id: "Id",
  bottomL: "⊥L",
  andL: "∧L",
  andR: "∧R",
  orL: "∨L",
  orR: "∨R",
  orR0: "∨R₀",
  orR1: "∨R₁",
  impL: "→L",
  impR: "→R",
  exchangeL: "EL",
  exchangeR: "ER",
  weakeningL: "WL",
  weakeningR: "WR",
  contractionL: "CL",
  contractionR: "CR",
};
const texSymbols: Record<string, string> = {
  "⊥": "\\bot ",
  "∧": "\\land ",
  "∨": "\\lor ",
  "→": "\\to ",
  "⇒": "\\Rightarrow ",
  "₀": "_0",
  "₁": "_1",
};
function symbols(text: string, tex: boolean): string {
  return tex ? text.replace(/[⊥∧∨→⇒₀₁]/gu, (c) => texSymbols[c]!) : text;
}
export function label(rule: Rule<System>, tex: boolean): string {
  return symbols(labels[rule], tex);
}
function formula(value: Formula, tex: boolean): string {
  if (value.kind === "atom")
    return tex ? value.name.replaceAll("_", "\\_") : value.name;
  if (value.kind === "bottom") return symbols("⊥", tex);
  const op = { and: "∧", or: "∨", imp: "→" }[value.kind];
  const left = formula(value.left, tex);
  const right = formula(value.right, tex);
  return "(" + left + " " + symbols(op, tex) + " " + right + ")";
}
export function sequent(value: Sequent<System>, tex: boolean): string {
  const context = (list: readonly Formula[]) =>
    list.map((f) => formula(f, tex)).join(", ");
  return [context(value.left), symbols("⇒", tex), context(value.right)]
    .join(" ")
    .trim();
}
