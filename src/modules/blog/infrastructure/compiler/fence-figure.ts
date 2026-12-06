/*
 * The `figure` fence (ADR-023): an interactive figure from the registry,
 * emitted as its custom element around a static fallback, with a guide. Extra
 * scalar keys become attributes on the element.
 */

import { FIGURE_NAMES, isFigureName } from "../../domain/figures.ts";
import {
  captionHtml,
  escapeHtml,
  optionalString,
  requireString,
  type Fail,
  type Spec,
} from "./fence-spec.ts";

const ATTRIBUTE_NAME = /^[a-z][a-z0-9-]*$/u;
const RESERVED_ATTRIBUTES = new Set(["name", "alt", "guide", "caption"]);

const renderFigure = (spec: Spec, fail: Fail): string => {
  const name = spec["name"];
  if (!isFigureName(name)) {
    return fail(
      "name",
      `unknown figure ${JSON.stringify(name)}; known figures: ${FIGURE_NAMES.join(", ")}.`,
    );
  }
  const alt = requireString(spec, "alt", fail);
  const guide = spec["guide"];
  if (
    !Array.isArray(guide) ||
    guide.length < 2 ||
    !guide.every(
      (item): item is string => typeof item === "string" && item.trim() !== "",
    )
  ) {
    return fail(
      "guide",
      "required, a list of at least two non-empty strings: what to do and what to notice.",
    );
  }
  const caption = optionalString(spec, "caption", fail);

  const attributes = Object.entries(spec)
    .filter(([key]) => !RESERVED_ATTRIBUTES.has(key))
    .map(([key, value]) => {
      if (
        !ATTRIBUTE_NAME.test(key) ||
        key.startsWith("on") ||
        key === "style"
      ) {
        fail(
          key,
          "not a valid attribute name (lowercase, digits, dashes; no on*, no style).",
        );
      }
      if (
        typeof value !== "string" &&
        typeof value !== "number" &&
        typeof value !== "boolean"
      ) {
        fail(key, "attributes must be a string, number, or boolean.");
      }
      return ` ${key}="${escapeHtml(String(value))}"`;
    })
    .join("");

  const items = guide.map(item => `<li>${escapeHtml(item)}</li>`).join("");
  const tag = `soc-${name}`;

  return `<figure data-figure="${name}"><${tag}${attributes}><p data-slot="figure-fallback">${escapeHtml(alt)}</p></${tag}><ol data-slot="figure-guide">${items}</ol>${captionHtml(caption)}</figure>`;
};

export { renderFigure };
