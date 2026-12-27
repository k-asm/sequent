---
name: verify-proof
description: Verify mathematical correctness when reviewing or changing proof search, translation, checking, or optimization in LK and LJ.
---

# Verify proofs

Consult the [output rules](../../../docs/implementation.md) and the [proof checker](../../../src/domain/check.ts).

1. Trace the affected search rules through G3cp to LK or G4ip to LJ. Distinguish exhausted search from cancellation and resource limits.
2. Check each inference against its premises, principal formula, and contexts. Require exactly one succedent formula at every LJ step.
3. Compare the root with the input, including formula order and multiplicity on both sides.
4. For optimization changes, check the result independently and count shared subproofs once per occurrence in the unfolded tree. Accept only a strict reduction. Verify that cut remains opt-in.

Run `pnpm test test/check.test.ts test/classical.test.ts test/intuitionistic.test.ts test/optimize.test.ts test/semantics.test.ts` and any affected integration tests.

Extend the semantic cases when needed. Report counterexamples with the sequent and model. State the finite model coverage separately from the rule checks.
