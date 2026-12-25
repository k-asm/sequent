import { typescriptEngine } from "./adapters/engine/ts/index.ts";
import { parseGoal, ParseError } from "./adapters/parse.ts";
import { loadProof, saveProof } from "./adapters/record.ts";
import { renderTex } from "./adapters/render/tex.ts";
import { renderSvg } from "./adapters/render/svg.ts";
import { prove } from "./application/prove.ts";
import type { System } from "./domain/proof.ts";

export type Job =
  | { kind: "prove"; system: System; source: string }
  | { kind: "load"; json: string };
export type Response =
  | {
      kind: "record";
      json: string;
      source: string;
      system: System;
      nodes: number;
    }
  | { kind: "rendered"; svg: string; tex: string }
  | { kind: "message"; text: string; range?: [number, number] };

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
      const text =
        result.kind === "unprovable"
          ? "導出不能です"
          : result.kind === "limit"
            ? (result.stage === "search" ? "探索" : "変換") +
              "の上限に達しました"
            : "証明の生成に失敗しました";
      send({ kind: "message", text });
      return;
    }
    const { source } = result;
    const { proof } = result;
    send({
      kind: "record",
      source,
      system: proof.system,
      nodes: proof.steps.length,
      json: saveProof(source, proof),
    });
    const svg = renderSvg(proof, maxExpandedNodes, measure);
    const tex = renderTex(proof, maxExpandedNodes);
    if (svg.kind === "limit" || tex.kind === "limit") {
      send({
        kind: "message",
        text: "図の展開上限に達しました。JSON は保存できます",
      });
      return;
    }
    send({ kind: "rendered", svg: svg.text, tex: tex.text });
  } catch (error) {
    if (error instanceof ParseError && job.kind === "prove") {
      send({
        kind: "message",
        text: error.message,
        range: [error.start, error.end],
      });
    } else {
      send({
        kind: "message",
        text:
          job.kind === "load"
            ? "証明ファイルを読み込めません"
            : "処理に失敗しました",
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
