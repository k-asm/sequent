import type { Budget, EngineResult } from "../../../application/prove.ts";
import type { Sequent, Step } from "../../../domain/proof.ts";

type Judgment = Sequent<"LK">;
type Side = "left" | "right";
type Branch = { goal: Judgment } & (
  | { rule: "id" | "bottomL" }
  | { rule: "exchangeL" | "exchangeR"; index: number; first: Branch }
  | { rule: "andL" | "orR" | "impR"; first: Branch }
  | { rule: "andR" | "orL" | "impL"; first: Branch; second: Branch }
);

export function proveClassical(goal: Judgment, budget: Budget): EngineResult {
  const cache = new Map<string, Branch | null>();
  const steps: Step<"LK">[] = [];
  const converted = new Map<Branch, number>();
  const limit = Symbol();
  let stage: "search" | "convert" = "search";

  function search(current: Judgment): Branch | null {
    const key = JSON.stringify(current);
    const known = cache.get(key);
    if (known !== undefined) return known;
    if (cache.size >= budget.maxStates) throw limit;
    cache.set(key, null);
    const result = decompose(current);
    cache.set(key, result);
    return result;
  }

  function decompose(current: Judgment): Branch | null {
    const { left, right } = current;
    if (left.some((f) => f.kind === "bottom"))
      return { goal: current, rule: "bottomL" };
    if (
      left.some(
        (f) =>
          f.kind === "atom" &&
          right.some((g) => g.kind === "atom" && g.name === f.name),
      )
    )
      return { goal: current, rule: "id" };
    const l = left.at(-1);
    const r = right[0];
    const gamma = left.slice(0, -1);
    const delta = right.slice(1);
    if (l && l.kind !== "atom") {
      if (l.kind === "bottom") return { goal: current, rule: "bottomL" };
      const { left: a, right: b } = l;
      if (l.kind === "and") {
        const first = search({ left: [...gamma, a, b], right });
        return first && { goal: current, rule: "andL", first };
      }
      const first =
        l.kind === "or"
          ? search({ left: [...gamma, a], right })
          : search({ left: gamma, right: [a, ...right] });
      if (!first) return null;
      const second = search({ left: [...gamma, b], right });
      return (
        second && {
          goal: current,
          rule: l.kind === "or" ? "orL" : "impL",
          first,
          second,
        }
      );
    }
    if (r && r.kind !== "atom" && r.kind !== "bottom") {
      const { left: a, right: b } = r;
      if (r.kind === "imp") {
        const first = search({ left: [...left, a], right: [b, ...delta] });
        return first && { goal: current, rule: "impR", first };
      }
      if (r.kind === "or") {
        const first = search({ left, right: [a, b, ...delta] });
        return first && { goal: current, rule: "orR", first };
      }
      const first = search({ left, right: [a, ...delta] });
      if (!first) return null;
      const second = search({ left, right: [b, ...delta] });
      return second && { goal: current, rule: "andR", first, second };
    }
    for (const side of ["left", "right"] as const) {
      const context = current[side].slice();
      // Move the nearest compound formula towards the active edge.
      const compound = (f: (typeof context)[number]) =>
        f.kind !== "atom" && f.kind !== "bottom";
      const index =
        side === "left"
          ? context.findLastIndex(compound)
          : context.findIndex(compound);
      if (index < 0) continue;
      const at = side === "left" ? index : index - 1;
      [context[at], context[at + 1]] = [context[at + 1]!, context[at]!];
      const first = search({ ...current, [side]: context });
      return (
        first && {
          goal: current,
          rule: side === "left" ? "exchangeL" : "exchangeR",
          index: at,
          first,
        }
      );
    }
    return null;
  }

  function add(step: Step<"LK">): number {
    if (steps.length >= budget.maxNodes) throw limit;
    return steps.push(step) - 1;
  }

  function weaken(
    id: number,
    target: Judgment,
    side: Side,
    keep: number,
  ): number {
    for (const [index, formula] of target[side].entries()) {
      if (index === keep) continue;
      const previous = steps[id]!.conclusion;
      const context = previous[side].slice();
      context.splice(index, 0, formula);
      id = add({
        rule: side === "left" ? "weakeningL" : "weakeningR",
        conclusion: { ...previous, [side]: context },
        principal: { side, index },
        premises: [id],
      });
    }
    return id;
  }

  function contract(id: number, side: Side, count: number): number {
    const context = steps[id]!.conclusion[side].slice();
    for (let index = 0; index < count; index++) {
      for (let position = count + index; position > 2 * index + 1; position--) {
        const at = position - 1;
        [context[at], context[position]] = [context[position]!, context[at]!];
        id = add({
          rule: side === "left" ? "exchangeL" : "exchangeR",
          conclusion: { ...steps[id]!.conclusion, [side]: context.slice() },
          principal: { side, index: at },
          premises: [id],
        });
      }
    }
    for (let index = count - 1; index >= 0; index--) {
      context.splice(2 * index, 1);
      id = add({
        rule: side === "left" ? "contractionL" : "contractionR",
        conclusion: { ...steps[id]!.conclusion, [side]: context.slice() },
        principal: { side, index: 2 * index },
        premises: [id],
      });
    }
    return id;
  }

  function convert(branch: Branch): number {
    const known = converted.get(branch);
    if (known !== undefined) return known;
    const id = expand(branch);
    converted.set(branch, id);
    return id;
  }

  function expand(branch: Branch): number {
    const { goal: conclusion, rule } = branch;
    const { left, right } = conclusion;
    if (!("first" in branch)) {
      const index = left.findIndex((f) =>
        rule === "bottomL"
          ? f.kind === "bottom"
          : f.kind === "atom" &&
            right.some((g) => g.kind === "atom" && g.name === f.name),
      );
      const formula = left[index]!;
      const other = right.findIndex(
        (g) =>
          g.kind === "atom" &&
          formula.kind === "atom" &&
          g.name === formula.name,
      );
      const initial = add({
        rule: branch.rule,
        principal: null,
        premises: [],
        conclusion: { left: [formula], right: rule === "id" ? [formula] : [] },
      });
      return weaken(
        weaken(initial, conclusion, "left", index),
        conclusion,
        "right",
        other,
      );
    }
    const first = convert(branch.first);
    if ("index" in branch)
      return add({
        rule: branch.rule,
        conclusion,
        principal: {
          side: rule === "exchangeL" ? "left" : "right",
          index: branch.index,
        },
        premises: [first],
      });
    const principal = rule.endsWith("L")
      ? { side: "left" as const, index: left.length - 1 }
      : { side: "right" as const, index: 0 };
    if (!("second" in branch))
      return add({
        rule: branch.rule,
        conclusion,
        principal,
        premises: [first],
      });
    const second = convert(branch.second);
    if (branch.rule !== "impL")
      return add({
        rule: branch.rule,
        conclusion,
        principal,
        premises: [first, second],
      });
    const gamma = left.slice(0, -1);
    const id = add({
      rule: branch.rule,
      conclusion: { left: [...gamma, ...left], right: [...right, ...right] },
      principal: { side: "left", index: gamma.length * 2 },
      premises: [first, second],
    });
    return contract(contract(id, "left", gamma.length), "right", right.length);
  }

  try {
    const branch = search(goal);
    if (!branch) return { kind: "unprovable" };
    stage = "convert";
    const root = convert(branch);
    return { kind: "candidate", proof: { system: "LK", steps, root } };
  } catch (error) {
    if (error === limit) return { kind: "limit", stage };
    throw error;
  }
}
