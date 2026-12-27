export type Locale = "ja" | "en";
export const messages = {
  title: {
    ja: "LK・LJ の証明図生成ツール",
    en: "LK and LJ Proof Tree Generator",
  },
  description: {
    en: "Search for classical LK and intuitionistic LJ proofs in your browser. Download SVG or JSON and copy the proof tree as LaTeX.",
    ja: "ブラウザで古典論理の体系 LK と直観主義論理の体系 LJ の証明を探索できます。SVG・JSON のダウンロードと、証明図の LaTeX コードのコピーに対応しています。",
  },
  copyTex: { en: "Copy TeX", ja: "TeX をコピー" },
  texCopied: { en: "TeX copied.", ja: "TeX をコピーしました。" },
  copyFailed: {
    en: "Could not copy TeX. Check your browser’s clipboard permissions.",
    ja: "TeX をコピーできませんでした。ブラウザのクリップボードの許可設定を確認してください。",
  },
  examples: { en: "Example sequents", ja: "終式の例" },
  license: {
    en: "Generated proofs are available under CC0 1.0 to the extent of the site operator’s rights. User input and third-party rights are excluded.",
    ja: "生成された証明のうち、運営者が権利を持つ部分には CC0 1.0 を適用します。利用者の入力と第三者の権利は対象外です。",
  },
  guide: { en: "Inference rules and proof search", ja: "推論規則と証明探索" },
  reading: {
    en: "Read the tree from top to bottom. Each line separates the premises above from their conclusion below. The label names the rule. L and R mark the antecedent (left-hand side) and succedent (right-hand side) of ⇒. Negation ¬A abbreviates A → ⊥.",
    ja: "証明図は上から下へ読みます。推論線の上が前提、下が結論です。線の横に規則名を示し、L と R は ⇒ の左辺と右辺を表します。¬A は A → ⊥ の略記です。",
  },
  stages: {
    en: "Applying contraction backwards in LK or LJ can duplicate a formula indefinitely. We use G3cp and G4ip for proof search. Once we find a derivation, we translate it into a proof of the same end sequent and check each step before displaying or saving it.",
    ja: "LK や LJ の縮約規則を逆向きに繰り返し適用すると、同じ論理式を際限なく増やせます。そこで、証明探索には G3cp と G4ip を使います。導出が見つかると、同じ終式を持つ LK または LJ の証明に変換し、各推論を検査してから表示・保存します。",
  },
  logic: { en: "Logic", ja: "論理" },
  search: { en: "Proof search", ja: "証明探索" },
  output: { en: "Proof tree", ja: "証明図" },
  searchLK: {
    en: "In G3cp, we apply the rules backwards to break formulas into simpler ones. For Γ ⇒ A ∧ B, we search for both Γ ⇒ A and Γ ⇒ B. A branch closes if an atom occurs on both sides or ⊥ occurs on the left. LK allows any number of formulas on either side, including none.",
    ja: "G3cp では、終式から規則を逆にたどって複合式を分解します。例えば Γ ⇒ A ∧ B なら、同じ仮定 Γ のもとで Γ ⇒ A と Γ ⇒ B の両方を探索します。左右に同じ命題変数があるか、左辺に ⊥ があれば枝を閉じます。LK では左右どちらも空にしたり、複数の論理式を置いたりできます。",
  },
  searchLJ: {
    en: "In this version of LJ, the succedent (right-hand side) contains exactly one formula. The constant ⊥ denotes falsity. In G4ip, each right rule for A ∨ B asks for a proof of one disjunct. Sometimes we first need to split cases on the left. For p ∨ q ⇒ q ∨ p, we use ∨L and choose a different disjunct in each branch.",
    ja: "このアプリの LJ では、右辺に論理式を一つだけ置き、矛盾を ⊥ で表します。G4ip で選言右規則を使うと、A ∨ B のうち A または B を証明することになります。例えば p ∨ q ⇒ q ∨ p では、まず左辺の選言で場合分けし、枝ごとに異なる選言右規則を使います。",
  },
  termination: {
    en: "G4ip splits the left implication rule according to the form of the antecedent of the implication. For example, it replaces (A ∧ B) → C with A → (B → C). With suitable formula weights, the multiset of weights for each premise is strictly smaller than that for the conclusion. This guarantees termination of exhaustive search.",
    ja: "G4ip では、左辺の含意を前件の形に応じて分解します。例えば (A ∧ B) → C を A → (B → C) に置き換えます。論理式に適切な重みを定め、その多重集合でシークエントの大小を比べると、各前提は結論より小さくなります。この性質により、証明探索は必ず停止します。",
  },
  conversion: {
    en: "G3cp → LK. In G3cp, both premises of the left implication rule share the surrounding context. The LK rule used here combines the two contexts. The translation uses exchange and contraction to bring duplicate formulas together and merge them.",
    ja: "G3cp → LK。G3cp の含意左規則では、二つの前提が同じ文脈を共有します。ここで採用する LK の規則では両方の文脈を合わせるため、変換時に交換で重複する式を隣り合わせ、縮約で一つにまとめます。",
  },
  conversionLJ: {
    en: "G4ip → LJ. G4ip uses specialized left implication rules. For example, it can reduce p, p → q ⇒ q to p, q ⇒ q. In LJ, identity and →L suffice for a short proof. The app also uses weakening, exchange and contraction to adjust the contexts.",
    ja: "G4ip → LJ。G4ip は前件の形に応じた含意左規則を使います。例えば p, p → q ⇒ q の探索は p, q ⇒ q に帰着します。LJ では恒等公理と →L だけで短い証明を作れます。実際の変換では、文脈を整えるために弱化・交換・縮約も使います。",
  },
  cut: { en: "Cut and cut-free proofs", ja: "カットとカットなしの証明" },
  cutOption: {
    en: "Use cut to shorten repeated derivations",
    ja: "カットで繰り返しのある証明を短縮する",
  },
  cutExplanation: {
    en: "Cut joins two derivations through an intermediate formula. For example, from Γ ⇒ A and A, Δ ⇒ B it yields Γ, Δ ⇒ B, removing the cut formula A. The cut elimination theorem guarantees a cut-free proof for every sequent provable in LK or LJ. The app searches without cut and constructs such a proof directly. When enabled, the app can use a cut to prove a repeated conjunct once and reuse it in both branches.",
    ja: "カットは、中間の式を介して二つの導出をつなぐ規則です。例えば Γ ⇒ A と A, Δ ⇒ B から、カット式 A を消して Γ, Δ ⇒ B を導きます。カット除去定理により、LK または LJ で証明できるシークエントには、カットを使わない証明も存在します。このアプリではカットを使わずに探索し、そのような証明を直接構成します。オプションを有効にすると、同じ式を二度導く連言の証明で、カットを使って一度の導出を両方の前提に利用できます。",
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
    en: "Find a proof",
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
    ja: "証明図が表示可能な大きさを超えました。JSON は保存できます",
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
    ja: "LJ の右辺には論理式を一つだけ入力してください",
    en: "LJ requires exactly one formula on the right.",
  },
  trailing: {
    ja: "終式の末尾に余分な文字があります",
    en: "Unexpected text after the sequent.",
  },
} as const;
export type Message = keyof typeof messages;
