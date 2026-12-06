/*
 * Post covers — front matter shape and SVG validation (ADR-022).
 *
 * A cover is an agent-composed SVG inlined into the page. It is parsed (never
 * pattern-matched), checked against a closed palette and a list of forbidden
 * constructs, and reduced to its root's inner markup with every id namespaced
 * so several covers can share one document. Shared by the compiler and the
 * authoring preflight; pure over strings. The same validator serves post
 * diagrams (a free viewBox and a fixed class list), see `validateSvg`.
 */

import { Window, type Attr, type Element } from "happy-dom";

type CoverFrontmatter = {
  readonly src: string;
  readonly alt: string;
  readonly focus: number;
};

type CoverFrontmatterResult =
  | { readonly ok: true; readonly cover: CoverFrontmatter | null }
  | { readonly ok: false; readonly error: string };

type CoverSvgResult =
  | { readonly ok: true; readonly svg: string }
  | { readonly ok: false; readonly errors: readonly string[] };

type SvgResult =
  | { readonly ok: true; readonly svg: string; readonly viewBox: string }
  | { readonly ok: false; readonly errors: readonly string[] };

type SvgOptions = {
  /** What the file is called in messages: `cover` or `diagram`. */
  readonly label: string;
  /** Prepended to every id and every reference to one. */
  readonly prefix: string;
  /** The exact required viewBox, or `null` for any four numbers. */
  readonly viewBox: string | null;
  /** When set, `class` tokens must come from this set. */
  readonly classes?: ReadonlySet<string>;
};

const COVER_VIEW_BOX = "0 0 600 400";
const DEFAULT_FOCUS = 0.5;

const COVER_COLOR_TOKENS = [
  "phosphor",
  "on-phosphor",
  "foreground",
  "foreground-secondary",
  "foreground-tertiary",
  "background",
  "background-elevated",
  "background-raised",
  "background-tint",
] as const;

const FORBIDDEN_ELEMENTS = new Set([
  "script",
  "style",
  "foreignobject",
  "image",
  "a",
  "animate",
  "animatemotion",
  "animatetransform",
  "set",
]);

const COLOR_ATTRIBUTES = new Set([
  "fill",
  "stroke",
  "stop-color",
  "flood-color",
  "lighting-color",
  "color",
]);

const TOKEN_PATTERN = new RegExp(
  `^var\\(--color-(?:${COVER_COLOR_TOKENS.join("|")})\\)$`,
  "u",
);
const URL_REF_PATTERN = /^url\(#([^)\s]+)\)$/u;
const URL_IN_VALUE = /url\(\s*(?:#([^)\s]*)|[^)]*)\)/gu;

const VIEW_BOX_PATTERN = /^\s*(?:-?\d+(?:\.\d+)?[\s,]+){3}-?\d+(?:\.\d+)?\s*$/u;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readCoverFrontmatter = (value: unknown): CoverFrontmatterResult => {
  if (value === undefined || value === null) {
    return { ok: true, cover: null };
  }
  if (!isRecord(value)) {
    return {
      ok: false,
      error:
        "`cover` must be a mapping with `src`, `alt`, and optional `focus`.",
    };
  }

  const { src, alt, focus } = value;

  if (typeof src !== "string" || src.trim() === "") {
    return {
      ok: false,
      error: "`cover.src` is required: a path to an .svg file beside the post.",
    };
  }
  if (!src.trim().toLowerCase().endsWith(".svg")) {
    return {
      ok: false,
      error: `\`cover.src\` must be an .svg file: "${src}".`,
    };
  }
  if (typeof alt !== "string" || alt.trim() === "") {
    return {
      ok: false,
      error: "`cover.alt` is required and must be a non-empty string.",
    };
  }
  if (
    focus !== undefined &&
    (typeof focus !== "number" || !(focus >= 0 && focus <= 1))
  ) {
    return {
      ok: false,
      error: "`cover.focus` must be a number from 0 to 1.",
    };
  }

  return {
    ok: true,
    cover: {
      src: src.trim(),
      alt: alt.trim(),
      focus: focus ?? DEFAULT_FOCUS,
    },
  };
};

const checkAttribute = (
  element: Element,
  { name, value: rawValue }: Attr,
  ids: ReadonlySet<string>,
  { label, prefix, classes }: SvgOptions,
  errors: string[],
): void => {
  const value = rawValue ?? "";
  const tag = element.localName;
  const lower = name.toLowerCase();

  if (lower.startsWith("on")) {
    errors.push(`Forbidden event attribute ${name} on <${tag}>.`);
    return;
  }
  if (lower === "style") {
    errors.push(`Forbidden style attribute on <${tag}>.`);
    return;
  }
  if (lower === "href" || lower === "xlink:href") {
    if (value.startsWith("#") && ids.has(value.slice(1))) {
      element.setAttribute(name, `#${prefix}${value.slice(1)}`);
    } else {
      errors.push(
        `${name}="${value}" on <${tag}> must reference an id in the same ${label} (#id).`,
      );
    }
    return;
  }

  if (lower === "class" && classes !== undefined) {
    for (const token of value.split(/\s+/u).filter(Boolean)) {
      if (!classes.has(token)) {
        errors.push(
          `Class "${token}" on <${tag}> is not allowed; use: ${[...classes].join(", ")}.`,
        );
      }
    }
  }

  const trimmed = value.trim();
  if (
    COLOR_ATTRIBUTES.has(lower) &&
    trimmed !== "none" &&
    trimmed !== "currentColor" &&
    !TOKEN_PATTERN.test(trimmed) &&
    !URL_REF_PATTERN.test(trimmed)
  ) {
    errors.push(
      `Off-palette ${name}="${value}" on <${tag}>; use none, currentColor, url(#id), or var(--color-…) from: ${COVER_COLOR_TOKENS.join(", ")}.`,
    );
  }

  if (value.includes("url(")) {
    element.setAttribute(
      name,
      value.replace(URL_IN_VALUE, (match, id: string | undefined) => {
        if (id !== undefined && ids.has(id)) {
          return `url(#${prefix}${id})`;
        }
        errors.push(
          `${name}="${value}" on <${tag}> references ${id === undefined ? "an external URL" : `missing id "${id}"`}.`,
        );
        return match;
      }),
    );
  }
};

const validateSvg = (source: string, options: SvgOptions): SvgResult => {
  const { label, prefix, viewBox } = options;
  const window = new Window();
  const errors: string[] = [];

  try {
    const doc = new window.DOMParser().parseFromString(source, "image/svg+xml");
    const root = doc.documentElement;

    if (
      doc.querySelector("parsererror") !== null ||
      root.localName.toLowerCase() !== "svg"
    ) {
      return {
        ok: false,
        errors: [
          `${label.replace(/^./u, c => c.toUpperCase())} is not well-formed XML with an <svg> root element.`,
        ],
      };
    }

    const rootViewBox = root.getAttribute("viewBox")?.trim() ?? "";
    if (
      viewBox === null
        ? !VIEW_BOX_PATTERN.test(rootViewBox)
        : rootViewBox !== viewBox
    ) {
      errors.push(
        viewBox === null
          ? `Root <svg> must have a viewBox of four numbers (found ${JSON.stringify(root.getAttribute("viewBox"))}).`
          : `Root <svg> must have viewBox="${viewBox}" (found ${JSON.stringify(root.getAttribute("viewBox"))}).`,
      );
    }

    const elements = [...doc.querySelectorAll("*")];
    const ids = new Set(
      elements.flatMap(element => {
        const id = element.getAttribute("id");
        return id === null ? [] : [id];
      }),
    );

    for (const element of elements) {
      if (FORBIDDEN_ELEMENTS.has(element.localName.toLowerCase())) {
        errors.push(`Forbidden element <${element.localName}>.`);
      }
      for (const attribute of Array.from(element.attributes)) {
        checkAttribute(element, attribute, ids, options, errors);
      }
    }

    for (const element of elements) {
      const id = element.getAttribute("id");
      if (id !== null) {
        element.setAttribute("id", `${prefix}${id}`);
      }
    }

    return errors.length > 0
      ? { ok: false, errors }
      : { ok: true, svg: root.innerHTML.trim(), viewBox: rootViewBox };
  } finally {
    void window.happyDOM.close();
  }
};

const validateCoverSvg = (source: string, slug: string): CoverSvgResult =>
  validateSvg(source, {
    label: "cover",
    prefix: `cover-${slug}-`,
    viewBox: COVER_VIEW_BOX,
  });

export {
  COVER_COLOR_TOKENS,
  COVER_VIEW_BOX,
  readCoverFrontmatter,
  validateCoverSvg,
  validateSvg,
};
export type {
  CoverFrontmatter,
  CoverFrontmatterResult,
  CoverSvgResult,
  SvgOptions,
  SvgResult,
};
