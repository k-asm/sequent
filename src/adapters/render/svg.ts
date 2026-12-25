import type { CheckedProof } from "../../domain/check.ts";
import { fits, label, sequent, type Output } from "./format.ts";

type Layout = {
  width: number;
  height: number;
  center: number;
  line: number;
  text: string;
  rule: string;
  children: Layout[];
};
const gap = 24;
const margin = 12;

function escape(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function renderSvg(
  proof: CheckedProof,
  maxExpandedNodes: number,
  measure: (text: string) => number,
): Output {
  if (!fits(proof, maxExpandedNodes)) return { kind: "limit" };
  const layouts: Layout[] = [];
  for (const step of proof.steps) {
    const children = step.premises.map((id) => layouts[id]!);
    const text = sequent(step.conclusion, false);
    const rule = children.length ? label(step.rule, false) : "";
    const span =
      children.reduce((sum, c) => sum + c.width, 0) +
      gap * Math.max(0, children.length - 1);
    const line = Math.max(measure(text), span);
    const center = line / 2;
    const width = line + (rule ? measure(rule) + 10 : 0);
    const height = children.length
      ? Math.max(...children.map((c) => c.height)) + 36
      : 22;
    layouts.push({ width, height, center, line, text, rule, children });
  }
  const root = layouts[proof.root]!;
  const width = Math.ceil(root.width + 2 * margin);
  const height = root.height + 2 * margin;
  const lines = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    '<g font-family="serif" font-size="18" fill="#172332" text-anchor="middle">',
  ];
  function draw(node: Layout, x: number, bottom: number) {
    const center = x + node.center;
    lines.push(
      `<text x="${center}" y="${bottom - 4}">${escape(node.text)}</text>`,
    );
    if (!node.children.length) return;
    const y = bottom - 26;
    lines.push(
      `<line x1="${x}" x2="${x + node.line}" y1="${y}" y2="${y}" stroke="currentColor"/>`,
    );
    lines.push(
      `<text text-anchor="start" x="${x + node.line + 6}" y="${y + 6}">${escape(node.rule)}</text>`,
    );
    const span =
      node.children.reduce((sum, c) => sum + c.width, 0) +
      gap * (node.children.length - 1);
    let at = center - span / 2;
    for (const child of node.children) {
      draw(child, at, bottom - 36);
      at += child.width + gap;
    }
  }
  draw(root, margin, height - margin);
  lines.push("</g>", "</svg>");
  return { kind: "output", text: lines.join("\n") };
}
