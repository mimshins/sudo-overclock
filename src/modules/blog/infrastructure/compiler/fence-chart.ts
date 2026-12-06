/*
 * The `chart` fence (ADR-023): a single-series bar or line chart, drawn at
 * build time. A bar chart is a table whose last cell carries the fill as the
 * `--chart-fill` custom property; a line chart is an SVG with its exact values
 * in a table beside it.
 */

import {
  captionHtml,
  escapeHtml,
  optionalString,
  rejectUnknown,
  requireString,
  type Fail,
  type Spec,
} from "./fence-spec.ts";

const LINE_WIDTH = 480;
const LINE_HEIGHT = 180;
const PLOT = { left: 56, right: 464, top: 16, bottom: 140 } as const;

const formatNumber = (value: number): string =>
  String(Math.round(value * 1000) / 1000);

type ChartSpec = {
  readonly type: "bar" | "line";
  readonly title: string;
  readonly labels: readonly string[];
  readonly values: readonly number[];
  readonly unit: string;
  readonly max: number | undefined;
  readonly caption: string | undefined;
  readonly source: string | undefined;
};

const readChart = (spec: Spec, fail: Fail): ChartSpec => {
  rejectUnknown(
    spec,
    ["type", "title", "labels", "values", "unit", "max", "caption", "source"],
    fail,
  );

  const type = spec["type"];
  if (type !== "bar" && type !== "line") {
    return fail(
      "type",
      `required, "bar" or "line" (got ${JSON.stringify(type)}).`,
    );
  }

  const { labels, values, max } = spec as {
    labels?: unknown;
    values?: unknown;
    max?: unknown;
  };
  if (
    !Array.isArray(labels) ||
    labels.length === 0 ||
    !labels.every(
      (label): label is string => typeof label === "string" && label !== "",
    )
  ) {
    return fail("labels", "required, a non-empty list of non-empty strings.");
  }
  if (
    !Array.isArray(values) ||
    !values.every(
      (value): value is number =>
        typeof value === "number" && Number.isFinite(value),
    )
  ) {
    return fail("values", "required, a list of finite numbers.");
  }
  if (values.length !== labels.length) {
    return fail(
      "values",
      `needs one number per label (${labels.length} labels, ${values.length} values).`,
    );
  }
  if (type === "bar" && values.some(value => value < 0)) {
    return fail("values", "bar values must be >= 0.");
  }
  if (
    max !== undefined &&
    (typeof max !== "number" ||
      !Number.isFinite(max) ||
      max <= 0 ||
      max < Math.max(...values) ||
      type !== "bar")
  ) {
    return fail(
      "max",
      "only for bar charts: a number > 0 that is at least the largest value.",
    );
  }

  return {
    type,
    title: requireString(spec, "title", fail),
    labels,
    values,
    unit: typeof spec["unit"] === "string" ? spec["unit"] : "",
    max,
    caption: optionalString(spec, "caption", fail),
    source: optionalString(spec, "source", fail),
  };
};

const sourceHtml = (source: string | undefined): string =>
  source === undefined
    ? ""
    : `<p data-slot="chart-source">source: ${escapeHtml(source)}</p>`;

const renderBar = (chart: ChartSpec): string => {
  const scale = chart.max ?? Math.max(...chart.values);
  const rows = chart.labels
    .map((label, index) => {
      const value = chart.values[index] ?? 0;
      const fill = scale === 0 ? 0 : formatNumber(value / scale);
      return `<tr><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(`${formatNumber(value)}${chart.unit}`)}</td><td aria-hidden="true" data-slot="chart-bar" style="--chart-fill:${fill}"></td></tr>`;
    })
    .join("");

  return `<figure data-chart="bar"><table><caption>${escapeHtml(chart.title)}</caption><tbody>${rows}</tbody></table>${captionHtml(chart.caption)}${sourceHtml(chart.source)}</figure>`;
};

const text = (x: number, y: number, anchor: string, content: string): string =>
  `<text class="chart-tick" x="${x}" y="${y}" text-anchor="${anchor}">${escapeHtml(content)}</text>`;

const renderLine = (chart: ChartSpec): string => {
  const { values, labels, unit } = chart;
  const min = Math.min(...values);
  const top = Math.max(...values);
  const span = top === min ? 1 : top - min;
  const width = PLOT.right - PLOT.left;
  const height = PLOT.bottom - PLOT.top;
  const points = values.map((value, index) => ({
    x:
      values.length === 1
        ? PLOT.left + width / 2
        : PLOT.left + (width * index) / (values.length - 1),
    y: PLOT.bottom - (height * (value - min)) / span,
  }));

  const marks = points
    .map(
      ({ x, y }) =>
        `<rect class="chart-mark" x="${formatNumber(x - 3)}" y="${formatNumber(y - 3)}" width="6" height="6"/>`,
    )
    .join("");
  const firstX = points[0]?.x ?? PLOT.left;
  const lastX = points.at(-1)?.x ?? PLOT.right;

  const svg =
    `<svg aria-hidden="true" focusable="false" viewBox="0 0 ${LINE_WIDTH} ${LINE_HEIGHT}">` +
    `<line class="chart-axis" x1="${PLOT.left}" y1="${PLOT.bottom}" x2="${PLOT.right}" y2="${PLOT.bottom}"/>` +
    `<line class="chart-axis" x1="${PLOT.left}" y1="${PLOT.top}" x2="${PLOT.left}" y2="${PLOT.bottom}"/>` +
    `<polyline class="chart-line" fill="none" points="${points.map(({ x, y }) => `${formatNumber(x)},${formatNumber(y)}`).join(" ")}"/>` +
    marks +
    text(PLOT.left - 6, PLOT.top + 4, "end", `${formatNumber(top)}${unit}`) +
    text(PLOT.left - 6, PLOT.bottom + 4, "end", `${formatNumber(min)}${unit}`) +
    text(firstX, LINE_HEIGHT - 12, "start", labels[0] ?? "") +
    text(lastX, LINE_HEIGHT - 12, "end", labels.at(-1) ?? "") +
    `</svg>`;

  const rows = labels
    .map(
      (label, index) =>
        `<tr><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(`${formatNumber(values[index] ?? 0)}${unit}`)}</td></tr>`,
    )
    .join("");

  return `<figure data-chart="line"><p data-slot="chart-title">${escapeHtml(chart.title)}</p>${svg}<details><summary>data</summary><table><caption>${escapeHtml(chart.title)}</caption><tbody>${rows}</tbody></table></details>${captionHtml(chart.caption)}${sourceHtml(chart.source)}</figure>`;
};

const renderChart = (spec: Spec, fail: Fail): string => {
  const chart = readChart(spec, fail);
  return chart.type === "bar" ? renderBar(chart) : renderLine(chart);
};

export { renderChart };
