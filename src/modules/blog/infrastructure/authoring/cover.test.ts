import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { describe, it } from "vitest";

import type { AuthoringContext } from "./context.ts";
import { preflightDraft } from "./preflight.ts";
import { publishDraft } from "./publish.ts";
import { scaffoldDraft } from "./scaffold.ts";

const makeContext = async (): Promise<AuthoringContext> => {
  const root = await mkdtemp(join(tmpdir(), "soc-cover-"));
  const draftsDir = join(root, "drafts");
  const rawDir = join(root, "raw");
  await mkdir(draftsDir, { recursive: true });
  await mkdir(rawDir, { recursive: true });

  return {
    projectRoot: root,
    draftsDir,
    rawDir,
    compiledDir: join(root, "compiled"),
    publicDir: join(root, "public"),
    templatesDir: resolve(import.meta.dirname, "templates"),
  };
};

const READY_POST = [
  "---",
  'title: "Test Post"',
  'date: "2026-01-02"',
  'description: "A sufficiently long description for the preflight length check to pass cleanly."',
  "tags:",
  "  - testing",
  "stage: ready",
  "---",
  "",
  "## Intro",
  "",
  "Body text.",
  "",
].join("\n");

const svg = (fill: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><rect fill="${fill}"/></svg>`;

describe("cover preflight and publish", () => {
  it("blocks on a cover without alt or with an off-palette color, and publishes a good one", async () => {
    const context = await makeContext();
    await scaffoldDraft({ context, slug: "covered", date: "2026-01-02" });
    const draftDir = join(context.draftsDir, "covered");
    await writeFile(join(draftDir, "assets", "diagram.png"), "png", "utf8");
    const withCover = (block: string) =>
      READY_POST.replace("stage: ready", `stage: ready\n${block}`);
    const messages = async () =>
      (await preflightDraft({ context, slug: "covered" })).issues
        .filter(issue => issue.level === "error")
        .map(issue => issue.message)
        .join("\n");

    await writeFile(
      join(draftDir, "post.md"),
      withCover("cover:\n  src: ./cover.svg\n  alt: ''"),
      "utf8",
    );
    assert.match(await messages(), /cover\.alt/u);

    const block = "cover:\n  src: ./cover.svg\n  alt: A square";
    await writeFile(join(draftDir, "post.md"), withCover(block), "utf8");
    assert.match(await messages(), /Cover not found/u);

    await writeFile(join(draftDir, "assets", "cover.svg"), svg("#f00"), "utf8");
    assert.match(await messages(), /Off-palette fill="#f00"/u);

    await writeFile(
      join(draftDir, "assets", "cover.svg"),
      svg("var(--color-phosphor)"),
      "utf8",
    );
    assert.equal(await messages(), "");

    await publishDraft({ context, slug: "covered" });
    const published = await readFile(
      join(context.rawDir, "covered", "cover.svg"),
      "utf8",
    );
    assert.match(published, /color-phosphor/u);
  });
});
