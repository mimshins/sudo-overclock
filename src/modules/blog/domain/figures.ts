/*
 * Interactive figure registry (ADR-023).
 *
 * The names a post's `figure` fence may use. Each name is a framework-free
 * custom element `soc-<name>`; the presentation layer maps every name to the
 * module that defines it, so a name without a module fails to type-check.
 */

const FIGURE_NAMES = ["token-bucket"] as const;

type FigureName = (typeof FIGURE_NAMES)[number];

const isFigureName = (value: unknown): value is FigureName =>
  FIGURE_NAMES.some(name => name === value);

export { FIGURE_NAMES, isFigureName };
export type { FigureName };
