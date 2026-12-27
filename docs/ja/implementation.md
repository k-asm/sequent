# 証明図生成の実装設計

[English](../implementation.md) · 日本語

[初版の設計決定](../../knowledge/ja/index.md)に基づく実装案。最初の試作は、終式を入力して検査済みの証明を JSON に書き出し、読み戻して同じ図を得るところまでを扱う。

## 依存方向と責務

Clean Architecture の依存規則に従い、外側の実装が内側の型と契約を参照する。論理コアの差し替え単位は探索と変換を合わせた一つのエンジンとする。探索導出と変換の中間表現はエンジン内に閉じ込める。

| 層 | パス | 責務 |
| --- | --- | --- |
| ドメイン | `src/domain/` | 式、終式、LK・LJ の規則、証明検査、検査済み証明の生成 |
| ユースケース | `src/application/` | 証明生成・読込・出力の手順と、エンジン・描画のインターフェース |
| アダプター | `src/adapters/engine/ts/` | G3cp・G4ip の探索と LK・LJ への変換 |
| アダプター | `src/adapters/engine/wasm/` | 将来の Rust/WASM 呼び出しと境界データの変換 |
| アダプター | `src/adapters/` | 入力の解析、JSON の検証と変換、TeX・SVG、IndexedDB |
| 起動処理 | `src/worker.ts` | エンジンの選択、依存の組み立て、メッセージの送受信 |
| 画面 | `src/main.ts` | 入力、進捗、中断、プレビュー、ファイル操作 |

ドメインはブラウザ API に依存しない。ユースケースはドメインと自分が定義するインターフェースだけに依存する。画面と Worker は共通のメッセージ型を使い、具体的なエンジンの選択は Worker の起動処理に集約する。

## ドメイン型

構文は括弧、命題変数、⊥、¬、∧、∨、→ の順に優先する。→ は右結合、∧ と ∨ は左結合とする。ASCII の `!`、`&`、`|`、`->`、`|-` も受け付ける。¬ は構文解析時に → と ⊥ に展開する。エラーには入力範囲を添える。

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

式の各フィールドも実装では readonly とする。体系ごとに終式と規則を結び付け、前提数はタプルで表す。検査済みの印はドメインの検査器だけが付与する。保存形式には印を含めず、読込時に再検査する。添字の範囲や式の一致など、値に依存する条件は実行時に確認する。

## エンジンの差し替え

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

生成ユースケースは ProofEngine を受け取り、候補を入力終式と照合して検査する。読込も同じ検査を通す。出力ユースケースには形式ごとの Renderer を渡す。エンジンの異常や検査失敗はエラーとして返す。導出不能の判定は探索の完全性に依存するため、両実装で共通の判定例を使う。

WASM 化では Rust 側に探索と変換を移し、Worker の組み立てで TypeScript 実装を WASM アダプターに差し替える。境界は一回の prove 呼び出しとし、初版の通信案は UTF-8 JSON で入力に `protocol: 1`、goal、budget、出力に同じ版と EngineResult を持たせる。通信版は保存形式の版から独立させる。アダプターは返却値を unknown として検証し、版の不一致や WASM の例外をエラーに変換する。推論ごとの境界呼び出しを避け、転送時間とメモリも測定する。

ノード ID は配列の添字とし、前提は必ず自分より小さい ID を参照する。根は末尾に置く。主式の位置は結論中の添字で、交換では隣接する二式の先頭を指す。探索導出は別の規則名を持ち、変換時にだけ使う。

## 出力規則表の初版

文脈は列とする。論理規則の主式は左辺の末尾または右辺の先頭に置き、必要な並べ替えは隣接交換で表す。恒等公理は A ⇒ A、⊥ 左公理は ⊥ ⇒ 空（LK）または ⊥ ⇒ E（LJ）。弱化と縮約は片側の一式の追加と隣接する同一式の統合を表す。LJ は全段で右辺一式を要求する。

| 規則 | 前提 | 結論 |
| --- | --- | --- |
| ∧L | Γ,A,B ⇒ Δ | Γ,A∧B ⇒ Δ |
| ∧R | Γ ⇒ A,Δ と Γ ⇒ B,Δ | Γ ⇒ A∧B,Δ |
| ∨L | Γ,A ⇒ Δ と Γ,B ⇒ Δ | Γ,A∨B ⇒ Δ |
| ∨R（LK） | Γ ⇒ A,B,Δ | Γ ⇒ A∨B,Δ |
| ∨Rᵢ（LJ） | Γ ⇒ Aᵢ | Γ ⇒ A₀∨A₁ |
| →R | Γ,A ⇒ B,Δ | Γ ⇒ A→B,Δ |
| →L | Γ ⇒ A,Δ と Σ,B ⇒ Π | Γ,Σ,A→B ⇒ Δ,Π |

LJ では ∧L・∨L の Δ は論理式一つ、∧R・→R の Δ は空列とする。→L では Δ は空列、Π は論理式一つとする。二前提の →L で共通文脈を使う場合は、結論で交換と縮約を明示する。探索の公理に付随する文脈は弱化で補う。

## 探索と変換

探索は深さ優先で行い、前提をすべて証明できた規則を採用する。G3cp は公理を先に確認してから複合式を分解する。G4ip は可逆な規則を優先し、右選言の両候補と適用可能な左含意を順に試す。各候補が失敗したときだけ次へ進み、全候補の失敗を確認して導出不能とする。

初版では体系ごとに探索を分け、左右の式の順序と重複を含む終式をメモ化のキーにする。順序の異なる終式は個別に探索する。打ち切り時には探索全体を終了し、キャッシュを破棄する。

G4ip の左含意は[訂正版の規則](https://research-repository.st-andrews.ac.uk/bitstream/10023/16793/1/Dyckhoff_2018_contraction_free_JSL_1680.pdf#page=1)に従う。前件が ⊥ の場合は、残りの文脈で得た証明に弱化を加える。原子の場合は恒等公理と →L を使い、重複する仮定を縮約する。

複合前件では、探索中の仮定を LJ の証明を生成する関数に対応付ける。仮定が使われた時点で前件の証明を生成し、元の含意に対する →L に組み込む。恒等公理で変換済みの仮定そのものが必要な場合は、→R で証明を組み立てる。

- ∧ 前件では A→(B→C) に対する二つの引数を ∧R で合わせて、(A∧B)→C の →L に渡す。
- ∨ 前件では A→C または B→C に渡された引数に対応する ∨Rᵢ を加えて、(A∨B)→C の →L に渡す。
- → 前件では H = (A→B)→C とする。第一前提 Γ,B→C ⇒ A→B で B→C が使われるとき、B の証明に A の弱化と →R を加えて A→B を導き、H の →L に渡す。第一前提から得た Γ,H ⇒ A→B と第二前提 Γ,C ⇒ E を →L で合わせ、Γ と H の重複を縮約する。

この実装では、仮定の置換時に必要な推論を直接生成し、交換・弱化・縮約で文脈を整える。変換中の各ノードを生成時に上限へ算入する。

探索と変換はいずれもカットを使わない。カットを含む導出にカット除去を施す段階は設けていない。カット導入は任意の後処理とする。規則表 1 はカットなし、規則表 2 は限定したカットを許す。

## 構造規則の最適化

生成ユースケースは変換後の証明を検査し、`src/domain/optimize.ts` で弱化・交換・縮約を整理する。各論理規則の前提で使う式を基に文脈を再構成し、最後に入力の順序と重複を復元する。共有した部分証明は展開時の出現回数を含めて数える。検査を通った候補が短い場合だけ採用する。処理量の上限は生成ノード数と文脈の比較・複製の両方に設ける。上限到達時は元の検査済み証明を返す。[測定結果](../../knowledge/ja/structural-optimization.md)

## 検査とブラウザ実行

JSON は未知の版、無効な式、範囲外の添字、前方参照、根から到達できないノードを拒否する。検査器は各規則の前提数、主式、文脈の一致を照合し、根と goal と source の再解析結果が一致することを確認する。検査済みの値だけを描画と保存に渡す。

画面はジョブごとに Web Worker を起動し、終式と体系または JSON を送る。中断時は terminate で停止し、古いジョブの応答を破棄する。画面は探索または読込の開始と、検査済み記録を受け取った後の描画開始を表示する。上限到達時には段階を返す。検査済みの記録を描画前に画面へ返すことで、描画の中断後も JSON を保存できる。

描画前に各ノードの展開数を前提の展開数の合計に 1 を加えて求め、上限を超えたら展開を止める。SVG は下から順に幅を測り、前提を横に並べ、結論と推論線を配置する。TeX は前提を先に出力して bussproofs の推論コマンドを続ける。画面からコピーする範囲は `prooftree` 環境の開始から終了までとする。

## 試作の受け入れ条件

1. 手書きの証明で検査器を確認する。主式、前提順、重複、根のいずれかを改変した記録は拒否する。
2. G4ip の四つの左含意規則を変換する。特に `q, (p → q) → r ⇒ r` と `(p → q) → r, q ⇒ r` の両方で、入力順を保つ LJ 証明を得る。
3. 排中律は LK で証明でき、LJ では導出不能になる。探索上限を小さくした場合は上限到達を返す。
4. JSON の再読込で同じ推論図を再現する。描画上限を超える共有証明も JSON で往復できる。
5. 同じ契約テストを各エンジンに適用し、証明の検査結果、導出不能、上限到達を照合する。生成順や証明の形が異なっても正しい導出を許す。WASM 導入時には両実装の保存ファイルを相互に読み込む。
6. 端末別に探索状態数、変換後のノード数、展開数、各段階の実行時間を測り、初版の上限を決める。
