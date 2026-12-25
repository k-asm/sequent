import type { Goal } from "../domain/proof.ts";

export async function proofStem(goal: Goal): Promise<string> {
  const bytes = new TextEncoder().encode(
    JSON.stringify([goal.system, goal.sequent]),
  );
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const shortHash = Array.from(new Uint8Array(digest, 0, 8), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `${goal.system}-${shortHash}`;
}
