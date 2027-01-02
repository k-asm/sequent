import { ruleExample } from "../src/rule-examples.ts";
import { renderDiagram, renderSvg } from "../src/adapters/render/svg.ts";
import { copyFile, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { build } from "esbuild";
import { minify } from "html-minifier-terser";
import { ruleGroups, rules } from "../src/rules.ts";
import { label } from "../src/adapters/render/format.ts";
import { messages } from "../src/locale.ts";

const paths = { en: "./", ja: "ja/" };
const site = process.env.SITE_URL ? new URL(process.env.SITE_URL) : null;
if (
  site &&
  (site.protocol !== "https:" ||
    site.href !== site.origin + site.pathname ||
    !/^\/(?:[\w.-]+\/)*$/.test(site.pathname))
) {
  throw new Error(
    "SITE_URL must be an HTTPS base URL, e.g. https://k-asm.github.io/sequent/",
  );
}
const base = site?.pathname ?? "/";
const template = await readFile("public/index.html", "utf8");
const measure = (text) => Array.from(text).length * 12;
const cutDiagram = renderDiagram(
  [
    { text: "Γ ⇒ A", rule: "", premises: [] },
    { text: "A, Δ ⇒ B", rule: "", premises: [] },
    { text: "Γ, Δ ⇒ B", rule: "Cut", premises: [0, 1] },
  ],
  measure,
);
const diagrams = Object.fromEntries(
  Object.keys(rules).map((key) => {
    const output = renderSvg(ruleExample(key), 10, measure);
    if (output.kind !== "output") throw new Error("Cannot render " + key);
    return [key, output.text];
  }),
);
const pages = await Promise.all(
  Object.entries(paths).map(async ([locale, path]) => {
    const url = (key) => new URL(paths[key], site).href;
    const seo = site
      ? [
          '<meta name="google-site-verification" content="tl-HHr52gh7fDCVTJ2N39_uX-W8M4EzjC4CxthXMKtQ" />',
          `<link rel="canonical" href="${url(locale)}">`,
          ...Object.keys(paths).map(
            (key) =>
              `<link rel="alternate" hreflang="${key}" href="${url(key)}">`,
          ),
          `<link rel="alternate" hreflang="x-default" href="${url("en")}">`,
        ].join("")
      : "";
    const tables = Object.fromEntries(
      Object.entries(ruleGroups).map(([group, keys]) => [
        group + "Rules",
        keys
          .map(
            (key) =>
              `<dt>${label(key, false)}</dt><dd><span data-rule="${key}">${rules[key][locale]}</span>${diagrams[key]}</dd>`,
          )
          .join(""),
      ]),
    );
    const html = template
      .replaceAll("{{base}}", base)
      .replace('<html lang="en">', `<html lang="${locale}">`)
      .replace(
        `hreflang="${locale}"`,
        `hreflang="${locale}" aria-current="page"`,
      )
      .replace(/\{\{(\w+)\}\}/g, (_, key) =>
        key === "seo"
          ? seo
          : key === "cutDiagram"
            ? cutDiagram
            : (tables[key] ?? messages[key][locale]),
      );
    return {
      path,
      html: await minify(html, {
        collapseWhitespace: true,
        removeComments: true,
        removeRedundantAttributes: true,
        removeAttributeQuotes: true,
      }),
    };
  }),
);
if (!site)
  console.warn(
    "Set SITE_URL to the public HTTPS base URL to generate canonical and hreflang links.",
  );
await rm("dist", { recursive: true, force: true });
await build({
  entryPoints: {
    main: "src/main.ts",
    worker: "src/worker.ts",
    style: "public/style.css",
  },
  outdir: "dist",
  bundle: true,
  format: "esm",
  target: "es2023",
  minify: true,
  legalComments: "none",
});
await copyFile("public/favicon.ico", "dist/favicon.ico");
for (const { path, html } of pages) {
  await mkdir("dist/" + path, { recursive: true });
  await writeFile("dist/" + path + "index.html", html);
}
