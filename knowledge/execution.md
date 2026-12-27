---
type: decision
title: Static hosting and local execution
description: Free plan usage, cancellation, and resource limits.
---

# Static hosting and local execution

English · [日本語](ja/execution.md)

Cloudflare Workers Static Assets serves the HTML, JavaScript, and CSS. The browser handles everything from parsing the end sequent to producing the output, so proof searches consume no Worker invocations on the free plan. The app uses neither a proof generation API nor R2. [Cloudflare Static Assets pricing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)

The logic core uses TypeScript 7. A Web Worker runs search, translation, and checking so users can cancel a running computation. To decide whether to adopt WebAssembly, measure the cost of each stage on desktops and smartphones.

Separate limits apply to search states, proof nodes during translation, and nodes in the expanded tree during rendering. The provisional limits are 10,000, 10,000, and 2,000 respectively. Revisit them after measuring performance on devices. Report a sequent as unprovable only when the search completes and establishes that no proof exists. Report cancellation and resource limits separately. A checked proof remains available as JSON even if rendering exceeds its limit.

Run `pnpm check` for type checking, linting, formatting checks, and tests. Run `pnpm build` to write minified HTML, CSS, and JavaScript to `dist/`. For production, set `SITE_URL` to the HTTPS origin to generate canonical and hreflang links for the [localized pages](interface.md).
