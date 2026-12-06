/*
 * PhosphorField reveal — random pop-in plus drifting motion for the static
 * photo field (blog page).
 *
 * Dots appear in a shuffled (random) order over a few frames instead of a
 * row-scan, then keep roaming/wiggling like the home page by redrawing the
 * neutral layer at a low cadence so each dot's wave offset moves.
 *
 * The photo field is dense, so neither phase may repaint it whole in one
 * frame: the pop-in paints only the dots that appear that frame, and a drift
 * repaint spends a few milliseconds per frame on the offscreen layer and shows
 * it once complete. A slower device drifts at a lower cadence, and one that
 * cannot finish a repaint within `MAX_PASS_FRAMES` stops drifting and keeps
 * the still field: a field that twitches once a second is worse than none.
 */

import type { DotField, Rgb } from "@repo/shared/ui/phosphor-field-core";
import {
  renderNeutralDots,
  renderNeutralRows,
} from "@repo/shared/ui/phosphor-field-render";

const REFRESH_INTERVAL_MS = 50;
const REVEAL_FRAMES = 24;
const FRAME_BUDGET_MS = 4;
const ROWS_PER_SLICE = 4;
const MAX_PASS_FRAMES = 12;

export type RevealState = {
  /** 1 once a dot has popped in. */
  readonly mask: Uint8Array;
  /** Shuffled indices of the dots to reveal. */
  readonly order: Uint32Array;
  readonly total: number;
  index: number;
};

/** Shuffle every drawable (active, unblocked) dot into a reveal order. */
const createRandomReveal = (
  count: number,
  active: Uint8Array,
  blocked: Uint8Array,
): RevealState | null => {
  const order: number[] = [];
  for (let i = 0; i < count; i += 1) {
    if (active[i] === 1 && blocked[i] === 0) order.push(i);
  }
  if (order.length === 0) return null;

  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = order[i]!;
    order[i] = order[j]!;
    order[j] = tmp;
  }

  return {
    mask: new Uint8Array(count),
    order: Uint32Array.from(order),
    total: order.length,
    index: 0,
  };
};

/** Mark the next `budget` shuffled dots as revealed. */
const revealStep = (state: RevealState, budget: number): void => {
  const end = Math.min(state.total, state.index + budget);
  for (; state.index < end; state.index += 1) {
    state.mask[state.order[state.index]!] = 1;
  }
};

type StaticAnimatorOptions = {
  readonly context: CanvasRenderingContext2D;
  readonly field: DotField;
  readonly width: number;
  readonly height: number;
  readonly base: Rgb;
  /** Pop the dots in at random; otherwise they show at once. */
  readonly reveal: boolean;
  /** Called after each repaint so the caller can blit the base layer. */
  readonly onPaint: () => void;
};

/** Runs the random pop-in and then the perpetual drift of the static field. */
class StaticAnimator {
  private readonly context: CanvasRenderingContext2D;
  private readonly field: DotField;
  private readonly width: number;
  private readonly height: number;
  private readonly base: Rgb;
  private readonly onPaint: () => void;
  private readonly reveal: RevealState | null;
  private frame = 0;
  private revealTime = 0;
  /** Next row of the drift repaint in flight; -1 between repaints. */
  private passRow = -1;
  private passTime = 0;
  private passFrames = 0;
  private nextPassAt = 0;

  constructor(options: StaticAnimatorOptions) {
    const { context, field, width, height, base, reveal, onPaint } = options;
    this.context = context;
    this.field = field;
    this.width = width;
    this.height = height;
    this.base = base;
    this.onPaint = onPaint;
    this.reveal = reveal
      ? createRandomReveal(field.state.length, field.active, field.blocked)
      : null;
  }

  start(): void {
    const now = performance.now();
    this.revealTime = now;
    this.context.clearRect(0, 0, this.width, this.height);
    if (this.reveal === null) this.paintRows(now, 0, this.field.rows);
    this.onPaint();
    this.frame = requestAnimationFrame(this.tick);
  }

  stop(): void {
    if (this.frame !== 0) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private paintRows(time: number, rowStart: number, rowEnd: number): void {
    renderNeutralRows(
      this.context,
      this.field,
      time,
      false,
      this.base,
      rowStart,
      rowEnd,
    );
  }

  private popIn(reveal: RevealState): void {
    const from = reveal.index;
    revealStep(reveal, Math.max(1, Math.ceil(reveal.total / REVEAL_FRAMES)));
    renderNeutralDots(
      this.context,
      this.field,
      this.revealTime,
      this.base,
      reveal.order,
      from,
      reveal.index,
    );
    this.onPaint();
  }

  /** Advance the drift by one frame; false once the device cannot keep up. */
  private drift(now: number): boolean {
    const { rows } = this.field;

    if (this.passRow < 0) {
      if (now < this.nextPassAt) return true;
      this.passRow = 0;
      this.passTime = now;
      this.passFrames = 0;
      this.context.clearRect(0, 0, this.width, this.height);
    }

    const deadline = performance.now() + FRAME_BUDGET_MS;
    do {
      const end = Math.min(rows, this.passRow + ROWS_PER_SLICE);
      this.paintRows(this.passTime, this.passRow, end);
      this.passRow = end;
    } while (this.passRow < rows && performance.now() < deadline);

    if (this.passRow < rows) {
      this.passFrames += 1;
      return this.passFrames < MAX_PASS_FRAMES;
    }

    this.passRow = -1;
    this.onPaint();
    /* A repaint that took several frames rests as long as it ran, so a slow
       device spends at most half its frames on the field. */
    this.nextPassAt = now + Math.max(REFRESH_INTERVAL_MS, now - this.passTime);
    return true;
  }

  private readonly tick = (now: number): void => {
    const reveal = this.reveal;
    let more = true;

    if (reveal !== null && reveal.index < reveal.total) this.popIn(reveal);
    else more = this.field.wobble > 0 && this.drift(now);

    this.frame = more ? requestAnimationFrame(this.tick) : 0;
  };
}

export { REVEAL_FRAMES, StaticAnimator, createRandomReveal, revealStep };
