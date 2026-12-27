---
okf_version: "0.3"
title: LK・LJ の証明図生成ツールの設計決定と検討記録
description: 命題論理の証明図を生成する Web サービスの実装・変更に関わる設計決定と検討結果。
---

[English](../index.md) · 日本語

# 設計決定

- [証明探索と検査](proof-system.md) - 入力言語、探索体系、LK・LJ への変換と検査。
- [静的配信と端末内実行](execution.md) - 無料プランでの配信、探索の中断と資源上限。
- [証明の保存と出力](records.md) - JSON による再現、作業の復元、TeX・SVG の生成。
- [学習用の画面と多言語対応](interface.md) - 日英の静的ページ、終式の例、推論規則の解説。
- [構造規則の最適化](structural-optimization.md) - LK・LJ の構造規則を整理する処理と採用条件。
