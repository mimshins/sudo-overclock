/*
 * Shared ground for the figure kit's fences (ADR-023): the fence kinds, the
 * context a fence renders in, YAML spec reading, field checks that fail with
 * the post, fence, and field named, and HTML escaping.
 */

import { parse } from "yaml";

const FENCE_KINDS = ["chart", "diagram", "figure"] as const;

type FenceKind = (typeof FENCE_KINDS)[number];

type FigureContext = {
  readonly slug: string;
  /** 1-based position of this fence among the post's fences of its kind. */
  readonly index: number;
  /** Reads an SVG named by a diagram's `src`; rejects when it is missing. */
  readonly readSvg: (src: string) => Promise<string>;
};

type Spec = Readonly<Record<string, unknown>>;

const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

type Fail = (field: string, message: string) => never;

const createFail =
  (slug: string, kind: FenceKind): Fail =>
  (field, message) => {
    throw new Error(`Post "${slug}": ${kind} fence, \`${field}\`: ${message}`);
  };

const isSpec = (value: unknown): value is Spec =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readSpec = (body: string, kind: FenceKind, fail: Fail): Spec => {
  let value: unknown;
  try {
    value = parse(body);
  } catch (error) {
    return fail("yaml", error instanceof Error ? error.message : String(error));
  }
  if (!isSpec(value)) {
    return fail("yaml", `a ${kind} fence must be a YAML mapping.`);
  }
  return value;
};

const requireString = (spec: Spec, field: string, fail: Fail): string => {
  const value = spec[field];
  return typeof value === "string" && value.trim() !== ""
    ? value.trim()
    : fail(field, "required, a non-empty string.");
};

const optionalString = (
  spec: Spec,
  field: string,
  fail: Fail,
): string | undefined => {
  const value = spec[field];
  if (value === undefined) return undefined;
  return typeof value === "string" && value.trim() !== ""
    ? value.trim()
    : fail(field, "must be a non-empty string.");
};

const rejectUnknown = (
  spec: Spec,
  known: readonly string[],
  fail: Fail,
): void => {
  for (const key of Object.keys(spec)) {
    if (!known.includes(key)) {
      fail(key, `unknown field; known fields: ${known.join(", ")}.`);
    }
  }
};

const captionHtml = (caption: string | undefined): string =>
  caption === undefined
    ? ""
    : `<figcaption>${escapeHtml(caption)}</figcaption>`;

export {
  FENCE_KINDS,
  captionHtml,
  createFail,
  escapeHtml,
  optionalString,
  readSpec,
  rejectUnknown,
  requireString,
};
export type { Fail, FenceKind, FigureContext, Spec };
