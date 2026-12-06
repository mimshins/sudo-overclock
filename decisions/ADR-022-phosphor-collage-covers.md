# ADR-022 — Phosphor collage covers

- **Status:** Accepted
- **Date:** 2026-12-06
- **Topic:** blog content pipeline, imagery
- **RFC:** — (waived by the author in a design review; see below)

## Context

Posts had no cover. The author wanted one that comes from each article rather
than a shuffled set of ingredients, follows the light and dark themes, and
cannot drift off the design system's palette.

## Decision

Post covers are agent-composed **inline SVG in the phosphor collage style** (cut
paper, halftone, grid paper, pixel squares, one drawn line, label strips on a
600 × 400 canvas), **palette-locked to semantic tokens and validated at compile
time**. A post declares an optional `cover` front matter block (`src`, `alt`,
`focus`); the compiler validates the SVG, namespaces its ids, and stores the
inner markup as `cover: { svg, alt, focus }`. The validator is shared with
`author:preflight`. The cover-art skill and the illustrator agent produce
covers; the author approves and publishes.

The author chose this directly in a design review of two prototypes, waiving the
RFC step.

## Options considered

- **Generated raster images from an image model** — rejected: drifts
  off-palette, is not theme-aware, and is heavier.
- **SVG referenced through `<img>`** — rejected: cannot follow the site theme
  toggle, since an image document does not see the page's CSS custom properties.
- **Inline SVG** — chosen.

## Rationale

Inline SVG resolves `var(--color-…)` against the page, so covers follow the
theme and stay crisp at any size. A closed token allow-list and a
forbidden-construct list make "cannot drift off-palette" and "cannot run script"
properties the compiler enforces rather than review habits.

## Consequences

- Each cover inflates the post's HTML by a few KB.
- Text drawn in a cover is not selectable-as-content; its meaning is conveyed
  through `alt`, which is required.
- Ids are renamed `cover-<slug>-<id>` so several covers can share a page.
- Share cards (Open Graph) do not use covers yet.
- The validator parses with `happy-dom`, already a dev dependency; no new
  dependency. A new compiler-side file must be listed in `wireit.compile.files`.
