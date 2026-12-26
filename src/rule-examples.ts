import { checkProof, type CheckedProof } from "./domain/check.ts";
import type { Rule, Step, System, Formula, Proof } from "./domain/proof.ts";

const p = { kind: "atom", name: "p" } as const;
const q = { kind: "atom", name: "q" } as const;
const and = { kind: "and", left: p, right: q } as const;
const or = { kind: "or", left: p, right: q } as const;
const imp = { kind: "imp", left: p, right: q } as const;
const id = (atom: Formula) =>
  ({
    rule: "id",
    principal: null,
    premises: [],
    conclusion: { left: [atom], right: [atom] },
  }) as const;
const left = (index: number) => ({ side: "left" as const, index });
const right = { side: "right" as const, index: 0 };
const wp: Step<"LJ"> = {
  rule: "weakeningL",
  principal: left(1),
  premises: [0],
  conclusion: { left: [p, q], right: [p] },
};
const wq: Step<"LJ"> = {
  rule: "weakeningL",
  principal: left(0),
  premises: [0],
  conclusion: { left: [p, q], right: [q] },
};
const wr: Step<"LK"> = {
  rule: "weakeningR",
  principal: { side: "right", index: 1 },
  premises: [0],
  conclusion: { left: [p], right: [p, q] },
};
const first: Step<"LJ"> = {
  rule: "orR0",
  principal: right,
  premises: [0],
  conclusion: { left: [p], right: [or] },
};
const second: Step<"LJ"> = {
  rule: "orR1",
  principal: right,
  premises: [1],
  conclusion: { left: [q], right: [or] },
};

function lj(steps: Step<"LJ">[]): Proof {
  return { system: "LJ", steps, root: steps.length - 1 };
}
function lk(steps: Step<"LK">[]): Proof {
  return { system: "LK", steps, root: steps.length - 1 };
}
const examples: Record<Exclude<Rule<System>, "cut">, Proof> = {
  id: lj([id(p)]),
  bottomL: lj([
    {
      rule: "bottomL",
      principal: null,
      premises: [],
      conclusion: { left: [{ kind: "bottom" }], right: [p] },
    },
  ]),
  andL: lj([
    id(p),
    wp,
    {
      rule: "andL",
      principal: left(0),
      premises: [1],
      conclusion: { left: [and], right: [p] },
    },
  ]),
  andR: lj([
    id(p),
    wp,
    id(q),
    { ...wq, premises: [2] },
    {
      rule: "andR",
      principal: right,
      premises: [1, 3],
      conclusion: { left: [p, q], right: [and] },
    },
  ]),
  orL: lj([
    id(p),
    id(q),
    first,
    second,
    {
      rule: "orL",
      principal: left(0),
      premises: [2, 3],
      conclusion: { left: [or], right: [or] },
    },
  ]),
  orR: lk([
    id(p),
    wr,
    {
      rule: "orR",
      principal: right,
      premises: [1],
      conclusion: { left: [p], right: [or] },
    },
  ]),
  orR0: lj([id(p), first]),
  orR1: lj([id(q), { ...second, premises: [0] }]),
  impL: lj([
    id(p),
    id(q),
    {
      rule: "impL",
      principal: left(1),
      premises: [0, 1],
      conclusion: { left: [p, imp], right: [q] },
    },
  ]),
  impR: lj([
    id(p),
    {
      rule: "impR",
      principal: right,
      premises: [0],
      conclusion: { left: [], right: [{ kind: "imp", left: p, right: p }] },
    },
  ]),
  exchangeL: lj([
    id(p),
    wp,
    {
      rule: "exchangeL",
      principal: left(0),
      premises: [1],
      conclusion: { left: [q, p], right: [p] },
    },
  ]),
  exchangeR: lk([
    id(p),
    wr,
    {
      rule: "exchangeR",
      principal: right,
      premises: [1],
      conclusion: { left: [p], right: [q, p] },
    },
  ]),
  weakeningL: lj([id(p), wp]),
  weakeningR: lk([id(p), wr]),
  contractionL: lj([
    id(p),
    { ...wp, conclusion: { left: [p, p], right: [p] } },
    {
      rule: "contractionL",
      principal: left(0),
      premises: [1],
      conclusion: { left: [p], right: [p] },
    },
  ]),
  contractionR: lk([
    id(p),
    { ...wr, conclusion: { left: [p], right: [p, p] } },
    {
      rule: "contractionR",
      principal: right,
      premises: [1],
      conclusion: { left: [p], right: [p] },
    },
  ]),
};

export function ruleExample(rule: Exclude<Rule<System>, "cut">): CheckedProof {
  const candidate = examples[rule];
  const step = candidate.steps[candidate.root]!;
  const proof =
    candidate.system === "LK"
      ? checkProof(
          {
            system: "LK",
            sequent: candidate.steps[candidate.root]!.conclusion,
          },
          candidate,
        )
      : checkProof(
          {
            system: "LJ",
            sequent: candidate.steps[candidate.root]!.conclusion,
          },
          candidate,
        );
  if (!proof || step.rule !== rule)
    throw new Error("Invalid example for " + rule);
  return proof;
}
