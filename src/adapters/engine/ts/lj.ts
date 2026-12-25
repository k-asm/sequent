import type { Budget, EngineResult } from "../../../application/prove.ts";
import type { Formula, Step, Sequent } from "../../../domain/proof.ts";
import { equal } from "../../../domain/check.ts";
import { searchIntuitionistic, type Derivation } from "./intuitionistic.ts";

type Context = readonly Formula[];
type Judgment = Sequent<"LJ">;
type ProofId = number;
type Continuation = (context: Context, result: Hypothesis) => ProofId;
type Hypothesis = {
  formula: Formula;
  prove: (context: Context) => ProofId;
  apply?: (
    context: Context,
    argument: () => ProofId,
    next: Continuation,
  ) => ProofId;
};

export function proveIntuitionistic(
  goal: Judgment,
  budget: Budget,
): EngineResult {
  const derivation = searchIntuitionistic(goal, budget.maxStates);
  if (derivation === "limit") return { kind: "limit", stage: "search" };
  if (!derivation) return { kind: "unprovable" };
  const steps: Step<"LJ">[] = [];
  const limit = Symbol();
  function add(step: Step<"LJ">): ProofId {
    if (steps.length >= budget.maxNodes) throw limit;
    return steps.push(step) - 1;
  }
  function conclusion(id: ProofId): Judgment {
    return steps[id]!.conclusion;
  }
  function structural(
    id: ProofId,
    rule: "weakeningL" | "contractionL" | "exchangeL",
    index: number,
    left: Context,
  ): ProofId {
    return add({
      rule,
      principal: { side: "left", index },
      premises: [id],
      conclusion: { left, right: conclusion(id).right },
    });
  }
  // Match each occurrence once. Extra copies can be contracted only onto a retained occurrence.
  function align(id: ProofId, target: Context): ProofId {
    const context = conclusion(id).left.slice();
    function swap(index: number) {
      [context[index], context[index + 1]] = [
        context[index + 1]!,
        context[index]!,
      ];
      id = structural(id, "exchangeL", index, context.slice());
    }
    for (const [index, formula] of target.entries()) {
      const found = context.findIndex(
        (f, i) => i >= index && equal(f, formula),
      );
      if (found < 0) {
        context.splice(index, 0, formula);
        id = structural(id, "weakeningL", index, context.slice());
      } else {
        for (let at = found; at > index; at--) swap(at - 1);
      }
    }
    while (context.length > target.length) {
      const last = context.pop()!;
      const index = target.findIndex((f) => equal(f, last));
      if (index < 0) throw new Error("Unbound assumption");
      context.push(last);
      for (let at = context.length - 1; at > index + 1; at--) swap(at - 1);
      context.splice(index, 1);
      id = structural(id, "contractionL", index, context.slice());
    }
    return id;
  }
  function identity(context: Context, formula: Formula): ProofId {
    return align(
      add({
        rule: "id",
        principal: null,
        premises: [],
        conclusion: { left: [formula], right: [formula] },
      }),
      context,
    );
  }
  function right(
    rule: "impR" | "orR0" | "orR1",
    context: Context,
    formula: Formula,
    first: ProofId,
  ): ProofId {
    return add({
      rule,
      principal: { side: "right", index: 0 },
      premises: [first],
      conclusion: { left: context, right: [formula] },
    });
  }
  function conjunction(
    context: Context,
    formula: Formula,
    first: ProofId,
    second: ProofId,
  ): ProofId {
    return add({
      rule: "andR",
      principal: { side: "right", index: 0 },
      premises: [first, second],
      conclusion: { left: context, right: [formula] },
    });
  }
  function assumption(formula: Formula): Hypothesis {
    return { formula, prove: (context) => identity(context, formula) };
  }
  function apply(
    hypothesis: Hypothesis,
    context: Context,
    argument: () => ProofId,
    next: Continuation,
  ): ProofId {
    if (hypothesis.apply) return hypothesis.apply(context, argument, next);
    const formula = hypothesis.formula;
    if (formula.kind !== "imp") throw new Error("Expected an implication");
    const second = next([...context, formula.right], assumption(formula.right));
    const left = [...context, ...context, formula];
    const id = add({
      rule: "impL",
      principal: { side: "left", index: left.length - 1 },
      premises: [argument(), second],
      conclusion: { left, right: conclusion(second).right },
    });
    return align(id, context);
  }
  // Delay substitution until a transformed implication is used. Eta-expand it
  // only when the search closes with an identity on that implication.
  function derived(
    formula: Formula,
    invoke: NonNullable<Hypothesis["apply"]>,
  ): Hypothesis {
    if (formula.kind !== "imp") throw new Error("Expected an implication");
    return {
      formula,
      apply: invoke,
      prove(context) {
        const extended = [...context, formula.left];
        const body = invoke(
          extended,
          () => identity(extended, formula.left),
          (available, value) => value.prove(available),
        );
        return right("impR", context, formula, body);
      },
    };
  }
  function translate(
    tree: Derivation,
    context: Context,
    env: Hypothesis[],
  ): ProofId {
    const {
      rule,
      index,
      premises,
      goal: {
        right: [target],
      },
    } = tree;
    const first = premises[0]!;
    const second = premises[1]!;
    const subject = env[index]!;
    const rest = env.filter((_, i) => i !== index);
    const descend = (available: Context, ...extra: Hypothesis[]) =>
      translate(first, available, [...rest, ...extra]);
    if (rule === "id") return subject.prove(context);
    if (rule === "bottomL")
      return align(
        add({
          rule,
          principal: null,
          premises: [],
          conclusion: { left: [subject.formula], right: [target] },
        }),
        context,
      );
    if (rule === "impR" && target.kind === "imp") {
      const body = translate(
        first,
        [...context, target.left],
        [...env, assumption(target.left)],
      );
      return right(rule, context, target, body);
    }
    if (rule === "andR")
      return conjunction(
        context,
        target,
        translate(first, context, env),
        translate(second, context, env),
      );
    if (rule === "orR0" || rule === "orR1")
      return right(rule, context, target, translate(first, context, env));
    if (rule === "bottomImp") return descend(context);
    const formula = subject.formula;
    if (formula.kind === "atom" || formula.kind === "bottom")
      throw new Error("Expected a compound formula");
    const { left: a, right: b } = formula;
    if (rule === "andL" || rule === "orL") {
      const available = context;
      const left = [...available, formula];
      const principal = { side: "left" as const, index: available.length };
      const conclusion = { left, right: [target] as const };
      const id =
        rule === "andL"
          ? add({
              rule,
              principal,
              conclusion,
              premises: [
                descend([...available, a, b], assumption(a), assumption(b)),
              ],
            })
          : add({
              rule,
              principal,
              conclusion,
              premises: [
                descend([...available, a], assumption(a)),
                translate(second, [...available, b], [...rest, assumption(b)]),
              ],
            });
      return align(id, available);
    }
    const finish = (available: Context, value: Hypothesis) =>
      descend(available, value);
    if (rule === "atomImp") {
      const atom = rest.find((h) => equal(h.formula, a))!;
      const argument = () => atom.prove(context);
      return apply(subject, context, argument, finish);
    }
    if (rule === "andImp" && a.kind === "and") {
      const curried = first.goal.left.at(-1)!;
      return descend(
        context,
        derived(curried, (available, argument, next) => {
          const inner = derived(
            { kind: "imp", left: a.right, right: b },
            (ctx, other, done) => {
              const pair = conjunction(ctx, a, align(argument(), ctx), other());
              return apply(subject, ctx, () => pair, done);
            },
          );
          return next(available, inner);
        }),
      );
    }
    if (rule === "orImp" && a.kind === "or") {
      const inject = (side: "orR0" | "orR1", operand: Formula) =>
        derived({ kind: "imp", left: operand, right: b }, (ctx, arg, next) =>
          apply(subject, ctx, () => right(side, ctx, a, arg()), next),
        );
      return descend(context, inject("orR0", a.left), inject("orR1", a.right));
    }
    if (rule === "impImp" && a.kind === "imp") {
      const auxiliary = derived(
        { kind: "imp", left: a.right, right: b },
        (ctx, arg, next) => {
          const lifted = right("impR", ctx, a, align(arg(), [...ctx, a.left]));
          return apply(subject, ctx, () => lifted, next);
        },
      );
      const argument = () => descend(context, auxiliary);
      return apply(subject, context, argument, (available, value) =>
        translate(second, available, [...rest, value]),
      );
    }
    throw new Error("Unexpected G4ip rule");
  }
  try {
    const root = translate(derivation, goal.left, goal.left.map(assumption));
    return { kind: "candidate", proof: { system: "LJ", root, steps } };
  } catch (error) {
    if (error === limit) return { kind: "limit", stage: "convert" };
    throw error;
  }
}
