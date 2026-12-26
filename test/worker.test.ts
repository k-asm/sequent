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

test("optional cut shortens repeated conjuncts and survives export and import", async () => {
  const a = "((p→q)→((q→r)→(p→r)))";
  for (const system of ["LK", "LJ"] as const) {
    const job = { kind: "prove", system, source: "⇒ " + a + "∧" + a } as const;
    const [plain] = await messages(job);
    const generated = await messages({ ...job, cut: true });
    const [record, rendered] = generated;
    assert.equal(plain?.kind, "record");
    assert.equal(record?.kind, "record");
    assert.equal(rendered?.kind, "rendered");
    assert.equal(JSON.parse(plain.json).rules, 1);
    const data = JSON.parse(record.json);
    assert.equal(data.rules, 2);
    assert.equal(data.steps[data.root].rule, "cut");
    assert.match(rendered.svg, /Cut/);
    assert.match(rendered.tex, /Cut/);
    assert.deepEqual(
      await messages({ kind: "load", json: record.json }),
      generated,
    );
    data.steps[data.root].premises.reverse();
    assert.equal(
      (await messages({ kind: "load", json: JSON.stringify(data) }))[0]?.kind,
      "message",
    );
    const [small] = await messages({ ...job, source: "p ⇒ p∧p", cut: true });
    assert.equal(small?.kind, "record");
    assert.equal(JSON.parse(small.json).rules, 1);
  }
});
