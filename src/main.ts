import type { Job, Response } from "./worker.ts";

const source = document.querySelector<HTMLTextAreaElement>("#source")!;
const form = document.querySelector<HTMLFormElement>("#form")!;
const status = document.querySelector<HTMLOutputElement>("#status")!;
const preview = document.querySelector<HTMLElement>("#preview")!;
const file = document.querySelector<HTMLInputElement>("#file")!;
const stop = document.querySelector<HTMLButtonElement>("#stop")!;
const start = document.querySelector<HTMLButtonElement>("#start")!;
const downloads = new Map<string, string>();
let worker: Worker | undefined;
let previewUrl: string | undefined;
let revision = 0;

function finish() {
  worker?.terminate();
  worker = undefined;
  stop.hidden = true;
  start.disabled = false;
}
function reset() {
  revision++;
  finish();
  downloads.clear();
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    ".exports button",
  ))
    button.disabled = true;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  preview.replaceChildren();
  status.value = "";
}

function save(format: string, text: string) {
  downloads.set(format, text);
  document.querySelector<HTMLButtonElement>("#" + format)!.disabled = false;
}

function run(job: Job) {
  reset();
  const active = new Worker(new URL("./worker.js", import.meta.url), {
    type: "module",
  });
  worker = active;
  start.disabled = true;
  stop.hidden = false;
  status.value = job.kind === "prove" ? "探索中…" : "検査中…";
  active.onerror = () => {
    if (worker !== active) return;
    finish();
    status.value = "処理を続行できません";
  };
  active.onmessage = ({ data }: MessageEvent<Response>) => {
    if (active !== worker) return;
    if (data.kind === "record") {
      source.value = data.source;
      document.querySelector<HTMLInputElement>(
        'input[value="' + data.system + '"]',
      )!.checked = true;
      save("json", data.json);
      remember(data.json);
      status.value = "証明を検査しました。描画中…";
      return;
    }
    finish();
    if (data.kind === "message") {
      status.value = data.text;
      if (data.range) {
        source.focus();
        source.setSelectionRange(...data.range);
      }
      return;
    }
    save("tex", data.tex);
    save("svg", data.svg);
    const image = new Image();
    image.alt = "証明図";
    previewUrl = URL.createObjectURL(
      new Blob([data.svg], { type: "image/svg+xml" }),
    );
    image.src = previewUrl;
    preview.replaceChildren(image);
    status.value = "証明が見つかりました";
  };
  active.postMessage(job);
}

const database = indexedDB.open("sequent", 1);
database.onupgradeneeded = () => database.result.createObjectStore("proofs");
database.onsuccess = () => {
  const request = database.result
    .transaction("proofs")
    .objectStore("proofs")
    .get("last");
  request.onsuccess = () => {
    if (!revision && typeof request.result === "string")
      run({ kind: "load", json: request.result });
  };
};
function remember(json: string) {
  if (database.readyState === "done" && !database.error) {
    database.result
      .transaction("proofs", "readwrite")
      .objectStore("proofs")
      .put(json, "last");
  }
}

form.onsubmit = (event) => {
  event.preventDefault();
  const system = new FormData(form).get("system") === "LK" ? "LK" : "LJ";
  run({ kind: "prove", system, source: source.value });
};
form.oninput = reset;
stop.onclick = () => {
  finish();
  status.value = "中断しました";
};
document.querySelector<HTMLButtonElement>("#open")!.onclick = () =>
  file.click();
file.onchange = async () => {
  const selected = file.files?.[0];
  if (!selected) return;
  file.value = "";
  reset();
  const pending = revision;
  try {
    const json = await selected.text();
    if (pending === revision) run({ kind: "load", json });
  } catch {
    if (pending === revision) status.value = "ファイルを開けません";
  }
};
for (const symbol of ["⇒", "¬", "∧", "∨", "→", "⊥"]) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = symbol;
  button.onclick = () => {
    reset();
    source.setRangeText(
      symbol,
      source.selectionStart,
      source.selectionEnd,
      "end",
    );
    source.focus();
  };
  document.querySelector("#symbols")!.append(button);
}
for (const button of document.querySelectorAll<HTMLButtonElement>(
  ".exports button",
)) {
  button.onclick = () => {
    const text = downloads.get(button.id);
    if (!text) return;
    const link = document.createElement("a");
    link.download = "sequent." + button.id;
    link.href = URL.createObjectURL(
      new Blob([text], {
        type: button.id === "svg" ? "image/svg+xml" : "text/plain",
      }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
}
