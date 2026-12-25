import type { Rule, System } from "./domain/proof.ts";

type Explanation = { en: string; ja: string };
export const rules: Record<Rule<System>, Explanation> = {
  id: {
    en: "A ⇒ A closes a branch. The same formula occurs on both sides.",
    ja: "A ⇒ A で枝を閉じます。左右に同じ式が現れます。",
  },
  bottomL: {
    en: "From ⊥ on the left, LK closes ⊥ ⇒ and LJ closes ⊥ ⇒ A.",
    ja: "左辺の矛盾から、LK では ⊥ ⇒、LJ では ⊥ ⇒ A の枝を閉じます。",
  },
  andL: {
    en: "Combine assumptions A and B into A ∧ B.",
    ja: "仮定 A と B を A ∧ B にまとめます。",
  },
  andR: {
    en: "Prove A and B separately with the same assumptions to conclude A ∧ B.",
    ja: "同じ仮定から A と B を別々に導き、A ∧ B を結論とします。",
  },
  orL: {
    en: "Prove the same conclusion once assuming A and once assuming B. Then A ∨ B suffices.",
    ja: "A を仮定した場合と B を仮定した場合に同じ結論を導き、仮定を A ∨ B にまとめます。",
  },
  orR: {
    en: "LK combines A and B on the right into A ∨ B.",
    ja: "LK では右辺の A と B を A ∨ B にまとめます。",
  },
  orR0: {
    en: "LJ concludes A ∨ B from a proof of A.",
    ja: "LJ では A の証明から A ∨ B を導きます。",
  },
  orR1: {
    en: "LJ concludes A ∨ B from a proof of B.",
    ja: "LJ では B の証明から A ∨ B を導きます。",
  },
  impL: {
    en: "Use A → B by proving A in one branch and assuming B in the other.",
    ja: "一方の枝で A を導き、もう一方の枝で B を仮定して、A → B を使います。",
  },
  impR: {
    en: "If assuming A yields B, discharge A and conclude A → B.",
    ja: "A を仮定して B を導いたら、その仮定を取り除いて A → B を結論とします。",
  },
  exchangeL: {
    en: "Swap adjacent assumptions.",
    ja: "左辺の隣り合う二式を入れ替えます。",
  },
  exchangeR: {
    en: "Swap adjacent formulas on the right.",
    ja: "右辺の隣り合う二式を入れ替えます。",
  },
  weakeningL: { en: "Add an assumption.", ja: "左辺に仮定を一つ加えます。" },
  weakeningR: {
    en: "Add a formula on the right.",
    ja: "右辺に式を一つ加えます。",
  },
  contractionL: {
    en: "Merge adjacent copies of an assumption.",
    ja: "左辺で隣り合う同じ仮定を一つにまとめます。",
  },
  contractionR: {
    en: "Merge adjacent copies of a formula on the right.",
    ja: "右辺で隣り合う同じ式を一つにまとめます。",
  },
};
export const ruleGroups = {
  common: [
    "id",
    "bottomL",
    "andL",
    "andR",
    "orL",
    "impL",
    "impR",
    "exchangeL",
    "weakeningL",
    "contractionL",
  ],
  LK: ["orR", "exchangeR", "weakeningR", "contractionR"],
  LJ: ["orR0", "orR1"],
} as const satisfies Record<string, readonly Rule<System>[]>;
