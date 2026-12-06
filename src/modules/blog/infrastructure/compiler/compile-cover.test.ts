import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, it } from "vitest";

import { compileAll } from "./compile.ts";

const root = await mkdtemp(join(tmpdir(), "compile-cover-test-"));

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

const compileWithCover = async (name: string, fill: string, cover: string) => {
  const projectDir = join(root, name);
  const postDir = join(projectDir, "raw", "demo");

  await mkdir(postDir, { recursive: true });
  await writeFile(
    join(postDir, "cover.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><rect id="a" fill="${fill}"/><use href="#a"/></svg>`,
  );
  await writeFile(
    join(postDir, "index.md"),
    `---\ntitle: Store\nslug: demo\n${cover}---\n\n## Body\n`,
  );

  return compileAll({
    rawDir: join(projectDir, "raw"),
    compiledDir: join(projectDir, "compiled"),
    publicDir: join(projectDir, "public"),
    imageCacheDir: null,
  });
};

describe("compileAll covers", () => {
  it("inlines a validated cover with namespaced ids", async () => {
    const posts = await compileWithCover(
      "good",
      "var(--color-phosphor)",
      "cover:\n  src: ./cover.svg\n  alt: A rect\n  focus: 0.25\n",
    );

    assert.deepEqual(posts[0]?.cover, {
      svg: '<rect id="cover-demo-a" fill="var(--color-phosphor)"></rect><use href="#cover-demo-a"></use>',
      alt: "A rect",
      focus: 0.25,
    });
  });

  it("fails the compile on an off-palette cover", async () => {
    await assert.rejects(
      () =>
        compileWithCover(
          "bad",
          "#ff0000",
          "cover:\n  src: ./cover.svg\n  alt: A rect\n",
        ),
      /Post "demo": invalid cover \.\/cover\.svg[\s\S]*#ff0000/u,
    );
  });
});
