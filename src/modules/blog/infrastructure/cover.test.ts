import assert from "node:assert/strict";

import { describe, it } from "vitest";

import { createCompiledContentRepository } from "./compiled-content-repository.ts";
import { readCoverFrontmatter, validateCoverSvg } from "./cover.ts";

const wrap = (inner: string, viewBox = "0 0 600 400"): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${inner}</svg>`;

const VALID = wrap(
  `<defs><pattern id="h" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2" fill="var(--color-phosphor)"/></pattern></defs>` +
    `<rect width="600" height="400" fill="var(--color-background-elevated)"/>` +
    `<circle r="60" fill="url(#h)" stroke="currentColor"/><use href="#h"/>` +
    `<text x="8" y="15" font-size="11" fill="var(--color-on-phosphor)">429 &amp; 2 / TICK</text>`,
);

const errorsOf = (source: string): readonly string[] => {
  const result = validateCoverSvg(source, "demo");
  assert.equal(result.ok, false);
  return result.ok ? [] : result.errors;
};

describe("validateCoverSvg", () => {
  it("returns the inner markup with ids and references namespaced", () => {
    const result = validateCoverSvg(VALID, "demo");
    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.match(result.svg, /id="cover-demo-h"/u);
    assert.match(result.svg, /fill="url\(#cover-demo-h\)"/u);
    assert.match(result.svg, /href="#cover-demo-h"/u);
    assert.match(result.svg, /429 &amp; 2 \/ TICK/u);
    assert.doesNotMatch(result.svg, /<svg/u);
  });

  it.each([
    ["script", "<script>alert(1)</script>", /<script>/u],
    ["style", "<style>rect{}</style>", /<style>/u],
    ["foreignObject", "<foreignObject/>", /<foreignObject>/u],
    ["image", '<image href="#x"/>', /<image>/u],
    ["anchor", "<a><rect/></a>", /<a>/u],
  ])("rejects <%s>", (_name, inner, message) => {
    assert.match(errorsOf(wrap(inner)).join("\n"), message);
  });

  it("rejects event and style attributes", () => {
    const errors = errorsOf(
      wrap('<rect onclick="x()" style="fill:red" width="1"/>'),
    ).join("\n");
    assert.match(errors, /event attribute onclick/u);
    assert.match(errors, /style attribute/u);
  });

  it.each(["#ff0000", "rgb(0,0,0)", "red", "var(--color-border-primary)"])(
    "rejects off-palette color %s",
    color => {
      assert.match(
        errorsOf(wrap(`<rect fill="${color}"/>`)).join("\n"),
        /Off-palette fill=/u,
      );
    },
  );

  it("rejects a wrong viewBox", () => {
    assert.match(
      errorsOf(wrap("<rect/>", "0 0 100 100")).join("\n"),
      /viewBox/u,
    );
  });

  it("rejects external and dangling references", () => {
    const errors = errorsOf(
      wrap(
        '<use href="https://example.com/a.svg#x"/><rect fill="url(#nope)"/>',
      ),
    ).join("\n");
    assert.match(errors, /href="https:\/\/example\.com/u);
    assert.match(errors, /missing id "nope"/u);
  });

  it("rejects malformed XML", () => {
    assert.match(errorsOf("<svg><rect></svg>").join("\n"), /well-formed/u);
  });
});

describe("readCoverFrontmatter", () => {
  it("is absent without a cover and defaults focus to 0.5", () => {
    const frontmatter: Record<string, unknown> = {};

    assert.deepEqual(readCoverFrontmatter(frontmatter["cover"]), {
      ok: true,
      cover: null,
    });
    assert.deepEqual(readCoverFrontmatter({ src: "./c.svg", alt: " A " }), {
      ok: true,
      cover: { src: "./c.svg", alt: "A", focus: 0.5 },
    });
  });

  it.each([
    [{ src: "./c.svg", alt: "" }, /cover\.alt/u],
    [{ alt: "x" }, /cover\.src/u],
    [{ src: "./c.png", alt: "x" }, /\.svg/u],
    [{ src: "./c.svg", alt: "x", focus: 2 }, /cover\.focus/u],
    ["./c.svg", /mapping/u],
  ])("rejects %j", (value, message) => {
    const result = readCoverFrontmatter(value);
    assert.equal(result.ok, false);
    assert.match(result.ok ? "" : result.error, message);
  });
});

describe("compiled content repository", () => {
  it("gives every summary a cover or null, never undefined", () => {
    const summaries = createCompiledContentRepository().getAllPostSummaries();
    assert.equal(summaries.length > 0, true);
    assert.equal(
      summaries.every(
        summary =>
          summary.cover === null || typeof summary.cover.svg === "string",
      ),
      true,
    );
  });
});
