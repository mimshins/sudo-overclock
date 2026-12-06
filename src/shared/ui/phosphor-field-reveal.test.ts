import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { IMAGE_STYLE, createDotField } from "./phosphor-field-core.ts";
import { REVEAL_FRAMES, StaticAnimator } from "./phosphor-field-reveal.ts";

const noop = (): void => undefined;

let frames: FrameRequestCallback[] = [];

const runFrame = (time: number): void => {
  const pending = frames;
  frames = [];
  for (const frame of pending) frame(time);
};

const field = createDotField(64, 64, IMAGE_STYLE, null)!;
const drawable = field.active.filter(
  (active, index) => active === 1 && field.blocked[index] === 0,
).length;

const animate = (reveal: boolean, target = field) => {
  const fillRect = vi.fn<() => void>();
  const onPaint = vi.fn<() => void>();
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only the calls the animator makes are stubbed; node has no 2D context
  const context = {
    clearRect: noop,
    fillRect,
    fillStyle: "",
    globalAlpha: 1,
  } as unknown as CanvasRenderingContext2D;

  new StaticAnimator({
    context,
    field: target,
    width: 64,
    height: 64,
    base: [140, 140, 140],
    reveal,
    onPaint,
  }).start();

  return { fillRect, onPaint };
};

beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => {
    frames.push(frame);
    return frames.length;
  });
  vi.stubGlobal("cancelAnimationFrame", noop);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("StaticAnimator", () => {
  it("pops in only the new dots each frame", () => {
    const { fillRect } = animate(true);
    const perFrame = Math.ceil(drawable / REVEAL_FRAMES);

    expect(fillRect).not.toHaveBeenCalled();
    runFrame(16);
    expect(fillRect).toHaveBeenCalledTimes(perFrame);
    runFrame(32);
    expect(fillRect).toHaveBeenCalledTimes(perFrame * 2);
  });

  it("spreads a drift repaint that overruns the frame budget, then rests", () => {
    let clock = 0;
    vi.spyOn(performance, "now").mockImplementation(() => (clock += 5));
    const { fillRect, onPaint } = animate(false);

    expect(onPaint).toHaveBeenCalledOnce();
    expect(fillRect).toHaveBeenCalledTimes(drawable);

    for (const time of [1000, 1016, 1032]) {
      runFrame(time);
      expect(onPaint).toHaveBeenCalledOnce();
    }
    runFrame(1048);
    expect(onPaint).toHaveBeenCalledTimes(2);
    expect(fillRect).toHaveBeenCalledTimes(drawable * 2);

    runFrame(1064);
    expect(fillRect).toHaveBeenCalledTimes(drawable * 2);
  });

  it("stops drifting on a device that cannot finish a repaint in time", () => {
    let clock = 0;
    vi.spyOn(performance, "now").mockImplementation(() => (clock += 5));
    const { onPaint } = animate(
      false,
      createDotField(16, 256, IMAGE_STYLE, null)!,
    );

    for (let time = 1000; frames.length > 0 && time < 3000; time += 16) {
      runFrame(time);
    }

    expect(frames).toHaveLength(0);
    expect(onPaint).toHaveBeenCalledOnce();
  });
});
