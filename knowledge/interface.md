---
type: decision
title: Learning interface and localization
description: English and Japanese pages, example sequents, and inference rules.
---

# Learning interface and localization

English · [日本語](ja/interface.md)

Serve English by default at `/sequent/` and Japanese at `/sequent/ja/` on GitHub Pages. Each page includes a localized title, description, and body. Language links update the URL and preserve the input and displayed proof when switching languages in the app. Production builds generate a self-referencing canonical link for each page, reciprocal hreflang links, and an x-default link to English.

Selecting an example fills in the calculus and end sequent. Users can edit the input before starting the search with the button, ⌘+Enter, or Ctrl+Enter.

The inference guide illustrates [translation from the search calculi to LK and LJ](proof-system.md) with examples. The Japanese text uses 「シークエント」. Each of the 16 rules other than cut has a checked proof tree. The explanation of cut elimination includes a schematic of cut drawn by the same SVG renderer.
