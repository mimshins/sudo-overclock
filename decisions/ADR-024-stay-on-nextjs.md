# ADR-024 — Stay on Next.js; keep new interactive pieces framework-free

- **Status:** Accepted
- **Date:** 2026-12-06
- **Topic:** rendering framework, client-side JavaScript
- **RFC:** [RFC-012](../rfcs/archived/RFC-012-rendering-framework.md)

## Context

The site is a static export of a Next.js App Router application. Every page is
prerendered, so content arrives as HTML; the open question was whether the
script the browser then loads justifies moving to an islands architecture.

Measured on the production build of 2026-12-06 (gzip level 9, scripts a
module-capable browser fetches): every page loads about 131 KB of framework
script (React and React DOM 71.5 KB, the Next.js runtime and router the rest)
and 11 to 16 KB of this repository's code. Between 16 and 30 KB of each HTML
document is the inline flight payload, the page's content a second time.

One Chrome trace per page on that build (390 × 844, DPR 2, 6× CPU throttling, no
network throttling): a post page spends 253 ms in script with 62 ms total
blocking time and an LCP of 331 ms; the home page 283 ms and 58 ms; the about
page 465 ms and 221 ms, where the extra is the image-sampled phosphor field,
which is application code. These are single runs on a throttled desktop, not a
real low-end phone.

## Decision

Stay on Next.js.

- **Rule:** a new interactive piece is written without React where that is
  natural: a custom element or plain DOM code, loaded on demand, as the figure
  kit does ([ADR-023](./ADR-023-post-figure-kit.md)).
- **Revisit**, with a prototype of the post page on an islands build measured
  against the numbers above, when any of these holds:
  - a post page without the field exceeds 200 ms total blocking time under the
    trace conditions above;
  - a real low-end device shows input delay on load that traces to hydration;
  - a Next.js major release forces a rewrite of the static export, metadata, or
    share-card code anyway.

## Options considered

- **Stay on Next.js** (chosen).
- **Astro with React islands:** removes the Next.js runtime and the flight
  payload (about 60 KB gzip by chunk attribution, not prototyped), but React
  still loads on every page because the header is interactive everywhere.
- **Islands without React in the browser:** ships only application code, at the
  cost of rewriting the header menu, theme toggle, blog filter, table of
  contents, their tests, and every route file.
- **Trim within Next.js:** nothing material is available; the framework floor is
  fixed.

## Rationale

The measured cost is modest where it matters: content is in the HTML, LCP does
not wait for script, and a throttled post page blocks for 62 ms. The slowness
readers reported was in the phosphor field and is fixed
([ADR-020](./ADR-020-phosphor-field-budget.md)). A migration would rewrite 20
route files, metadata, fonts, share cards, the feed, the sitemap, robots, and
`llms.txt`, which readers never see, for a site with one published post. The
rule keeps the cost of leaving from growing.

## Consequences

- About 131 KB (gzip) of framework script per page and the duplicated flight
  payload remain as known costs.
- New interactive code follows the rule; existing React client components stay
  as they are.
- Not measured, and worth measuring before any revisit: hydration on a real
  low-end Android phone, and how much of a post page's script time is framework
  rather than application code.
