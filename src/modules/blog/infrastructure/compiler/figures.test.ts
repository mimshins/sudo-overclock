import assert from "node:assert/strict";

import { describe, it } from "vitest";

import { renderFence, type FenceKind } from "./figures.ts";
import { createMarkdownCompiler } from "./pipeline.ts";
import { getHighlighter } from "./shiki.ts";

const svg = (inner: string, viewBox = "0 0 320 160") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`;

const GOOD_DIAGRAM = svg(
  `<defs><marker id="m"><path class="head" d="M0 0"/></marker></defs>` +
    `<rect class="node hot" width="40" height="20"/>` +
    `<path class="edge dashed" d="M0 0 L9 9" marker-end="url(#m)"/>` +
    `<path class="packet" pathLength="1" d="M0 0 L9 9"/>` +
    `<text class="label" fill="var(--color-foreground)">api</text>`,
);

const render = (
  kind: FenceKind,
  body: string,
  files: Readonly<Record<string, string>> = {},
  index = 1,
): Promise<string> =>
  renderFence(kind, body, {
    slug: "demo",
    index,
    readSvg: src =>
      src in files
        ? Promise.resolve(files[src] ?? "")
        : Promise.reject(new Error("missing")),
  });

const failure = async (
  kind: FenceKind,
  body: string,
  files?: Readonly<Record<string, string>>,
): Promise<string> => {
  const error = await render(kind, body, files).then(
    () => null,
    (reason: unknown) => reason,
  );
  assert.ok(error instanceof Error, "expected the fence to fail");
  return error.message;
};

describe("chart fence", () => {
  it("renders a bar chart as an accessible table with fill fractions", async () => {
    const html = await render(
      "chart",
      "type: bar\ntitle: Latency\nlabels: [a, b]\nvalues: [8, 10]\nunit: ' ms'\ncaption: Faster.\nsource: bench",
    );

    assert.match(
      html,
      /^<figure data-chart="bar"><table><caption>Latency<\/caption>/u,
    );
    assert.match(html, /<th scope="row">a<\/th><td>8 ms<\/td>/u);
    assert.match(
      html,
      /aria-hidden="true" data-slot="chart-bar" style="--chart-fill:0\.8"/u,
    );
    assert.match(html, /--chart-fill:1"/u);
    assert.match(html, /<figcaption>Faster\.<\/figcaption>/u);
    assert.match(html, /source: bench/u);
  });

  it("scales a bar chart against `max` when given", async () => {
    const html = await render(
      "chart",
      "type: bar\ntitle: T\nlabels: [a]\nvalues: [2]\nmax: 8",
    );
    assert.match(html, /--chart-fill:0\.25"/u);
  });

  it("renders a line chart with an svg, axis labels, and a data table", async () => {
    const html = await render(
      "chart",
      "type: line\ntitle: Rate\nlabels: [mon, tue, wed]\nvalues: [1, 5, 3]\nunit: '%'",
    );

    assert.match(html, /^<figure data-chart="line">/u);
    assert.match(html, /<svg aria-hidden="true"/u);
    assert.equal(html.match(/class="chart-mark"/gu)?.length, 3);
    assert.match(html, />5%<\/text>/u);
    assert.match(html, />1%<\/text>/u);
    assert.match(html, />mon<\/text>/u);
    assert.match(html, />wed<\/text>/u);
    assert.match(html, /<details><summary>data<\/summary><table>/u);
    assert.match(html, /<th scope="row">tue<\/th><td>5%<\/td>/u);
    assert.doesNotMatch(html, /style=|#[0-9a-f]{3,6}\b/u);
  });

  it("escapes text", async () => {
    const html = await render(
      "chart",
      'type: bar\ntitle: "<b>"\nlabels: ["a&b"]\nvalues: [1]',
    );
    assert.match(html, /&lt;b&gt;/u);
    assert.match(html, /a&amp;b/u);
  });

  it.each([
    ["bad type", "type: pie\ntitle: T\nlabels: [a]\nvalues: [1]", /`type`/u],
    ["missing title", "type: bar\nlabels: [a]\nvalues: [1]", /`title`/u],
    [
      "length mismatch",
      "type: bar\ntitle: T\nlabels: [a, b]\nvalues: [1]",
      /one number per label/u,
    ],
    [
      "negative bar value",
      "type: bar\ntitle: T\nlabels: [a]\nvalues: [-1]",
      />= 0/u,
    ],
    [
      "non-numeric value",
      "type: line\ntitle: T\nlabels: [a]\nvalues: [x]",
      /`values`/u,
    ],
    [
      "empty labels",
      "type: bar\ntitle: T\nlabels: []\nvalues: []",
      /`labels`/u,
    ],
    [
      "max below data",
      "type: bar\ntitle: T\nlabels: [a]\nvalues: [5]\nmax: 2",
      /`max`/u,
    ],
    [
      "unknown field",
      "type: bar\ntitle: T\nlabels: [a]\nvalues: [1]\nseries: 2",
      /`series`/u,
    ],
    ["broken yaml", "type: [", /`yaml`/u],
  ])(
    "rejects %s, naming the post, fence, and field",
    async (_name, body, field) => {
      const message = await failure("chart", body);
      assert.match(message, /^Post "demo": chart fence,/u);
      assert.match(message, field);
    },
  );
});

describe("diagram fence", () => {
  const body =
    "src: ./flow.svg\nalt: A request flows to the api.\ncaption: Flow.";

  it("inlines the validated svg with a free viewBox and namespaced ids", async () => {
    const html = await render(
      "diagram",
      body,
      { "./flow.svg": GOOD_DIAGRAM },
      2,
    );

    assert.match(
      html,
      /^<figure data-diagram><svg role="img" aria-label="A request flows to the api\." viewBox="0 0 320 160">/u,
    );
    assert.match(html, /id="diagram-demo-2-m"/u);
    assert.match(html, /marker-end="url\(#diagram-demo-2-m\)"/u);
    assert.match(html, /class="packet"/u);
    assert.match(html, /pathLength="1"/u);
    assert.match(html, /<figcaption>Flow\.<\/figcaption>/u);
  });

  it("rejects a missing alt, a missing file, and a non-svg src", async () => {
    assert.match(
      await failure("diagram", "src: ./flow.svg", {
        "./flow.svg": GOOD_DIAGRAM,
      }),
      /`alt`/u,
    );
    assert.match(
      await failure("diagram", "src: ./nope.svg\nalt: x"),
      /`src`.*not found/u,
    );
    assert.match(await failure("diagram", "src: ./a.png\nalt: x"), /\.svg/u);
  });

  it("rejects an off-palette colour, a disallowed class, and a bad viewBox", async () => {
    const files = {
      "./a.svg": svg(`<rect class="node" fill="#f00"/>`),
      "./b.svg": svg(`<rect class="fancy"/>`),
      "./c.svg": svg(`<rect/>`, "0 0 wide"),
    };
    const alt = "\nalt: x";
    assert.match(
      await failure("diagram", `src: ./a.svg${alt}`, files),
      /Off-palette/u,
    );
    assert.match(
      await failure("diagram", `src: ./b.svg${alt}`, files),
      /Class "fancy"/u,
    );
    assert.match(
      await failure("diagram", `src: ./c.svg${alt}`, files),
      /viewBox/u,
    );
  });
});

describe("figure fence", () => {
  const body =
    "name: token-bucket\nalt: A bucket of tokens.\nguide:\n  - Press request.\n  - Watch the count.\ncapacity: 6\nrefill: 1\ncaption: Try it.";

  it("renders the element, fallback, guide, and caption", async () => {
    const html = await render("figure", body);

    assert.match(
      html,
      /^<figure data-figure="token-bucket"><soc-token-bucket capacity="6" refill="1"><p data-slot="figure-fallback">A bucket of tokens\.<\/p><\/soc-token-bucket>/u,
    );
    assert.match(
      html,
      /<ol data-slot="figure-guide"><li>Press request\.<\/li><li>Watch the count\.<\/li><\/ol>/u,
    );
    assert.match(html, /<figcaption>Try it\.<\/figcaption><\/figure>$/u);
  });

  it("rejects an unknown name, listing the known ones", async () => {
    const message = await failure(
      "figure",
      body.replace("token-bucket", "nope"),
    );
    assert.match(message, /`name`/u);
    assert.match(message, /known figures: token-bucket/u);
  });

  it("rejects a missing alt, a short guide, and bad attribute names", async () => {
    const base = "name: token-bucket\nalt: x\nguide: [a, b]\n";
    assert.match(
      await failure("figure", "name: token-bucket\nguide: [a, b]"),
      /`alt`/u,
    );
    assert.match(
      await failure("figure", "name: token-bucket\nalt: x\nguide: [a]"),
      /`guide`/u,
    );
    assert.match(await failure("figure", `${base}Capacity: 3`), /`Capacity`/u);
    assert.match(await failure("figure", `${base}onclick: x`), /`onclick`/u);
    assert.match(await failure("figure", `${base}extra: [1]`), /`extra`/u);
  });
});

const compile = createMarkdownCompiler({
  highlighter: await getHighlighter(),
  assets: { postDir: process.cwd(), slug: "demo", publicDir: "/tmp" },
});

describe("markdown pipeline with fences", () => {
  it("replaces fences with figures and still drops raw html and styles", async () => {
    const { html } = await compile(
      [
        "```chart\ntype: bar\ntitle: T\nlabels: [a]\nvalues: [1]\n```",
        '<div style="color:red">x</div>',
        "```ts\nconst a = 1;\n```",
      ].join("\n\n"),
    );

    assert.match(html, /<figure data-chart="bar">/u);
    assert.match(html, /class="shiki/u);
    assert.doesNotMatch(html, /color:red|<div/u);
    assert.equal(html.match(/style="--chart-fill/gu)?.length, 1);
  });

  it("fails the compile naming the post and fence", async () => {
    await assert.rejects(
      compile("```chart\ntype: pie\n```"),
      /Post "demo": chart fence, `type`/u,
    );
  });
});
