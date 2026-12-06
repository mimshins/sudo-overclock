import { cx } from "@repo/shared/lib/cx";

import styles from "./glyph.module.css";

const GRID = 5;

const GLYPHS = {
  arrow: ["..#..", "...#.", "#####", "...#.", "..#.."],
  block: ["#####", "#####", "#####", "#####", "#####"],
  dot: [".....", ".###.", ".###.", ".###.", "....."],
  external: [".####", "...##", "..#.#", ".#..#", "#...."],
  ring: [".###.", "#...#", "#...#", "#...#", ".###."],
} as const satisfies Record<string, readonly string[]>;

type GlyphName = keyof typeof GLYPHS;

type GlyphProps = {
  readonly name: GlyphName;
  readonly className?: string;
};

const glyphPath = (rows: readonly string[]): string =>
  rows
    .flatMap((row, y) =>
      Array.from(row, (cell, x) => (cell === "#" ? `M${x} ${y}h1v1h-1z` : "")),
    )
    .join("");

const Glyph = ({ name, className }: GlyphProps) => (
  <svg
    className={cx(styles.glyph, className)}
    viewBox={`0 0 ${GRID} ${GRID}`}
    aria-hidden="true"
    focusable="false"
    data-slot="glyph"
  >
    <path d={glyphPath(GLYPHS[name])} />
  </svg>
);

export type { GlyphName, GlyphProps };
export { Glyph };
