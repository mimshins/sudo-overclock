# ADR-021 — Brand Mark: A Prompt at Speed

- **Status:** Accepted
- **Date:** 2026-12-06
- **Topic:** design, brand
- **RFC:** none. The author chose the mark directly in a design review of two
  prototypes, waiving the RFC step; the options are below. It amends the
  brand-mark and favicon paragraphs of [ADR-007](./ADR-007-display-typeface.md);
  the display typeface decision there stands.

## Context

The site had no drawn mark. The header brand was the typed lockup
`> sudo-overclock`, the favicon an `s` monogram with a block cursor, and the
README lockup a chip icon beside the wordmark: three unrelated drawings. The
author asked for a logo.

## Decision

- One mark, drawn on the favicon's 16-unit grid: a pixel chevron, a cursor block
  three cells wide, and two one-cell trail bars behind the cursor at 55% and 25%
  opacity. It reads as a prompt whose cursor is moving: "overclock". The drawing
  fills 14 × 9 cells.
- It is used in three places, from the same geometry: the header (`BrandMark` in
  `src/app/brand-mark.tsx`, in `--color-phosphor`, before the typed wordmark),
  the favicon (`src/app/icon.svg`, on the dark tile, rasterized to
  `src/app/apple-icon.png` by `pnpm brand:icons`), and the README lockup
  (`soc-assembled-logo.svg`, scaled so one cell equals one pixel of the
  wordmark).
- In the header the cursor arrives once on load: it is lit at the far trail bar,
  then the near one, then in place, in two steps of `--duration-slow`. It never
  loops, and reduced motion shows the resting mark.
- The wordmark stays typed in the display face.

## Options considered

- **A — prompt at speed** (chosen).
- **B and C** — two other marks in the first prototype: the author picked A.
- **Keep the typed `>`** — no drawing to maintain, but nothing to use where text
  cannot go (favicon, avatars), which is how three drawings appeared.

## Rationale

The mark is the site's own vocabulary (a prompt, a cursor, the pixel grid, one
accent) rather than an illustration, so it needs no new color, shape, or
typeface. A first drawing used 7 of the 16 rows and vanished at favicon size;
this one was redrawn to fill the tile and approved at 16, 32, and 64 px.

## Consequences

- The geometry lives in three files (`brand-mark.tsx`, `icon.svg`,
  `soc-assembled-logo.svg`). Change all three together, then run
  `pnpm brand:icons`.
- The header mark is 18 px tall (`--size-brand-mark`): 2 px cells. Other sizes
  must keep whole-pixel cells or the rows blur.
- The share cards still set the wordmark alone; they do not carry the mark.
