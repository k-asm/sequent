import type { Formula, Sequent } from "../../../domain/proof.ts";
import { equal } from "../../../domain/check.ts";

type Judgment = Sequent<"LJ">;
type Rule =
  | "id"
  | "bottomL"
  | "andL"
  | "andR"
  | "orL"
  | "orR0"
  | "orR1"
  | "impR"
  | "atomImp"
  | "bottomImp"
  | "andImp"
  | "orImp"
  | "impImp";
export type Derivation = {
  goal: Judgment;
  rule: Rule;
  index: number;
  premises: Derivation[];
};

function implication(left: Formula, right: Formula): Formula {
  return { kind: "imp", left, right };
}

export function searchIntuitionistic(
  goal: Judgment,
  maxStates: number,
): Derivation | null | "limit" {
  const cache = new Map<string, Derivation | null>();
  const limit = Symbol();
  function search(current: Judgment): Derivation | null {
    const key = JSON.stringify(current);
    const known = cache.get(key);
    if (known !== undefined) return known;
    if (cache.size >= maxStates) throw limit;
    cache.set(key, null);
    const result = derive(current);
    cache.set(key, result);
    return result;
  }

  function derive(current: Judgment): Derivation | null {
    const {
      left,
      right: [target],
    } = current;
    function apply(
      rule: Rule,
      index: number,
      ...goals: Judgment[]
    ): Derivation | null {
      const premises: Derivation[] = [];
      for (const subgoal of goals) {
        const result = search(subgoal);
        if (!result) return null;
        premises.push(result);
      }
      return { goal: current, rule, index, premises };
    }
    const identity = left.findIndex((f) => equal(f, target));
    if (identity >= 0) return apply("id", identity);
    const bottom = left.findIndex((f) => f.kind === "bottom");
    if (bottom >= 0) return apply("bottomL", bottom);
    if (target.kind === "imp")
      return apply("impR", 0, {
        left: [...left, target.left],
        right: [target.right],
      });
    if (target.kind === "and")
      return apply(
        "andR",
        0,
        { left, right: [target.left] },
        { left, right: [target.right] },
      );
    for (const [index, f] of left.entries()) {
      if (f.kind === "atom" || f.kind === "bottom") continue;
      const rest = left.filter((_, i) => i !== index);
      const subgoal = (...extra: Formula[]): Judgment => ({
        left: [...rest, ...extra],
        right: [target],
      });
      const { left: a, right: b } = f;
      if (f.kind === "and") return apply("andL", index, subgoal(a, b));
      if (f.kind === "or") return apply("orL", index, subgoal(a), subgoal(b));
      switch (a.kind) {
        case "bottom":
          return apply("bottomImp", index, subgoal());
        case "atom":
          if (rest.some((g) => equal(g, a)))
            return apply("atomImp", index, subgoal(b));
          break;
        case "and":
          return apply(
            "andImp",
            index,
            subgoal(implication(a.left, implication(a.right, b))),
          );
        case "or":
          return apply(
            "orImp",
            index,
            subgoal(implication(a.left, b), implication(a.right, b)),
          );
      }
    }
    if (target.kind === "or") {
      const result =
        apply("orR0", 0, { left, right: [target.left] }) ??
        apply("orR1", 0, { left, right: [target.right] });
      if (result) return result;
    }
    for (const [index, f] of left.entries()) {
      if (f.kind !== "imp" || f.left.kind !== "imp") continue;
      const rest = left.filter((_, i) => i !== index);
      const result = apply(
        "impImp",
        index,
        {
          left: [...rest, implication(f.left.right, f.right)],
          right: [f.left],
        },
        { left: [...rest, f.right], right: [target] },
      );
      if (result) return result;
    }
    return null;
  }
  try {
    return search(goal);
  } catch (error) {
    if (error === limit) return "limit";
    throw error;
  }
}
