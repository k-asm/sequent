import { introduceCuts } from "./domain/cut.ts";
import { proofStem } from "./adapters/filename.ts";
import type { Message } from "./locale.ts";
import { typescriptEngine } from "./adapters/engine/ts/index.ts";
import { parseGoal, ParseError } from "./adapters/parse.ts";
import { loadProof, saveProof } from "./adapters/record.ts";
import { renderTex } from "./adapters/render/tex.ts";
import { renderSvg } from "./adapters/render/svg.ts";
import { prove } from "./application/prove.ts";
import type { System } from "./domain/proof.ts";

export type Job =
  | { kind: "prove"; cut?: boolean; system: System; source: string }
  | { kind: "load"; json: string };
export type Response =
  | {
      kind: "record";
      json: string;
      source: string;
      system: System;
      nodes: number;
      stem: string;
    }
  | { kind: "rendered"; svg: string; tex: string }
  | { kind: "message"; message: Message; range?: [number, number] };

const budget = { maxStates: 10000, maxNodes: 10000 };
const maxExpandedNodes = 2000;

export async function runJob(
  job: Job,
  send: (message: Response) => void,
  measure: (text: string) => number,
) {
  try {
    const result =
      job.kind === "load"
        ? loadProof(job.json, budget.maxNodes)
        : {
            ...(await prove(
              typescriptEngine,
              parseGoal(job.source, job.system),
              budget,
            )),
            source: job.source,
          };
    if (!("proof" in result)) {
      const message =
        result.kind === "unprovable"
          ? "unprovable"
          : result.kind === "limit"
            ? result.stage === "search"
              ? "searchLimit"
              : "convertLimit"
            : "proofError";
      send({ kind: "message", message });
      return;
    }
    const { source } = result;
    const goal = parseGoal(source, result.proof.system);
    const proof =
      job.kind === "prove" && job.cut
        ? introduceCuts(goal, result.proof, budget.maxNodes)
        : result.proof;
    send({
      kind: "record",
      source,
      system: proof.system,
      nodes: proof.steps.length,
      stem: await proofStem(goal),
      json: saveProof(source, proof),
    });
    const svg = renderSvg(proof, maxExpandedNodes, measure);
    const tex = renderTex(proof, maxExpandedNodes);
    if (svg.kind === "limit" || tex.kind === "limit") {
      send({
        kind: "message",
        message: "renderLimit",
      });
      return;
    }
    send({ kind: "rendered", svg: svg.text, tex: tex.text });
  } catch (error) {
    if (error instanceof ParseError && job.kind === "prove") {
      send({
        kind: "message",
        message: error.issue,
        range: [error.start, error.end],
      });
    } else {
      send({
        kind: "message",
        message: job.kind === "load" ? "loadError" : "processingError",
      });
    }
  }
}

if (typeof self !== "undefined" && typeof document === "undefined") {
  self.onmessage = (event: MessageEvent<Job>) => {
    const canvas =
      typeof OffscreenCanvas === "undefined"
        ? null
        : new OffscreenCanvas(1, 1).getContext("2d");
    if (canvas) canvas.font = "18px serif";
    void runJob(
      event.data,
      (message) => self.postMessage(message),
      (text) => canvas?.measureText(text).width ?? text.length * 18,
    );
  };
}
