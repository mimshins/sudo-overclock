/*
 * The `diagram` fence (ADR-023): an SVG beside the post, validated like a
 * cover (palette lock, forbidden constructs, namespaced ids) and limited to
 * the class list the post styles know.
 */

import { validateSvg } from "../cover.ts";
import {
  captionHtml,
  escapeHtml,
  optionalString,
  rejectUnknown,
  requireString,
  type Fail,
  type FigureContext,
  type Spec,
} from "./fence-spec.ts";

const DIAGRAM_CLASSES: ReadonlySet<string> = new Set([
  "node",
  "hot",
  "edge",
  "dashed",
  "head",
  "label",
  "packet",
]);

const renderDiagram = async (
  spec: Spec,
  context: FigureContext,
  fail: Fail,
): Promise<string> => {
  rejectUnknown(spec, ["src", "alt", "caption"], fail);

  const src = requireString(spec, "src", fail);
  if (!src.toLowerCase().endsWith(".svg")) {
    fail("src", `must be an .svg file beside the post: "${src}".`);
  }
  const alt = requireString(spec, "alt", fail);
  const caption = optionalString(spec, "caption", fail);

  let source: string;
  try {
    source = await context.readSvg(src);
  } catch {
    return fail("src", `not found: ${src}.`);
  }

  const result = validateSvg(source, {
    label: "diagram",
    prefix: `diagram-${context.slug}-${context.index}-`,
    viewBox: null,
    classes: DIAGRAM_CLASSES,
  });
  if (!result.ok) {
    return fail(
      "src",
      `invalid diagram ${src}:\n  ${result.errors.join("\n  ")}`,
    );
  }

  return `<figure data-diagram><svg role="img" aria-label="${escapeHtml(alt)}" viewBox="${escapeHtml(result.viewBox)}">${result.svg}</svg>${captionHtml(caption)}</figure>`;
};

export { renderDiagram };
