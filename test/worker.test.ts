import assert from "node:assert/strict";
import { test } from "node:test";
import { runJob, type Job, type Response } from "../src/worker.ts";

async function messages(job: Job) {
  const responses: Response[] = [];
  await runJob(
    job,
    (response) => responses.push(response),
    (text) => text.length * 10,
  );
  return responses;
}

test("worker returns the checked record before rendering, including after import", async () => {
  const generated = await messages({
    kind: "prove",
    system: "LK",
    source: "⇒ p∨¬p",
  });
  const [record, rendered] = generated;
  assert.equal(record?.kind, "record");
  assert.equal(rendered?.kind, "rendered");
  assert.deepEqual(
    await messages({ kind: "load", json: record.json }),
    generated,
  );
});

test("worker reports invalid input and unprovability without a record", async () => {
  const invalid = await messages({
    kind: "prove",
    system: "LJ",
    source: "⇒ p,q",
  });
  assert.equal(invalid[0]?.kind, "message");
  assert.equal(invalid[0].message, "singleConclusion");
  assert.deepEqual(invalid[0].range, [3, 4]);
  assert.deepEqual(
    await messages({ kind: "prove", system: "LJ", source: "⇒ p∨¬p" }),
    [{ kind: "message", message: "unprovable" }],
  );
});
