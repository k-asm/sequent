import type { CheckedProof } from "../../domain/check.ts";
import { fits, label, sequent, type Output } from "./format.ts";

export function renderTex(
  proof: CheckedProof,
  maxExpandedNodes: number,
): Output {
  if (!fits(proof, maxExpandedNodes)) return { kind: "limit" };
  const lines = [
    "\\documentclass{article}",
    "\\usepackage{bussproofs}",
    "\\begin{document}",
    "\\begin{prooftree}",
  ];
  function visit(id: number) {
    const step = proof.steps[id]!;
    for (const premise of step.premises) visit(premise);
    const formula = sequent(step.conclusion, true);
    if (step.premises.length === 0) {
      lines.push("\\AxiomC{$" + formula + "$}");
      return;
    }
    lines.push("\\RightLabel{$" + label(step.rule, true) + "$}");
    const command = step.premises.length === 1 ? "\\UnaryInfC" : "\\BinaryInfC";
    lines.push(command + "{$" + formula + "$}");
  }
  visit(proof.root);
  lines.push("\\end{prooftree}", "\\end{document}", "");
  return { kind: "output", text: lines.join("\n") };
}
