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
