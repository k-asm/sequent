export type Locale = "ja" | "en";
export const messages = {
  title: {
    ja: "LK・LJ の証明図を生成 | sequent",
    en: "LK and LJ Proof Tree Generator | sequent",
  },
  description: {
    en: "Search for classical LK and intuitionistic LJ proofs in your browser. Inspect proof trees and export them as SVG, LaTeX or JSON.",
    ja: "ブラウザで古典論理 LK と直観主義論理 LJ の証明を探索し、証明図を SVG・LaTeX・JSON で保存できます。",
  },
  examples: { en: "Example sequents", ja: "終式の例" },
  license: {
    en: "Generated proofs are available under CC0 1.0 to the extent of the site operator’s rights. User input and third-party rights are excluded.",
    ja: "生成された証明のうち、運営者が権利を持つ部分には CC0 1.0 を適用します。利用者の入力と第三者の権利は対象外です。",
  },
  guide: { en: "Inference rules and proof search", ja: "推論規則と証明探索" },
  reading: {
    en: "Read the tree from top to bottom. Each line separates the premises above from their conclusion below. The label names the rule. L and R refer to the left and right sides of ⇒. Negation ¬A abbreviates A → ⊥.",
    ja: "証明図は上から下へ読みます。推論線の上が前提、下が結論です。線の横に規則名を示し、L と R は ⇒ の左辺と右辺を表します。¬A は A → ⊥ の略記です。",
  },
  stages: {
    en: "Search and presentation use different calculi. First we find a derivation in G3cp (classical) or G4ip (intuitionistic). Then we translate it into an LK or LJ proof of the same end sequent. The checker verifies every step against the output calculus before the proof is displayed or saved.",
    ja: "探索と表示には異なる体系を使います。まず古典論理では G3cp、直観主義論理では G4ip で導出を求めます。次に、同じ終式を証明する LK または LJ の導出に変換します。表示・保存の前に、変換先の体系の規則に照らして各推論を検査します。",
  },
  searchLK: {
    en: "G3cp is a sequent calculus for classical propositional logic. Read its rules backwards to break a compound formula into simpler ones. For example, to prove Γ ⇒ A ∧ B, search for both Γ ⇒ A and Γ ⇒ B. The same context appears in both branches. A branch closes when an atom occurs on both sides or ⊥ occurs on the left.",
    ja: "G3cp は古典命題論理のシークエント計算です。終式から規則を逆にたどり、複合式をより単純な式に分解します。例えば Γ ⇒ A ∧ B なら、同じ仮定 Γ のもとで Γ ⇒ A と Γ ⇒ B の両方を探索します。左右に同じ命題変数があるか、左辺に ⊥ があれば枝を閉じます。",
  },
  searchLJ: {
    en: "G4ip is a sequent calculus for intuitionistic propositional logic. Here the right side has exactly one formula. To prove A ∨ B, try either disjunct. On the left, G4ip handles an implication according to whether its antecedent is an atom, a conjunction, a disjunction or an implication. For example, it replaces (A ∧ B) → C with A → (B → C). These rules decrease a measure of the sequent, so exhaustive search terminates without a separate contraction rule.",
    ja: "G4ip は直観主義命題論理のシークエント計算です。ここでは右辺は一式で、A ∨ B を証明するにはどちらか一方の証明を探します。左辺の含意は、前件が命題変数・連言・選言・含意のどれかに応じて分解します。例えば (A ∧ B) → C を A → (B → C) に置き換えます。各規則を逆にたどると終式から各前提へ進むたびに式の重みが減るため、縮約を独立した探索規則として使わずに全探索が停止します。",
  },
  conversion: {
    en: "G3cp → LK. In G3cp, both premises of the left implication rule share the surrounding context. The LK rule used here combines the two contexts. The translation uses exchange and contraction to bring duplicate formulas together and merge them.",
    ja: "G3cp → LK。G3cp の含意左規則では、二つの前提が同じ文脈を共有します。ここで採用する LK の規則では両方の文脈を合わせるため、変換時に交換で重複する式を隣り合わせ、縮約で一つにまとめます。",
  },
  conversionLJ: {
    en: "G4ip → LJ. G4ip uses specialized left implication rules. For example, it can reduce p, p → q ⇒ q to p, q ⇒ q. In LJ the translation uses the ordinary →L rule with p ⇒ p and q ⇒ q as its two premises. A single search step can expand into several inferences.",
    ja: "G4ip → LJ。G4ip は前件の形に応じた含意左規則を使います。例えば p, p → q ⇒ q の探索は p, q ⇒ q に帰着します。LJ への変換では、p ⇒ p と q ⇒ q を二つの前提とし、通常の →L を適用します。探索の一段が複数の推論に展開されることもあります。",
  },
  cut: { en: "Cut and cut-free proofs", ja: "カットとカットなしの証明" },
  cutExplanation: {
    en: "Cut joins two derivations through an intermediate formula. For example, from Γ ⇒ A and A, Δ ⇒ B it yields Γ, Δ ⇒ B, removing the cut formula A. This app searches without cut and constructs a cut-free LK or LJ proof directly. It does not first build a proof containing cuts and then eliminate them. The checker also rejects cut steps in imported records.",
    ja: "カットは、中間の式を介して二つの導出をつなぐ規則です。例えば Γ ⇒ A と A, Δ ⇒ B から、カット式 A を消して Γ, Δ ⇒ B を導きます。このアプリはカットを使わずに探索し、カットなしの LK・LJ 証明を直接構成します。カットを含む証明を作ってから除去する手順はありません。読み込んだ記録にカットがあれば検査で拒否します。",
  },
  common: { en: "Shared rules", ja: "共通の規則" },
  open: {
    ja: "JSON を開く",
    en: "Open JSON",
  },
  system: {
    ja: "体系",
    en: "System",
  },
  classical: {
    ja: "古典論理",
    en: "Classical logic",
  },
  intuitionistic: {
    ja: "直観主義論理",
    en: "Intuitionistic logic",
  },
  goal: {
    ja: "終式",
    en: "End sequent",
  },
  symbols: {
    ja: "論理記号",
    en: "Logical symbols",
  },
  start: {
    ja: "証明を探索",
    en: "Find proof",
  },
  stop: {
    ja: "中断",
    en: "Cancel",
  },
  diagram: {
    ja: "証明図",
    en: "Proof tree",
  },
  searching: {
    ja: "探索中…",
    en: "Searching…",
  },
  checking: {
    ja: "検査中…",
    en: "Checking…",
  },
  failed: {
    ja: "処理を続行できません",
    en: "Unable to continue.",
  },
  drawing: {
    ja: "証明を検査しました。描画中…",
    en: "Proof verified. Rendering…",
  },
  proved: {
    ja: "証明が見つかりました",
    en: "Proof found.",
  },
  cancelled: {
    ja: "中断しました",
    en: "Cancelled.",
  },
  fileError: {
    ja: "ファイルを開けません",
    en: "Unable to open the file.",
  },
  unprovable: {
    ja: "導出不能です",
    en: "Not derivable.",
  },
  searchLimit: {
    ja: "探索の上限に達しました",
    en: "Search limit reached.",
  },
  convertLimit: {
    ja: "変換の上限に達しました",
    en: "Conversion limit reached.",
  },
  proofError: {
    ja: "証明の生成に失敗しました",
    en: "Unable to generate a proof.",
  },
  renderLimit: {
    ja: "図の展開上限に達しました。JSON は保存できます",
    en: "The proof tree exceeds the display limit. You can still save JSON.",
  },
  loadError: {
    ja: "証明ファイルを読み込めません",
    en: "Unable to load the proof file.",
  },
  processingError: {
    ja: "処理に失敗しました",
    en: "Processing failed.",
  },
  missingParen: {
    ja: "閉じ括弧が必要です",
    en: "Expected a closing parenthesis.",
  },
  missingFormula: {
    ja: "論理式が必要です",
    en: "Expected a formula.",
  },
  missingArrow: {
    ja: "⇒ が必要です",
    en: "Expected ⇒.",
  },
  singleConclusion: {
    ja: "LJ の右辺には一式だけ指定してください",
    en: "LJ requires exactly one formula on the right.",
  },
  trailing: {
    ja: "終式の末尾に余分な文字があります",
    en: "Unexpected text after the sequent.",
  },
} as const;
export type Message = keyof typeof messages;
