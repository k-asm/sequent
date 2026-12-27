# Proof tree implementation design

English · [日本語](ja/implementation.md)

This design follows the [initial decisions](../knowledge/index.md). The first prototype covers entering an end sequent, exporting a checked proof as JSON, and reopening it to reproduce the same diagram.

## Dependencies and responsibilities

Following Clean Architecture, outer layers depend on types and contracts defined by inner layers. Search and translation form one replaceable engine. Search derivations and intermediate representations stay inside that engine.

| Layer | Path | Responsibility |
| --- | --- | --- |
| Domain | `src/domain/` | Formulas, sequents, LK and LJ rules, and proof checking |
| Use cases | `src/application/` | Proof generation, loading, output, and engine and renderer interfaces |
| Adapter | `src/adapters/engine/ts/` | G3cp and G4ip search and translation to LK and LJ |
| Adapter | `src/adapters/engine/wasm/` | Future Rust/WASM calls and data conversion |
| Adapters | `src/adapters/` | Parsing, JSON validation and conversion, TeX, SVG, and IndexedDB |
| Worker setup | `src/worker.ts` | Engine selection, dependency wiring, and messaging |
| UI | `src/main.ts` | Input, progress, cancellation, preview, and file operations |

The domain has no browser API dependencies. Use cases depend only on the domain and their own interfaces. The UI and Worker share message types. Worker setup selects the concrete engine.

## Domain types

Precedence runs from parentheses, propositional variables, and ⊥ through ¬, ∧, ∨, and → in descending order. Implication associates to the right. Conjunction and disjunction associate to the left. The parser accepts ASCII `!`, `&`, `|`, `->`, and `|-`. It expands ¬ into → and ⊥ and reports the input span for errors.

```ts
type Formula =
  | { kind: "atom"; name: string }
  | { kind: "bottom" }
  | { kind: "and" | "or" | "imp"; left: Formula; right: Formula }

type System = "LK" | "LJ"
type Sequent<S extends System> = {
  readonly left: readonly Formula[]
  readonly right: S extends "LJ" ? readonly [Formula] : readonly Formula[]
}
type Goal = {
  [S in System]: { system: S; sequent: Sequent<S> }
}[System]

type Rule<S extends System> =
  | "id" | "bottomL" | "andL" | "andR" | "orL" | "impL" | "cut" | "impR"
  | "exchangeL" | "weakeningL" | "contractionL"
  | (S extends "LK"
      ? "orR" | "exchangeR" | "weakeningR" | "contractionR"
      : "orR0" | "orR1")

type Step<S extends System> = {
  readonly conclusion: Sequent<S>
  readonly principal: { side: "left" | "right"; index: number } | null
} & (
  | { rule: "id" | "bottomL"; premises: readonly [] }
  | { rule: "andR" | "orL" | "impL" | "cut"; premises: readonly [number, number] }
  | { rule: Exclude<Rule<S>, "id" | "bottomL" | "andR" | "orL" | "impL" | "cut">
      premises: readonly [number] }
)

type Proof = {
  [S in System]: {
    readonly system: S
    readonly steps: readonly Step<S>[]
    readonly root: number
  }
}[System]

declare const checked: unique symbol
type CheckedProof = Proof & { readonly [checked]: true }
type RecordV1 = Proof & {
  format: 1
  rules: 1 | 2
  source: string
  goal: Goal["sequent"]
}
```

The implementation also marks formula fields as readonly. Each calculus determines the allowed sequents and rules. Tuples encode premise counts. Only the domain checker marks a proof as checked. The record omits this marker, so loading requires another check. The checker verifies index bounds, formula equality, and other value-dependent conditions at runtime.

## Replacing the engine

```ts
type Budget = { maxStates: number; maxNodes: number }
type EngineResult =
  | { kind: "candidate"; proof: Proof }
  | { kind: "unprovable" }
  | { kind: "limit"; stage: "search" | "convert" }
  | { kind: "error"; message: string }

interface ProofEngine {
  prove(goal: Goal, budget: Budget): Promise<EngineResult>
}

interface Renderer {
  render(proof: CheckedProof, maxExpandedNodes: number):
    | { kind: "output"; text: string }
    | { kind: "limit" }
}
```

The generation use case receives a `ProofEngine` and checks the candidate against the input sequent. Loading uses the same checker. The output use case receives a renderer for each format. Engine failures and failed checks return errors. Since an unprovability result depends on search completeness, both engines share test cases for these results.

For a WASM implementation, move search and translation into Rust and select the WASM adapter in Worker setup. Each `prove` call crosses the boundary once. The proposed UTF-8 JSON protocol sends `protocol: 1`, the goal, and the budget, and returns the same protocol version and an `EngineResult`. Version the protocol independently of the record format. The adapter validates the response as `unknown` and converts version mismatches and WASM exceptions into errors. Avoid calls for individual inferences and measure transfer time and memory usage.

Node IDs are array indices. Premises must reference smaller IDs, and the root comes last. The principal position indexes the conclusion. For exchange it points to the first of the two adjacent formulas. Search derivations have their own rule names, used only during translation.

## Output rules

Contexts are sequences. Logical rules place the principal formula last on the left or first on the right. Adjacent exchanges express any necessary reordering. Identity is A ⇒ A. The bottom-left axiom is ⊥ ⇒ with an empty succedent in LK and ⊥ ⇒ E in LJ. Weakening adds one formula on one side. Contraction merges two adjacent identical formulas. LJ requires exactly one succedent formula at every step.

| Rule | Premises | Conclusion |
| --- | --- | --- |
| ∧L | Γ,A,B ⇒ Δ | Γ,A∧B ⇒ Δ |
| ∧R | Γ ⇒ A,Δ and Γ ⇒ B,Δ | Γ ⇒ A∧B,Δ |
| ∨L | Γ,A ⇒ Δ and Γ,B ⇒ Δ | Γ,A∨B ⇒ Δ |
| ∨R (LK) | Γ ⇒ A,B,Δ | Γ ⇒ A∨B,Δ |
| ∨Rᵢ (LJ) | Γ ⇒ Aᵢ | Γ ⇒ A₀∨A₁ |
| →R | Γ,A ⇒ B,Δ | Γ ⇒ A→B,Δ |
| →L | Γ ⇒ A,Δ and Σ,B ⇒ Π | Γ,Σ,A→B ⇒ Δ,Π |

In LJ, Δ contains one formula for ∧L and ∨L and is empty for ∧R and →R. For →L, Δ is empty and Π contains one formula. When the premises of →L share a context, use explicit exchange and contraction in the conclusion. Use weakening to restore the contexts attached to search axioms.

## Search and translation

Search proceeds depth first and accepts a rule once all its premises have proofs. G3cp checks axioms before decomposing compound formulas. G4ip prioritizes invertible rules, then tries both right disjunction choices and the applicable left implication rules in order. Move to the next candidate only after a failure. Report unprovability once all candidates fail.

Each calculus has its own search. Memoization keys preserve formula order and multiplicity on both sides. Search separately for sequents with different orders. Reaching a limit ends the entire search and discards the cache.

G4ip uses the [corrected left implication rules](https://research-repository.st-andrews.ac.uk/bitstream/10023/16793/1/Dyckhoff_2018_contraction_free_JSL_1680.pdf#page=1). For antecedent ⊥, weaken the proof obtained from the remaining context. For an atom, use identity and →L, then contract duplicate assumptions.

For compound antecedents, associate search assumptions with functions that generate LJ proofs. When an assumption is used, generate a proof of the antecedent and supply it to →L for the original implication. If identity requires the translated assumption itself, construct its proof with →R.

- For a conjunction, combine the two arguments to A→(B→C) using ∧R and pass the result to →L for (A∧B)→C.
- For a disjunction, apply the corresponding ∨Rᵢ to the argument supplied to A→C or B→C and pass the result to →L for (A∨B)→C.
- For an implication, let H = (A→B)→C. When the first premise Γ,B→C ⇒ A→B uses B→C, weaken the proof of B with A and apply →R to derive A→B. Pass this to →L for H. Combine Γ,H ⇒ A→B from the first premise with Γ,C ⇒ E from the second using →L, then contract duplicate occurrences of Γ and H.

Substitution generates the required inferences directly and adjusts contexts with exchange, weakening, and contraction. Count each node toward the translation limit as it is created.

Search and translation are cut-free, so no cut elimination pass is needed. Cut introduction is an optional postprocessing step. Rule set 1 is cut-free and rule set 2 permits a restricted form of cut.

## Structural rule optimization

The generation use case checks the translated proof and simplifies weakening, exchange, and contraction in `src/domain/optimize.ts`. It reconstructs contexts from the formulas used by each logical rule and restores the input order and multiplicity at the end. Count every occurrence of a shared subproof in the unfolded tree. Accept only shorter candidates that pass the checker. The work budget covers generated nodes and context comparisons and copies. On reaching the limit, return the original checked proof. [Measurements](../knowledge/structural-optimization.md)

## Checking and browser execution

The JSON loader rejects unknown versions, invalid formulas, out-of-range indices, forward references, and nodes unreachable from the root. The checker verifies premise counts, principal formulas, and contexts for each rule. It checks that the root, the stored goal, and the reparsed source agree. Only checked values proceed to rendering and storage.

The UI starts a Web Worker for each job and sends the end sequent and calculus or a JSON record. Cancellation terminates the Worker and discards stale responses. The UI reports the start of search or loading, then the start of rendering after receiving a checked record. Limit results identify the stage. Returning the checked record before rendering lets users save JSON even if rendering is interrupted.

Before rendering, compute each node's expanded size as one plus the sum of its premises' sizes. Stop if the size exceeds the limit. SVG rendering measures widths from the leaves up, places premises side by side, and positions conclusions and inference lines. TeX emits premises followed by bussproofs inference commands. The copy button includes the entire `prooftree` environment from its opening to its closing command.

## Prototype acceptance criteria

1. Test the checker with handwritten proofs. Reject records with altered principal formulas, premise order, multiplicity, or root.
2. Translate all four G4ip left implication rules. In particular, preserve input order in LJ proofs of both `q, (p → q) → r ⇒ r` and `(p → q) → r, q ⇒ r`.
3. Prove excluded middle in LK and report it as unprovable in LJ. A sufficiently small search budget must return a limit result.
4. Reopening JSON reproduces the same proof tree. Shared proofs exceeding the rendering limit must also round-trip through JSON.
5. Run the same contract tests against each engine. Compare proof validity, unprovability, and limit results. Accept valid derivations with different shapes or generation orders. When adding WASM, verify that both implementations can read each other's records.
6. Measure search states, translated nodes, expanded nodes, and time per stage on each device type to set the initial limits.
