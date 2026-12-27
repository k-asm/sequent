---
type: decision
title: Proof search and checking
description: Input syntax, search calculi, translation to LK and LJ, and verification.
---

# Proof search and checking

English · [日本語](ja/proof-system.md)

The first release supports propositional variables, ⊥, ∧, ∨, and →. The notation ¬A abbreviates A → ⊥. For classical logic, either side can contain any number of formulas, including zero. Search in G3cp and translate to LK. For intuitionistic logic, require exactly one formula on the right. Search in G4ip and translate to LJ. Dyckhoff discusses the rules and termination of G4ip in [his paper](https://research-repository.st-andrews.ac.uk/handle/10023/16793).

The engine applies rules backwards from the end sequent and translates a successful derivation into an LK or LJ proof of that same sequent. Search records the order and multiplicity of formulas on both sides. Translation treats contexts as sequences and makes exchange, weakening, and contraction explicit.

- From G3cp to LK, concatenate the contexts shared by the two premises of implication left. Use exchange to bring duplicates together and contraction to merge them.
- From G4ip to LJ, expand the specialized rules for each shape of the antecedent of an implication into LJ inferences. For example, search reduces `p, p → q ⇒ q` to `p, q ⇒ q`. In LJ, implication left and structural rules recover the original sequent.

Search and translation construct a cut-free proof directly. LK allows an empty or multiple succedent, while LJ requires exactly one formula throughout. A checker independent of the search engine verifies each inference against the rules and checks the root against the input, including order and multiplicity. Proofs are cut-free by default. If requested, the app introduces cuts after structural optimization and checks the result again.

Only checked derivations proceed to [storage and output](records.md). The app [optimizes structural rules](structural-optimization.md) before producing output for a new proof.
