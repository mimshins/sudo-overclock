/*
 * The figure kit (ADR-023): the `chart`, `diagram`, and `figure` fences.
 *
 * Each fenced block is YAML. `renderFence` validates it and returns the
 * `<figure>` markup; `rehypeFigures` swaps every such block in the hast tree
 * for a `raw` node holding that markup. Raw nodes can only come from here —
 * the pipeline still drops raw HTML written in the markdown itself — so the
 * inline `--chart-fill` property is the only style a post can produce.
 * Shared by the compiler and the authoring preflight.
 */

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

import { renderChart } from "./fence-chart.ts";
import { renderDiagram } from "./fence-diagram.ts";
import { renderFigure } from "./fence-figure.ts";
import {
  FENCE_KINDS,
  createFail,
  readSpec,
  type FenceKind,
  type FigureContext,
} from "./fence-spec.ts";

const isFenceKind = (value: string | undefined): value is FenceKind =>
  FENCE_KINDS.some(kind => kind === value);

/** Validates one fence body and returns its `<figure>` markup. */
const renderFence = async (
  kind: FenceKind,
  body: string,
  context: FigureContext,
): Promise<string> => {
  const fail = createFail(context.slug, kind);
  const spec = readSpec(body, kind, fail);

  if (kind === "chart") return renderChart(spec, fail);
  if (kind === "figure") return renderFigure(spec, fail);

  const diagram = await renderDiagram(spec, context, fail);
  return diagram;
};

type FigureOptions = {
  readonly slug: string;
  readonly postDir: string;
};

const fenceKindOf = (node: Element): FenceKind | undefined => {
  const code = node.children[0];
  if (node.tagName !== "pre" || node.children.length !== 1) return undefined;
  if (code?.type !== "element" || code.tagName !== "code") return undefined;

  const className = code.properties["className"];
  const language = Array.isArray(className)
    ? className.find(
        name => typeof name === "string" && name.startsWith("language-"),
      )
    : undefined;
  const kind = typeof language === "string" ? language.slice(9) : undefined;

  return isFenceKind(kind) ? kind : undefined;
};

const rehypeFigures = ({ slug, postDir }: FigureOptions) => {
  const readSvg = (src: string): Promise<string> =>
    readFile(resolve(postDir, src), "utf8");

  return async (tree: Root): Promise<void> => {
    const counts: Record<FenceKind, number> = {
      chart: 0,
      diagram: 0,
      figure: 0,
    };
    const jobs: Promise<void>[] = [];

    visit(tree, "element", (node, position, parent) => {
      const kind = fenceKindOf(node);
      if (kind === undefined || position === undefined || parent === undefined)
        return;

      const code = node.children[0];
      const body = code?.type === "element" ? code.children : [];
      const text = body
        .map(child => ("value" in child ? child.value : ""))
        .join("");
      counts[kind] += 1;

      const index = counts[kind];
      jobs.push(
        (async () => {
          const html = await renderFence(kind, text, { slug, readSvg, index });
          parent.children[position] = { type: "raw", value: html };
        })(),
      );
    });

    await Promise.all(jobs);
  };
};

export { isFenceKind, renderFence, rehypeFigures };
export type { FenceKind, FigureContext };
