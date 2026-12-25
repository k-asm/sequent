import type { System } from "../domain/proof.ts";

export function proofFilename(
  system: System,
  source: string,
  format: "json" | "svg" | "tex",
): string {
  const normalized = source
    .normalize("NFC")
    .replace(/\s+/gu, "")
    .replaceAll("|-", "⇒")
    .replaceAll("->", "→")
    .replaceAll("!", "¬")
    .replaceAll("&", "∧")
    .replaceAll("|", "∨");
  const readable = normalized.replace(/[^\p{L}\p{N}_(),⇒→¬∧∨⊥]/gu, "_");
  const chars = Array.from(readable);
  const stem = chars.slice(0, 48).join("");
  if (chars.length <= 48) return `${system}-${stem}.${format}`;
  // Preserve a distinguishing suffix even when the end of the sequent is omitted.
  let hash = 0;
  for (const char of normalized)
    hash = (Math.imul(hash, 31) + char.codePointAt(0)!) >>> 0;
  return `${system}-${stem}-${hash.toString(16)}.${format}`;
}
