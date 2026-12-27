import { examples } from "./examples.ts";
import { rules } from "./rules.ts";
import { messages, type Locale, type Message } from "./locale.ts";
import type { Job, Response } from "./worker.ts";

const source = document.querySelector<HTMLTextAreaElement>("#source")!;
const form = document.querySelector<HTMLFormElement>("#form")!;
const status = document.querySelector<HTMLOutputElement>("#status")!;
const preview = document.querySelector<HTMLElement>("#preview")!;
const file = document.querySelector<HTMLInputElement>("#file")!;
const stop = document.querySelector<HTMLButtonElement>("#stop")!;
const start = document.querySelector<HTMLButtonElement>("#start")!;
const copyTex = document.querySelector<HTMLButtonElement>("#copy-tex")!;
const toast = document.querySelector<HTMLElement>("#toast")!;
let toastTimer: number | undefined;
let toastMessage: "texCopied" | "copyFailed" | undefined;
let tex = "";
type Format = "json" | "svg";
const downloads = new Map<string, { name: string; text: string }>();
let record: Extract<Response, { kind: "record" }> | undefined;
let worker: Worker | undefined;
let previewUrl: string | undefined;
let revision = 0;

let locale: Locale = document.documentElement.lang === "ja" ? "ja" : "en";
let currentMessage: Message | undefined;
function show(message: Message) {
  currentMessage = message;
  status.value = messages[message][locale];
}

const examplePanel = document.querySelector<HTMLDetailsElement>("#examples")!;
const exampleList = document.querySelector("#example-list")!;
const exampleTitles = examples.map((example) => {
  const button = document.createElement("button");
  button.type = "button";
  const title = document.createElement("span");
  title.textContent = example.title[locale];
  const formula = document.createElement("span");
  formula.textContent = example.source;
  button.append(example.system + " ", title, formula);
  button.onclick = () => {
    reset();
    form.querySelector<HTMLInputElement>(
      'input[value="' + example.system + '"]',
    )!.checked = true;
    source.value = example.source;
    examplePanel.open = false;
    source.focus();
    source.setSelectionRange(source.value.length, source.value.length);
  };
  exampleList.append(button);
  return title;
});

function updateLocale() {
  const japanese = new URL("./ja/", import.meta.url);
  locale = location.pathname.startsWith(japanese.pathname) ? "ja" : "en";
  document.documentElement.lang = locale;
  examples.forEach((example, index) => {
    exampleTitles[index]!.textContent = example.title[locale];
  });
  document.title = messages.title[locale];
  const canonical = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );
  const alternative = document.querySelector<HTMLLinkElement>(
    'link[rel="alternate"][hreflang="' + locale + '"]',
  );
  if (canonical && alternative) canonical.href = alternative.href;
  document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content =
    messages.description[locale];
  for (const element of document.querySelectorAll<HTMLElement>(
    "[data-message]",
  )) {
    element.textContent = messages[element.dataset.message as Message][locale];
  }
  for (const element of document.querySelectorAll<HTMLElement>("[data-rule]")) {
    element.textContent =
      rules[element.dataset.rule as keyof typeof rules][locale];
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "#locale a",
  )) {
    if (link.hreflang === locale) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document
    .querySelector("#symbols")!
    .setAttribute("aria-label", messages.symbols[locale]);
  document
    .querySelector("section")!
    .setAttribute("aria-label", messages.diagram[locale]);
  const image = preview.querySelector("img");
  if (image) image.alt = messages.diagram[locale];
  if (currentMessage) show(currentMessage);
  if (toastMessage) toast.textContent = messages[toastMessage][locale];
}
window.addEventListener("popstate", updateLocale);
for (const link of document.querySelectorAll<HTMLAnchorElement>("#locale a")) {
  link.onclick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    if (link.hreflang === locale) return;
    history.pushState(null, "", link.href);
    updateLocale();
  };
}
const apple = /Mac|iPhone|iPad/.test(navigator.platform);
start.querySelector("kbd")!.textContent = apple ? "⌘ Enter" : "Ctrl + Enter";
start.setAttribute("aria-keyshortcuts", "Meta+Enter Control+Enter");
document.addEventListener("keydown", (event) => {
  if (
    event.key !== "Enter" ||
    !(event.ctrlKey || event.metaKey) ||
    event.altKey ||
    event.shiftKey ||
    event.isComposing ||
    event.repeat ||
    start.disabled
  )
    return;
  event.preventDefault();
  form.requestSubmit(start);
});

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
  tex = "";
  copyTex.hidden = true;
  clearToast();
  record = undefined;
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    ".exports button",
  ))
    button.disabled = true;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  preview.replaceChildren();
  currentMessage = undefined;
  status.value = "";
}

function save(format: Format, text: string) {
  if (!record) return;
  downloads.set(format, {
    name: `${record.stem}.${format}`,
    text,
  });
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
  show(job.kind === "prove" ? "searching" : "checking");
  active.onerror = () => {
    if (worker !== active) return;
    finish();
    show("failed");
  };
  active.onmessage = ({ data }: MessageEvent<Response>) => {
    if (active !== worker) return;
    if (data.kind === "record") {
      source.value = data.source;
      document.querySelector<HTMLInputElement>(
        'input[value="' + data.system + '"]',
      )!.checked = true;
      record = data;
      save("json", data.json);
      remember(data.json);
      show("drawing");
      return;
    }
    finish();
    if (data.kind === "message") {
      show(data.message);
      if (data.range) {
        source.focus();
        source.setSelectionRange(...data.range);
      }
      return;
    }
    tex = data.tex;
    copyTex.hidden = false;
    save("svg", data.svg);
    const image = new Image();
    image.alt = messages.diagram[locale];
    previewUrl = URL.createObjectURL(
      new Blob([data.svg], { type: "image/svg+xml" }),
    );
    image.src = previewUrl;
    preview.replaceChildren(image);
    show("proved");
  };
  active.postMessage(job);
}

function clearToast() {
  window.clearTimeout(toastTimer);
  toastMessage = undefined;
  toast.textContent = "";
}

copyTex.onclick = async () => {
  const current = revision;
  let message: "texCopied" | "copyFailed";
  try {
    await navigator.clipboard.writeText(tex);
    message = "texCopied";
  } catch {
    message = "copyFailed";
  }
  if (revision !== current) return;
  clearToast();
  toastMessage = message;
  toast.textContent = messages[message][locale];
  toastTimer = window.setTimeout(
    clearToast,
    message === "texCopied" ? 2500 : 5000,
  );
};

const database = indexedDB.open("sequent", 1);
let pendingRecord: string | undefined;
database.onupgradeneeded = () => database.result.createObjectStore("proofs");
database.onsuccess = () => {
  if (pendingRecord !== undefined) {
    remember(pendingRecord);
    pendingRecord = undefined;
    return;
  }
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
  if (database.readyState === "pending") {
    pendingRecord = json;
  } else if (!database.error) {
    database.result
      .transaction("proofs", "readwrite")
      .objectStore("proofs")
      .put(json, "last");
  }
}

form.onsubmit = (event) => {
  event.preventDefault();
  const system = new FormData(form).get("system") === "LK" ? "LK" : "LJ";
  run({
    kind: "prove",
    system,
    source: source.value,
    cut: document.querySelector<HTMLInputElement>("#cutOption")!.checked,
  });
};
form.oninput = reset;
stop.onclick = () => {
  finish();
  show("cancelled");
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
    if (pending === revision) show("fileError");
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
    const download = downloads.get(button.id);
    if (!download) return;
    const link = document.createElement("a");
    link.download = download.name;
    link.href = URL.createObjectURL(
      new Blob([download.text], {
        type: button.id === "svg" ? "image/svg+xml" : "text/plain",
      }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
}
