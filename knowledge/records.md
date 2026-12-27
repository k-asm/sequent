---
type: decision
title: Proof storage and output
description: JSON records, session recovery, and TeX and SVG output.
---

# Proof storage and output

English · [日本語](ja/records.md)

Downloadable JSON records support long-term storage and transfer between devices. Each record contains the original input, the syntax tree of the end sequent, the calculus (LK or LJ), the rule set version, and the root node ID. Each node records its conclusion, rule, principal formula position, and premise IDs. Shared subproofs use the same ID. On opening a file, the [proof checker](proof-system.md) verifies the record again and the app restores the diagram without repeating the search.

IndexedDB automatically saves the last session in the same browser. Clearing site data can erase it, so the app offers a JSON download for users to keep.

The browser generates a bussproofs `prooftree` environment and a standalone SVG from the same checked proof. The preview uses the exported SVG. The button in the upper right copies the TeX proof tree. A toast reports the result while the proof status stays visible.

JSON and SVG filenames combine the calculus name with the first 16 hexadecimal digits of the SHA-256 hash of the calculus and parsed end sequent. For example, `LK-96586acc9c0f081d.svg` identifies the same syntax tree regardless of whitespace or notation. The derivation is excluded from the hash.

The operator applies [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) to its rights in the generated output. User input and third-party rights are excluded. The notice appears in the footer and is omitted from exported files.

The JSON format version is 1. Rule set 1 rejects cut. Proofs containing cut use rule set 2. Cut derives Γ, Π ⇒ Λ from Γ ⇒ A and A, Π ⇒ Λ. Its principal position is `null`. In LJ, Λ contains exactly one formula.
