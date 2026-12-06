/*
 * Compiles one post.
 *
 * Reads a markdown file's front matter, validates its cover, runs the body
 * through the markdown pipeline (which copies referenced assets into
 * `public/posts/<slug>/`), and returns the post as the compiler stores it.
 */

import { readFile } from "node:fs/promises";
import { basename, dirname, extname, resolve } from "node:path";

import { readCoverFrontmatter, validateCoverSvg } from "../cover.ts";
import { parseFrontmatter } from "../frontmatter.ts";
import type { PrepareImageOptions } from "./image-optimizer.ts";
import { createMarkdownCompiler } from "./pipeline.ts";
import { estimateReadingTimeMinutes } from "./reading-time.ts";
import type { Highlighter } from "./shiki.ts";
import { deriveSlug } from "./slug.ts";
import type {
  CompiledCover,
  CompiledPost,
  RawFrontmatter,
  TocItem,
} from "./types.ts";

const text = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

const textList = (value: unknown): RawFrontmatter["tags"] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : text(value);

const readRawFrontmatter = (
  source: string,
): { readonly data: RawFrontmatter; readonly content: string } => {
  const { data, content } = parseFrontmatter(source);

  return {
    data: {
      title: text(data["title"]),
      date: text(data["date"]),
      slug: text(data["slug"]),
      description: text(data["description"]),
      tags: textList(data["tags"]),
      author: text(data["author"]),
      cover: data["cover"],
    },
    content,
  };
};

const normalizeTags = (tags: RawFrontmatter["tags"]): readonly string[] => {
  if (tags === undefined) {
    return [];
  }
  const list = typeof tags === "string" ? [tags] : tags;
  return list.map(tag => tag.trim()).filter(tag => tag !== "");
};

const compileCover = async (
  value: unknown,
  postDir: string,
  slug: string,
): Promise<CompiledCover | undefined> => {
  const frontmatter = readCoverFrontmatter(value);
  if (!frontmatter.ok) {
    throw new Error(`Post "${slug}": ${frontmatter.error}`);
  }
  if (frontmatter.cover === null) {
    return undefined;
  }

  const { src, alt, focus } = frontmatter.cover;
  let source: string;
  try {
    source = await readFile(resolve(postDir, src), "utf8");
  } catch {
    throw new Error(`Post "${slug}": \`cover.src\` not found: ${src}.`);
  }

  const result = validateCoverSvg(source, slug);
  if (!result.ok) {
    throw new Error(
      `Post "${slug}": invalid cover ${src}:\n  ${result.errors.join("\n  ")}`,
    );
  }

  return { svg: result.svg, alt, focus };
};

const buildCompiledPost = ({
  filePath,
  slug,
  title,
  date,
  description,
  tags,
  author,
  cover,
  body,
  readingTimeMinutes,
  toc,
}: {
  readonly filePath: string;
  readonly slug: string;
  readonly title: string;
  readonly date: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly author: string | undefined;
  readonly cover: CompiledCover | undefined;
  readonly body: string;
  readonly readingTimeMinutes: number;
  readonly toc: readonly TocItem[];
}): CompiledPost => {
  const id = filePath.replace(/\.md$/u, "");

  return {
    id,
    slug,
    title,
    date,
    description,
    tags,
    ...(author === undefined ? {} : { author }),
    ...(cover === undefined ? {} : { cover }),
    body,
    readingTimeMinutes,
    toc,
  };
};

const compileOnePost = async ({
  filePath,
  rawDir,
  publicDir,
  highlighter,
  images,
}: {
  readonly filePath: string;
  readonly rawDir: string;
  readonly publicDir: string;
  readonly highlighter: Highlighter;
  readonly images: PrepareImageOptions;
}): Promise<CompiledPost> => {
  const absolutePath = resolve(rawDir, filePath);
  const source = await readFile(absolutePath, "utf8");
  const { data, content } = readRawFrontmatter(source);

  const slug = deriveSlug(filePath, data.slug);
  const title = data.title?.trim() ?? basename(filePath, extname(filePath));
  const date = data.date?.trim() ?? "";
  const description = data.description?.trim() ?? "";
  const tags = normalizeTags(data.tags);
  const readingTimeMinutes = estimateReadingTimeMinutes(content);

  const compile = createMarkdownCompiler({
    highlighter,
    assets: {
      postDir: dirname(absolutePath),
      slug,
      publicDir,
      images,
    },
    stripTitleHeading: true,
  });
  const { html, toc } = await compile(content);

  return buildCompiledPost({
    filePath,
    slug,
    title,
    date,
    description,
    tags,
    author: data.author?.trim(),
    cover: await compileCover(data.cover, dirname(absolutePath), slug),
    body: html,
    readingTimeMinutes,
    toc,
  });
};

export { compileOnePost };
