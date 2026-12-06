# ADR-023 — Post figure kit

- **Status:** Accepted
- **Date:** 2026-12-06
- **Topic:** blog content pipeline, imagery
- **RFC:** — (waived by the author in a design review of the prototype; see
  below)

## Context

Posts could hold prose, code, and images. Explaining a system needs more:
quantities compared, flows drawn, and mechanisms the reader can operate. The
figures had to follow the phosphor identity and both themes, work without
JavaScript, and print.

## Decision

Three fenced blocks, each YAML, compiled at build time into a `<figure>`:

- `chart` (`bar`, `line`, single series): rendered by the compiler as an HTML
  table (bar, with an `aria-hidden` block-meter cell) or an inline SVG plus a
  data table (line). No chart library.
- `diagram`: a hand- or agent-drawn SVG beside the post, validated by the cover
  validator generalised to a free `viewBox` and a fixed class list, ids
  namespaced per post and diagram.
- `figure`: an interactive figure, a framework-free custom element
  (`soc-<name>`) from a registry of names in the domain layer. The compiler
  emits the fallback text and a reading guide; the element is imported on demand
  when it nears the viewport. The first is `token-bucket`.

Captions are numbered "Figure N." by a CSS counter. The compiler's figure stage
is the only source of raw nodes in the pipeline; raw HTML in markdown is still
dropped. The author approved the figure model in a design review of the
prototype and asked for it to be built, so the RFC step is waived.

## Options considered

- **Mermaid in the browser.** Rejected: a large runtime dependency and
  client-side layout for mostly static pictures.
- **React components hydrated per figure.** Rejected: ties figures to the
  framework and ships them through the page bundle.
- **A charting library.** Rejected: a dependency for two chart types.
- **Build-time fences with custom elements (chosen).** No new dependency; static
  output that reads without JavaScript and prints.

## Rationale

Most figures are static, so they are rendered to markup at build time and cost
the reader nothing. Interactive ones are small, self-contained, and load only on
pages that use them. The validator that keeps covers on-palette keeps diagrams
there too.

## Consequences

- Charts are single-series only.
- Diagrams are drawn by hand or by an agent, not laid out automatically.
- Each interactive figure is code that needs a test, a registry entry, and a
  loader entry.
- Figure markup depends on the `data-chart`, `data-diagram`, and `data-figure`
  hooks; the print stylesheet and tests rely on them.
- The compiler now imports `domain/figures.ts`, so that file is a compile input
  in `wireit.compile.files`.
- No new dependency: YAML is parsed with `yaml`, SVG with `happy-dom`.
