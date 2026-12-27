---
type: decision
title: Structural rule optimization
description: How the app simplifies LK and LJ proofs and decides whether to accept a candidate.
---

# Structural rule optimization

English · [日本語](ja/structural-optimization.md)

During [translation](proof-system.md), giving both premises of implication left a common context increases the number of weakenings, exchanges, and contractions. In LJ, translation adds available assumptions to both premises and removes duplicates in the conclusion.

## Implementation and acceptance criteria

After checking the translated LK or LJ proof, a separate optimization pass reconstructs contexts from the premises of each logical rule. It contracts surplus copies before adding the necessary weakenings and exchanges. It handles the two premises of implication left independently and aligns formulas across premises for rules that require a common context.

Accept a candidate only if it passes the checker, preserves the end sequent including order and multiplicity, and strictly reduces the node count after unfolding shared subproofs. For example, `p→q, p ⇒ q` retains one left exchange to restore the input order. Keep the original checked proof if the work limit is reached or the candidate fails to shorten the tree.

JSON, SVG, and TeX use the same generated proof. Opening a saved JSON record checks and restores the recorded proof. Optimization runs after successful translation, so reaching the node limit during translation still returns a limit result.

## Measurements

The prototype followed chains of structural rules in translated proofs and kept the formulas needed by each premise. It adjusted the premises of implication left separately and reconstructed shared contexts for conjunction left and disjunction left in LJ. It retained the original inference where reconstruction failed.

The table counts all nodes in the unfolded tree. It compares the translated proof, a temporary prototype, and the implemented optimization. The existing checker verified each candidate against the original end sequent.

| Calculus | End sequent | Translated | Prototype | Implemented |
| --- | --- | ---: | ---: | ---: |
| LJ | `p, p→q ⇒ q` | 13 | 3 | 3 |
| LK | `p, p→q ⇒ q` | 7 | 3 | 3 |
| LJ | `p→q, p ⇒ q` | 14 | 4 | 4 |
| LJ | `p→q, q→r, p ⇒ r` | 52 | 9 | 9 |
| LJ | `⇒ ¬¬(p∨¬p)` | 24 | 13 | 11 |
| LJ | `(p∨q)→(r∧s), (r→t)∧(s→u) ⇒ (p→t)∧(q→u)` | 393 | 59 | 37 |
| LK | Same as above | 111 | 122 | 65 |
| LJ | [Four cases](interface.md) | 529 | 493 | 67 |
| LK | [Four cases](interface.md) | 1,829 | 1,702 | 1,061 |

## Optional cut introduction

Apply this pass only when both premises of conjunction right have the identical sequent Γ ⇒ A, with exactly one formula on the right. Keep the first premise and derive A ⇒ A∧A from two instances of A ⇒ A. Cut on A to obtain Γ ⇒ A∧A. The pass uses an existing lemma.

The replacement shortens the tree when the second premise has more than three nodes after unfolding. The pass compares exact integer counts and retains shared subproofs with other references. If the stored node limit is exceeded or the new proof fails verification, keep the original proof.
