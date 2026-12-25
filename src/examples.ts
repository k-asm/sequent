import type { System } from "./domain/proof.ts";
import type { Locale } from "./locale.ts";

type Example = {
  system: System;
  source: string;
  title: Record<Locale, string>;
};

export const examples: readonly Example[] = [
  {
    system: "LK",
    source: "⇒ p ∨ ¬p",
    title: { en: "Excluded middle", ja: "排中律" },
  },
  {
    system: "LK",
    source: "⇒ ((p → q) → p) → p",
    title: { en: "Peirce’s law", ja: "パースの法則" },
  },
  {
    system: "LJ",
    source: "⇒ ¬¬(p ∨ ¬p)",
    title: { en: "Double negation of excluded middle", ja: "排中律の二重否定" },
  },
  {
    system: "LJ",
    source: "q, (p → q) → r ⇒ r",
    title: {
      en: "An implication with an implicational antecedent",
      ja: "含意を前件に持つ含意",
    },
  },
  {
    system: "LK",
    source: "p → q, q → r, r → s ⇒ ¬p, s",
    title: { en: "Multiple conclusions", ja: "右辺に複数の式を置く例" },
  },
  {
    system: "LJ",
    source:
      "(p ∨ q) ∧ (r ∨ s), p ∧ r → a, p ∧ s → b, q ∧ r → c, q ∧ s → d ⇒ (a ∨ b) ∨ (c ∨ d)",
    title: { en: "Four cases", ja: "四通りの場合分け" },
  },
];
