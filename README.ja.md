# LK・LJ の証明図生成ツール

[English](README.md) · 日本語

命題論理の終式から LK・LJ の証明図を生成する静的 Web アプリです。探索、変換、検査、保存、描画はブラウザ内で行います。

## 開発

[mise](https://mise.jdx.dev/getting-started.html) をインストールし、シェルで有効にしてください。リポジトリのルートで Node.js 24 系の最新安定版と、`mise.toml` に指定したバージョンの pnpm をインストールします。

```sh
mise install node@24
mise install pnpm
pnpm install --frozen-lockfile
pnpm check
pnpm build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

ブラウザで [localhost:8000](http://127.0.0.1:8000/) を開きます。配信対象は `dist/` です。

Node.js のセキュリティ修正が公開されたら、`mise install node@24` を再実行し、`node --version` で確認してください。mise はインストール済みの古い 24 系を使うことがあります。CI は毎回 24 系の最新版を取得し、両ツールのバージョンをログに記録します。

## プルリクエスト

`origin/main` から作業ブランチを作り、`main` 宛てにプルリクエストを開きます。**CI / Check and build** の成功を確認してからマージしてください。CI はプルリクエストと `main` へのプッシュで `pnpm check` と公開用ビルドを実行します。Dependabot はリポジトリの設定に従い、セキュリティ更新のみプルリクエストを作成します。

## 公開用ビルド

`main` へのプッシュ後、GitHub Actions が検査とビルドを行い、成功した場合に `dist/` を GitHub Pages に公開します。公開先は [英語版](https://k-asm.github.io/sequent/) と [日本語版](https://k-asm.github.io/sequent/ja/) です。公開用のベース URL を末尾のスラッシュまで指定すると、配信パス、canonical、hreflang が設定されます。

```sh
SITE_URL=https://k-asm.github.io/sequent/ pnpm build
```

## 入力と保存

- LK では `⇒ p ∨ ¬p`、LJ では `q, (p → q) → r ⇒ r` を試せます。ASCII でも `q, (p -> q) -> r |- r` と入力できます。
- JSON で証明を保存し、再度開いて検査できます。前回の証明は同じブラウザの IndexedDB から復元します。
- JSON と SVG はダウンロードできます。証明図の右上から TeX の `prooftree` 環境をコピーできます。貼り付け先のプリアンブルに `\usepackage{bussproofs}` を追加してください。
- 現在の上限は探索状態 10,000 件、変換時の証明ノード 10,000 件、描画時の展開ノード 2,000 件です。描画上限を超えても JSON を保存できます。

[設計決定（OKF v0.3）](knowledge/ja/index.md) · [実装設計](docs/ja/implementation.md)

## ライセンス

コードとドキュメントには [MIT ライセンス](LICENSE) を適用します。

生成した証明図については、運営者が持つ権利に [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.ja) を適用します。利用者の入力と第三者の権利は対象外です。
