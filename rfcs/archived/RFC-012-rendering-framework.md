# RFC-012 — Rendering Framework: Stay on Next.js or Move to Islands

- **Status:** Implemented
- **Date:** 2026-12-06
- **Supersedes:** —
- **Superseded by:** —

## Context

The site is a static export (`output: "export"`) of a Next.js App Router
application. Every page is prerendered, so the reader gets the content as HTML
without JavaScript. The question is what the browser is then asked to download
and run to make that HTML interactive, and whether it is worth changing.

What is interactive today: the phosphor field canvas, the header (menu and
active link), the theme toggle, the blog filter and sort, the table of contents,
`[ copy ]` buttons, progressive images, and interactive figures. Ten source
files carry `"use client"`.

Measured on the production build of 2026-12-06 (`pnpm build`, gzip level 9,
scripts a module-capable browser fetches):

| Page     | Framework JS (gz) | App JS (gz) | HTML (raw) | Of which inline flight payload |
| -------- | ----------------- | ----------- | ---------- | ------------------------------ |
| home     | 131.0 KB          | 14.1 KB     | 49.7 KB    | 29.0 KB                        |
| blog     | 131.3 KB          | 15.6 KB     | 27.6 KB    | 16.0 KB                        |
| post     | 131.3 KB          | 11.0 KB     | 47.0 KB    | 26.7 KB                        |
| projects | 131.3 KB          | 14.0 KB     | 50.2 KB    | 30.2 KB                        |
| about    | 131.3 KB          | 14.0 KB     | 31.9 KB    | 19.7 KB                        |

- "Framework" is every chunk without one of this repository's `data-slot`
  strings: React and React DOM in one 71.5 KB chunk, the Next.js runtime and
  router in the rest (about 60 KB). "App" is this repository's code.
- About nine tenths of the script on every page is framework. The application
  code is 11 to 16 KB.
- More than half of each HTML document is the inline flight payload: the page's
  content a second time, serialized for hydration and client navigation.
- A further 112.6 KB (raw) of `nomodule` polyfills is emitted and referenced but
  not fetched by any browser in the support matrix.

Main-thread cost of a cold load, from one Chrome trace per page on the same
build (390 × 844, DPR 2, 6× CPU throttling, no network throttling, first five
seconds):

| Page  | Script time | Total blocking time | Longest task | LCP    |
| ----- | ----------- | ------------------- | ------------ | ------ |
| post  | 253 ms      | 62 ms               | 105 ms       | 331 ms |
| home  | 283 ms      | 58 ms               | 103 ms       | 177 ms |
| about | 465 ms      | 221 ms              | 209 ms       | 167 ms |

The post page has no canvas, so its numbers are the cost of loading and
hydrating the framework plus the small enhancers. The about page is the worst
case because its field samples an image, which is application code and would
remain under any framework. These are single runs on a desktop machine with
throttling, not a real low-end phone, and the split between framework and
application time inside "script time" was not measured.

Lighthouse (accessibility, best practices, SEO) scores 100 on home, a post, and
projects; it was not used for performance.

The reader-facing problem that started this work, a slow and janky field on old
Android phones, was in application code and is fixed
([ADR-020](../../decisions/ADR-020-phosphor-field-budget.md)).

What ties the code to Next.js: 20 route files (seven pages, the layout, the 404
page, seven `og.png` handlers, the feed, `llms.txt`, the sitemap, and robots),
11 non-test source files that import from `next/*` (`next/link`,
`next/navigation`, `next/font`, `next/og`, metadata types), and two test files
that mock it. The compiler, tokens, CSS Modules, shared primitives, and the
figure kit do not depend on it.

## Options

### Option A — Stay on Next.js

Keep the stack. Keep writing new interactive pieces without React where that is
natural, as the figure kit already does (custom elements, loaded on demand), so
the cost of leaving later does not grow.

- **Pros:** no migration; client-side navigation and link prefetch stay; one
  toolchain the repository's tests, share cards, fonts, and metadata are already
  built on; measured blocking time on a throttled post page is 62 ms.
- **Cons:** about 131 KB (gzip) of framework script on every page, for
  interactivity that is 11 to 16 KB of application code; the duplicated flight
  payload in every document; the unused polyfill bundle in the build output; no
  way to make a page ship less script than the framework floor.

### Option B — Astro with React islands

Move routing and rendering to Astro; keep the React components and hydrate only
the interactive ones as islands.

- **Pros:** the Next.js runtime and router go (about 60 KB gzip by the chunk
  attribution above) and so does the flight payload; components and their tests
  are kept almost as they are.
- **Cons:** React and React DOM (71.5 KB) still load on every page, because the
  header is interactive everywhere, so the saving is under half; routes,
  metadata, fonts, share cards, the feed, the sitemap, robots, and `llms.txt`
  are rewritten; client-side navigation is lost unless view transitions are
  added; a new framework dependency and its own ADR. The saving is an estimate
  from chunk sizes, not a measured prototype.

### Option C — Islands without React in the browser

Astro (or a small generator of our own) renders the existing React components to
HTML at build time, and the interactive pieces become custom elements, like the
figures.

- **Pros:** the browser gets only application code, in the order of the 11 to 16
  KB shipped today; pages without interactivity ship none; one model for figures
  and chrome.
- **Cons:** everything in Option B, plus rewriting the header menu, theme
  toggle, blog filter, and table of contents and their component tests (the
  field, copy buttons, and progressive images are already mostly plain DOM
  code); the largest change of the three, for a site with one published post.

### Option D — Trim within Next.js

- **Pros:** no migration.
- **Cons:** nothing material is available: the framework floor is fixed and the
  application code is already 11 to 16 KB.

## Decision

**Option A**, with a rule and a trigger. Accepted by the author on 2026-12-06
and recorded as [ADR-024](../../decisions/ADR-024-stay-on-nextjs.md).

- The measured cost is modest where it matters: content is in the HTML, LCP does
  not wait for script, and a throttled post page blocks for 62 ms. The defect
  readers reported was in our own code and is fixed. A migration would mostly
  rewrite plumbing readers never see.
- Rule: new interactive pieces are framework-free where that is natural (the
  figure kit's custom elements are the pattern). This keeps Option C getting
  cheaper instead of more expensive.
- Revisit, with a prototype of Option C on the post page, when any of these
  holds: a post page without the field exceeds 200 ms total blocking time under
  the conditions above; a real low-end device shows input delay on load that
  traces to hydration; or a Next.js major release forces a rewrite of the static
  export, metadata, or share-card code anyway.

Should Option B or C be chosen later, the first step is a prototype of one route
(the post page) measured against the table above before anything else moves.

## Consequences

If Option A is accepted:

- Nothing ships. An ADR records the decision, the measurements, the rule, and
  the triggers; this RFC is archived.
- `docs/architecture.md` gains the rule about framework-free interactive pieces.
- The framework script and the duplicated payload stay as known costs.

Open questions:

- How does hydration behave on a real low-end Android phone? Not measured.
- How much of the 253 ms script time on a post page is framework and how much is
  ours? Not measured.
