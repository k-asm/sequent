---
type: decision
title: 静的配信と端末内実行
description: 無料プランでの配信、探索の中断と資源上限。
---

[English](../execution.md) · 日本語

# 静的配信と端末内実行

Cloudflare Workers Static Assets で HTML、JavaScript、CSS を配信する。探索回数が無料プランの Worker 実行枠を消費しないよう、終式の解析から出力までをブラウザ内で完結させる。証明生成 API と R2 は使用しない。[Cloudflare の静的配信の料金](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)

論理コアは TypeScript 7 で実装し、ブラウザの Web Worker で探索・変換・検査を実行する。利用者は計算中も画面から処理を中断できる。WASM の採用は任意とし、デスクトップとスマートフォンで各段階の負荷を測って判断する。

探索状態数、変換後の証明ノード数、描画時に木へ展開するノード数には別々の上限を設ける。現行の暫定値は探索状態 10,000 件、変換時の証明ノード 10,000 件、描画時の展開ノード 2,000 件とする。端末での測定を踏まえて見直す。「導出不能」は探索が完了して証明が存在しないと判定できた場合に限る。上限到達や利用者による中断は個別に表示する。描画の上限を超えても、検査済みの証明は JSON で保存できる。

`pnpm check` で型チェック、Lint、整形確認、テストを行う。`pnpm build` は圧縮した HTML・CSS・JavaScript を `dist/` に出力する。公開時は `SITE_URL` に HTTPS オリジンを指定し、[言語別ページ](interface.md)の canonical と hreflang を生成する。
