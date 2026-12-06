---
description:
  How markdown becomes pages and where generated output lands. Read before
  touching the compiler, authoring CLI, or post assets.
last-verified: 2026-12-06
---

# Content pipeline (agent context)

Contract:
[`docs/architecture.md#content-pipeline`](../../docs/architecture.md#content-pipeline)
and [`docs/authoring.md`](../../docs/authoring.md). Orientation:

- `pnpm compile` (`scripts/compile.ts` → `infrastructure/compiler/compile.ts`)
  wipes and regenerates `public/posts/` and `content/compiled/` on every run.
  `pnpm build` and `check:lint:oxlint` depend on it through wireit, which skips
  it when inputs are unchanged (`package.json` → `wireit`).
- Type-aware `oxlint` imports the compiled module, so lint needs a prior compile
  (CI compiles first).
- Covers: optional `cover` front matter (`src`, `alt`, `focus`) is validated by
  `infrastructure/cover.ts` (happy-dom parse, palette lock, id namespacing),
  shared by the compiler and `author:preflight`, and stored inline as
  `CompiledPost.cover`. Drafts keep the SVG in `assets/`. Compile inputs live in
  `package.json` → `wireit.compile.files`, which globs the blog module's
  `domain/**` and `infrastructure/**` (minus `authoring/` and tests), so a new
  compiler-side file there is covered
  ([ADR-022](../../decisions/ADR-022-phosphor-collage-covers.md)).
- Figures: the `chart` / `diagram` / `figure` fences are YAML, validated and
  rendered by `compiler/figures.ts` and its `fence-*.ts` renderers (also called
  by preflight) and swapped in as raw hast nodes before Shiki; diagrams reuse
  `cover.ts#validateSvg` with a free viewBox and a fixed class list. Figure
  names live in `domain/figures.ts`; each interactive figure is a custom element
  in `presentation/figures/`, loaded by `PostFigures` on demand. Styling hooks:
  `data-chart`, `data-diagram`, `data-figure`. The compiler imports the domain
  registry, so it is a compile input
  ([ADR-023](../../decisions/ADR-023-post-figure-kit.md)).
- Image encoding (sharp) dominates compile time.
- Authoring CLI: `infrastructure/authoring/` behind `scripts/author/*.ts`;
  templates in `infrastructure/authoring/templates/`.
- Troubleshooting lives in [`docs/runbook.md`](../../docs/runbook.md).
