import assert from "node:assert/strict";
import { test } from "node:test";
import { examples } from "../src/examples.ts";
import { parseGoal } from "../src/adapters/parse.ts";
import { typescriptEngine } from "../src/adapters/engine/ts/index.ts";
import { prove } from "../src/application/prove.ts";
import { fits } from "../src/adapters/render/format.ts";

test("each example produces a displayable proof in its selected calculus", async () => {
  for (const { system, source } of examples) {
    const result = await prove(typescriptEngine, parseGoal(source, system), {
      maxStates: 10000,
      maxNodes: 10000,
    });
    assert.equal(result.kind, "proved", source);
    assert.ok(fits(result.proof, 2000), source);
  }
});
