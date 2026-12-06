---
name: cover-art
description: Use when a post needs a cover. Composes a phosphor collage SVG derived from the article's own mechanism, writes its alt text, runs preflight, and hands it to the author for approval. Never publishes.
---

# cover-art

## Prerequisites

- A draft at `src/modules/blog/content/drafts/<slug>/` with its `post.md` past
  the outline gate, so the mechanism is known. No mechanism, no cover yet.
- Style and decision:
  [`docs/imagery.md`](../../../docs/imagery.md#post-covers-phosphor-collage),
  [ADR-022](../../../decisions/ADR-022-phosphor-collage-covers.md). Front matter
  contract: [`docs/authoring.md#cover`](../../../docs/authoring.md#cover).

## Post diagrams

The same skill draws a post's `diagram` SVG under the same palette lock and
validator, with a free `viewBox`, at most about eight nodes, and only the class
list `node`, `hot`, `edge`, `dashed`, `head`, `label`, `packet`
([`docs/imagery.md#diagrams`](../../../docs/imagery.md#diagrams)). No derivation
row; the diagram is the post's own structure or flow.

## Workflow

1. **Read the draft** (`post.md`, `brief.md`, its main figure or first diagram).
2. **Fill a derivation row** and show it before drawing:

   | post | mechanism | silhouette | artifacts from the text | lit |
   | ---- | --------- | ---------- | ----------------------- | --- |

   Apply the six rules:
   1. **Mechanism.** Name what the post explains as one noun and one verb, from
      its main figure or first diagram: _a bucket draining_, _a window sliding_,
      _a ring re-dividing_.
   2. **Silhouette.** The mechanism's own shape sets the composition: a column
      and a stream, a band and a frame, a circle and a wedge. There is no
      template to fill.
   3. **Artifacts.** Two or three things lifted from the text: a number, a term,
      a status code. They are the only words on the cover, and the count in the
      picture matches the count in the post.
   4. **One lit thing.** Phosphor marks the single part the post is about. Every
      other shape is paper and neutral ink.
   5. **Swap test.** Put the cover on a different post. If it still works, it is
      decoration: redo it.
   6. **Shelf test.** Lay it beside the covers of the last six posts. Two sharing
      a silhouette means one is redrawn.

3. **Compose** `assets/cover.svg` on a 600 × 400 canvas from the shared
   materials only:
   - cut or torn **paper polygons** (`<polygon>` filled with a background token);
   - a **halftone dot** `<pattern>` (a circle in phosphor, or neutral for the
     unlit);
   - a **grid-paper** `<pattern>` (thin foreground-tertiary lines);
   - **pixel squares** (`<rect>`, hard edges, optionally rotated);
   - **one hand-drawn line** (a single stroked `<path>`, round caps);
   - **label strips** (a rotated phosphor `<rect>` with `on-phosphor` text, 11 px
     mono), carrying the artifacts.

   Text takes its typeface from the page (the component sets the mono face), so
   do not set `font-family`. Open with a full-bleed `<rect>` in
   `var(--color-background-elevated)`.

4. **Write the alt text** (front matter `cover.alt`): describe what the picture
   shows and how it maps to the mechanism, in one or two sentences, with no
   "image of" or "picture of". It must stand alone for a screen-reader user,
   because text drawn inside the SVG is not announced as content.
5. **Set `focus`** (0 to 1): the horizontal position of the one lit thing. Post
   cards crop the cover to a 4:3 window of 533.3 of the 600 width, slid to this
   point (0 shows the left edge, 1 the right); keep every artifact inside the
   window at your chosen focus. Omit it for 0.5.
6. **Add the front matter block** from `docs/authoring.md#cover`, then run
   `pnpm author:preflight <slug>` and fix every cover error.
7. **Show the author** the derivation row, the SVG, and the alt text. Do not
   publish; `pnpm author:publish` is the author's.

## Constraints

The validator (`src/modules/blog/infrastructure/cover.ts`, run by the compiler
and by preflight) enforces:

- Root `<svg>` with `viewBox="0 0 600 400"`; well-formed XML.
- Forbidden: `<script>`, `<style>`, `<foreignObject>`, `<image>`, `<a>`, SMIL
  animation (`<animate>`, `<animateMotion>`, `<animateTransform>`, `<set>`), any
  `on*` attribute, any `style` attribute, any `href` / `xlink:href` that is not a
  `#id` reference to an element in the same cover.
- Every `fill`, `stroke`, `stop-color`, `flood-color` (also `lighting-color`,
  `color`) is `none`, `currentColor`, `url(#id)`, or `var(--color-…)` naming one
  of: `phosphor`, `on-phosphor`, `foreground`, `foreground-secondary`,
  `foreground-tertiary`, `background`, `background-elevated`,
  `background-raised`, `background-tint`. Hex, rgb, and named colors are errors.
- Write plain ids (`h`, `grid`); the compiler renames them to
  `cover-<slug>-<id>` and rewrites `url(#…)` and `href="#…"`.
- One lit thing: phosphor appears on a single idea. Opacity and strokes are fine;
  no gradients between hues, no drop shadows, no second accent.
- Weigh a few KB. Never edit `content/raw/`, `content/compiled/`, or `public/`.

## Useful commands

```sh
pnpm author:preflight <slug>  # validates the cover with the compiler's validator
pnpm compile                  # after publish, regenerates compiled content
```

## Expected output

`assets/cover.svg`, the `cover` front matter block, the derivation row, and the
alt text, presented to the author for approval.

## Examples

Three covers the author approved, each from a different mechanism. Read them
for how the materials are used, not as layouts to copy (rule 2):
[`token-bucket.svg`](./examples/token-bucket.svg) (a bucket draining: column +
stream), [`context-window.svg`](./examples/context-window.svg) (a window
sliding: band + frame), [`hash-ring.svg`](./examples/hash-ring.svg) (a ring
re-dividing: circle + wedge).

## References

- [`docs/imagery.md`](../../../docs/imagery.md),
  [`docs/authoring.md`](../../../docs/authoring.md#cover),
  [ADR-022](../../../decisions/ADR-022-phosphor-collage-covers.md),
  [illustrator agent](../../agents/illustrator.md)
