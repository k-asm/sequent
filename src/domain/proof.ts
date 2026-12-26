export type Formula =
  | { readonly kind: "atom"; readonly name: string }
  | { readonly kind: "bottom" }
  | {
      readonly kind: "and" | "or" | "imp";
      readonly left: Formula;
      readonly right: Formula;
    };

export type System = "LK" | "LJ";
export type Sequent<S extends System> = {
  readonly left: readonly Formula[];
  readonly right: S extends "LJ" ? readonly [Formula] : readonly Formula[];
};
export type Goal = {
  [S in System]: { readonly system: S; readonly sequent: Sequent<S> };
}[System];

export type Rule<S extends System> =
  | "id"
  | "bottomL"
  | "andL"
  | "andR"
  | "orL"
  | "cut"
  | "impL"
  | "impR"
  | "exchangeL"
  | "weakeningL"
  | "contractionL"
  | (S extends "LK"
      ? "orR" | "exchangeR" | "weakeningR" | "contractionR"
      : "orR0" | "orR1");

export type Step<S extends System> = {
  readonly conclusion: Sequent<S>;
  readonly principal: {
    readonly side: "left" | "right";
    readonly index: number;
  } | null;
} & (
  | { readonly rule: "id" | "bottomL"; readonly premises: readonly [] }
  | {
      readonly rule: "andR" | "orL" | "impL" | "cut";
      readonly premises: readonly [number, number];
    }
  | {
      readonly rule: Exclude<
        Rule<S>,
        "id" | "bottomL" | "andR" | "orL" | "impL" | "cut"
      >;
      readonly premises: readonly [number];
    }
);

export type Proof = {
  [S in System]: {
    readonly system: S;
    readonly steps: readonly Step<S>[];
    readonly root: number;
  };
}[System];
