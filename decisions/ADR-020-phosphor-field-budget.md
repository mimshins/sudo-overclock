# ADR-020 — Phosphor Field Performance Budget

- **Status:** Accepted
- **Date:** 2026-12-06
- **Topic:** performance, design
- **RFC:** none. A fix for a reported defect; the options are below. It amends
  ADR-015 (glass) and the `.noise` utility for touch devices only.

## Context

Readers reported that pages with the `PhosphorField` background ran badly on
phones, worst on older Android devices and on pages that scroll. Measured on the
static export in Chrome at a 390 × 844 viewport, DPR 2, with 6× CPU throttling:

- The canvas was `position: absolute; inset: 0` in `<main>`, so its bitmap and
  its dot count grew with the page. A 6800 px blog index gave a 780 × 13 342
  canvas (40 MB, twice: visible and offscreen layer) and about 150 000 dots.
  Every 50 ms the image field repainted all of them in one task: 147 ms per
  frame, 7 fps, the main thread saturated. A canvas that tall also exceeds the
  4096 px texture limit of older phone GPUs.
- The pop-in repainted the whole field on each of its 24 frames.
- The home loop stepped, composited, and repainted on every display frame (120
  per second on the test display), lit dots or not.
- Post cards, panels, tag chips, and soft buttons each carry
  `backdrop-filter: var(--glass-filter)` over the animating canvas, and
  `.noise::before` is a page-sized `mix-blend-mode: overlay` layer above it.
  Both are recomposited on every frame the field or the page moves.
- The background photo and the italic text face were preloaded at high priority
  on every page.

## Decision

- **Bound the canvas by the viewport.** The component renders a frame that spans
  `<main>` and, inside it, a `position: sticky` canvas `min(100%, 100lvh)` tall.
  The page scrolls over the backdrop. `lvh` keeps a mobile toolbar from resizing
  it.
- **Budget the paint work.** The image field's pop-in paints only the dots that
  appear that frame. A drift repaint spends at most 4 ms per frame on the
  offscreen layer and is shown once complete; after a repaint that took several
  frames the field rests as long as the repaint ran. If a repaint cannot finish
  in 12 frames the drift stops and the field stays still.
- **Cap the home loop** at 60 fps (30 fps for the touch swell) and skip the
  composite and lit-layer paint when nothing changed.
- **Start late.** The session starts after the document's `load` event; the
  background photo is preloaded with `fetchPriority: "low"`.
- **No blur or blend on touch devices.** Under
  `(hover: none) and (pointer: coarse)`, `--glass-filter` is `none` and the
  grain is composited without `mix-blend-mode`.
- **Preload only what every page needs.** The italic JetBrains Mono faces are
  declared separately with `preload: false`.

## Options considered

| Option                                    | Outcome                                                                                                                                      |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sticky viewport canvas + paint budget** | Chosen. Cost is constant in page length; the 2D renderer and its tests stay.                                                                 |
| Keep the page-sized canvas, cull to view  | Per-frame work becomes bounded, but memory and the texture-size limit still grow with the page.                                              |
| WebGL point renderer                      | Would move the drift to the GPU, but adds a second renderer, context-loss handling, and a 2D fallback for the same picture.                  |
| Static image on touch devices             | Cheapest, but removes the drift and the swell (ADR-019) from most visits; the frame budget already degrades to this on devices that need it. |

## Rationale

The defect was that cost scaled with page length; a viewport-bound backdrop
removes the scaling instead of tuning it. The budget makes the remaining cost a
fixed share of a frame on any device, and a device too slow for even that gets
the still field, which is what reduced motion already shows. The glass fills are
80–90% opaque and were specified to hold 4.5:1 over an unblurred field, so
dropping the blur costs little visually; the grain looks the same without the
blend on the page ground because the isolated `<main>` has no backdrop there.

## Consequences

- The background no longer scrolls with the page: content moves over a fixed
  picture, cover-fitted to the viewport rather than to the page.
- On the same 6800 px page the canvas is 780 × 1688 (5 MB per layer) and the
  page holds the display's frame rate; script time fell from 995 to about 200 ms
  per second under 6× throttling.
- On touch devices dots show through glass panels unblurred, and the grain on
  glass panels is slightly stronger than on desktop.
- GPU cost was reasoned from the compositing model, not measured on a phone; the
  CPU numbers come from desktop Chrome with throttling.
- `PhosphorField` now renders a wrapper (`phosphor-field-frame`) around the
  canvas, and `className` lands on the wrapper.
- New background effects follow the same rule: cost bounded by the viewport,
  never by the page.
