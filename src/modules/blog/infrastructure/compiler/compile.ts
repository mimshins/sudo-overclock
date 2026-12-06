/*
 * Compiler orchestration.
 *
 * Walks `content/raw/**`, compiles each markdown file (`compile-post.ts`),
 * and writes a single generated TypeScript module to
 * `content/compiled/index.ts` exporting every post.
 *
 * When `imageCacheDir` is set, prepared images are kept in a persistent
 * content-addressed store there, so unchanged images are copied rather than
 * re-encoded; the store is pruned once the compile finishes.
 */

import { glob, mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { compileOnePost } from "./compile-post.ts";
import { withPipelineSlot } from "./concurrency.ts";
import {
  createImageOptimizer,
  type PrepareImageOptions,
} from "./image-optimizer.ts";
import { getHighlighter } from "./shiki.ts";
import type { CompiledPost } from "./types.ts";

type CompileOptions = {
  /** Absolute path to `modules/blog/content/raw/`. */
  readonly rawDir: string;
  /** Absolute path to `modules/blog/content/compiled/`. */
  readonly compiledDir: string;
  /** Absolute path to the Next.js `public/` directory. */
  readonly publicDir: string;
  /**
   * Absolute path to the persistent image store root. `null` or absent disables
   * the store and every image is encoded on every run.
   */
  readonly imageCacheDir?: string | null;
  /** Image encoder; defaults to sharp. */
  readonly imageEncoder?: PrepareImageOptions["encoder"];
};

const COMPILED_FILE_NAME = "index.ts";

const GENERATED_HEADER = `/*
 * GENERATED FILE — do not edit by hand.
 *
 * Produced by the blog content compiler from \`content/raw/**\`. Run
 * \`pnpm compile\` to regenerate.
 */
`;

const findMarkdownFiles = async (rawDir: string): Promise<string[]> =>
  (await Array.fromAsync(glob("**/*.md", { cwd: rawDir }))).toSorted();

const renderCompiledModule = (posts: readonly CompiledPost[]): string => {
  const serialized = JSON.stringify(posts, null, 2);
  return `${GENERATED_HEADER}import type { CompiledPost } from "../../infrastructure/compiler/types.ts";

export const compiledPosts: readonly CompiledPost[] = ${serialized};

export default compiledPosts;
`;
};

const compileAll = async (
  options: CompileOptions,
): Promise<readonly CompiledPost[]> => {
  const { rawDir, compiledDir, publicDir } = options;
  const imageOptimizer = createImageOptimizer({
    cacheDir: options.imageCacheDir ?? null,
    ...(options.imageEncoder === undefined
      ? {}
      : { encoder: options.imageEncoder }),
  });

  const highlighter = await getHighlighter();
  const markdownFiles = await findMarkdownFiles(rawDir);

  // Clear stale output before compiling: asset copies accumulate in
  // `public/posts/`, and the compiled module is rewritten wholesale.
  await rm(resolve(publicDir, "posts"), { recursive: true, force: true });

  const compiledPosts = await Promise.all(
    markdownFiles.map(filePath =>
      withPipelineSlot(() =>
        compileOnePost({
          filePath,
          rawDir,
          publicDir,
          highlighter,
          images: imageOptimizer.options,
        }),
      ),
    ),
  );

  await rm(compiledDir, { recursive: true, force: true });
  await mkdir(compiledDir, { recursive: true });
  await writeFile(
    join(compiledDir, COMPILED_FILE_NAME),
    renderCompiledModule(compiledPosts),
    "utf8",
  );

  await imageOptimizer.prune();

  return compiledPosts;
};

export { compileAll };
export type { CompileOptions };
