import type { ProofEngine } from "../../../application/prove.ts";
import { proveClassical } from "./classical.ts";
import { proveIntuitionistic } from "./lj.ts";

export const typescriptEngine: ProofEngine = {
  async prove(goal, budget) {
    return goal.system === "LK"
      ? proveClassical(goal.sequent, budget)
      : proveIntuitionistic(goal.sequent, budget);
  },
};
