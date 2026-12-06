/*
 * Draft preflight.
 *
 * Validates a draft before it is published: frontmatter, body conventions,
 * relative image existence, and slug uniqueness against published posts and
 * other drafts. Errors block publish; warnings do not.
 */

import { readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";

import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";

import { isFenceKind, renderFence } from "../compiler/figures.ts";
import { readCoverFrontmatter, validateCoverSvg } from "../cover.ts";
import type { AuthoringContext } from "./context.ts";
import {
  effectiveDraftSlug,
  findImages,
  isKebabSlug,
  parseDraft,
  validateBody,
  validateFrontmatter,
  type DraftIssue,
} from "./draft.ts";
import { listDirectoryNames, pathExists } from "./fs-utils.ts";

type PreflightOptions = {
  readonly context: AuthoringContext;
  readonly slug: string;
};

type PreflightReport = {
  readonly slug: string;
  readonly ok: boolean;
  readonly issues: readonly DraftIssue[];
};

const EXTERNAL_SRC_PATTERN = /^(?:https?:)?\/\/|^data:|^#|^\/|^mailto:/u;

const checkCover = async (
  draftDir: string,
  cover: unknown,
  slug: string,
): Promise<readonly DraftIssue[]> => {
  const frontmatter = readCoverFrontmatter(cover);
  if (!frontmatter.ok) {
    return [{ level: "error", message: frontmatter.error }];
  }
  if (frontmatter.cover === null) return [];

  const { src } = frontmatter.cover;
  const file = resolve(draftDir, "assets", src);
  if (!(await pathExists(file))) {
    return [
      {
        level: "error",
        message: `Cover not found: ${src} (put it in assets/ so publish carries it).`,
      },
    ];
  }

  const result = validateCoverSvg(await readFile(file, "utf8"), slug);
  return result.ok
    ? []
    : result.errors.map((message): DraftIssue => ({
        level: "error",
        message: `Cover ${src}: ${message}`,
      }));
};

const checkFences = async (
  draftDir: string,
  content: string,
  slug: string,
): Promise<readonly DraftIssue[]> => {
  const counts: Record<string, number> = {};
  const jobs: Promise<DraftIssue | null>[] = [];

  const readSvg = async (src: string): Promise<string> => {
    const beside = resolve(draftDir, src);
    return readFile(
      (await pathExists(beside))
        ? beside
        : resolve(draftDir, "assets", basename(src)),
      "utf8",
    );
  };

  visit(unified().use(remarkParse).parse(content), "code", node => {
    const kind = node.lang ?? undefined;
    if (!isFenceKind(kind)) return;
    counts[kind] = (counts[kind] ?? 0) + 1;
    jobs.push(
      renderFence(kind, node.value, {
        slug,
        index: counts[kind],
        readSvg,
      }).then(
        () => null,
        (error: unknown): DraftIssue => ({
          level: "error",
          message: error instanceof Error ? error.message : String(error),
        }),
      ),
    );
  });

  return (await Promise.all(jobs)).filter(issue => issue !== null);
};

const buildReport = (
  slug: string,
  issues: readonly DraftIssue[],
): PreflightReport => ({
  slug,
  ok: issues.every(issue => issue.level !== "error"),
  issues,
});

const preflightDraft = async (
  options: PreflightOptions,
): Promise<PreflightReport> => {
  const { context, slug } = options;

  if (!isKebabSlug(slug)) {
    return buildReport(slug, [
      {
        level: "error",
        message: `Invalid slug "${slug}". Use kebab-case: lowercase letters, digits, hyphens.`,
      },
    ]);
  }

  const postPath = resolve(context.draftsDir, slug, "post.md");
  if (!(await pathExists(postPath))) {
    return buildReport(slug, [
      {
        level: "error",
        message: `No draft at content/drafts/${slug}/post.md. Run \`pnpm author:new ${slug}\` first.`,
      },
    ]);
  }

  const source = await readFile(postPath, "utf8");
  const { data, content } = parseDraft(source);
  const effectiveSlug = effectiveDraftSlug(data, slug);

  const issues: DraftIssue[] = [
    ...validateFrontmatter(data),
    ...validateBody(content),
  ];

  const imageIssues = await Promise.all(
    findImages(content)
      .filter(image => !EXTERNAL_SRC_PATTERN.test(image.src))
      .map(async (image): Promise<DraftIssue | null> => {
        const beside = resolve(context.draftsDir, slug, image.src);
        const inAssets = resolve(
          context.draftsDir,
          slug,
          "assets",
          basename(image.src),
        );
        const [besideExists, inAssetsExists] = await Promise.all([
          pathExists(beside),
          pathExists(inAssets),
        ]);
        if (besideExists || inAssetsExists) return null;
        return {
          level: "error",
          message: `Image not found: ${image.src} (looked beside post.md and in assets/).`,
        };
      }),
  );

  issues.push(
    ...(await checkCover(
      resolve(context.draftsDir, slug),
      data.cover,
      effectiveSlug,
    )),
    ...(await checkFences(
      resolve(context.draftsDir, slug),
      content,
      effectiveSlug,
    )),
    ...imageIssues.filter((issue): issue is DraftIssue => issue !== null),
  );

  if (await pathExists(resolve(context.rawDir, effectiveSlug))) {
    issues.push({
      level: "error",
      message: `A published post already exists at content/raw/${effectiveSlug}/.`,
    });
  }

  const otherDirs = await listDirectoryNames(context.draftsDir);
  const collisionIssues = await Promise.all(
    otherDirs
      .filter(other => other !== slug)
      .map(async (other): Promise<DraftIssue | null> => {
        const otherPost = resolve(context.draftsDir, other, "post.md");
        if (!(await pathExists(otherPost))) return null;
        const otherSource = await readFile(otherPost, "utf8");
        const { data: otherData } = parseDraft(otherSource);
        if (effectiveDraftSlug(otherData, other) !== effectiveSlug) return null;
        return {
          level: "error",
          message: `Draft "${other}" already publishes under slug "${effectiveSlug}".`,
        };
      }),
  );

  issues.push(
    ...collisionIssues.filter((issue): issue is DraftIssue => issue !== null),
  );

  return buildReport(slug, issues);
};

const formatPreflightReport = (report: PreflightReport): string => {
  if (report.issues.length === 0) {
    return `preflight ${report.slug}: OK`;
  }

  const errors = report.issues.filter(issue => issue.level === "error").length;
  const warnings = report.issues.length - errors;
  const header = `preflight ${report.slug}: ${
    report.ok ? "OK" : "FAILED"
  } (${errors} error(s), ${warnings} warning(s))`;

  const lines = report.issues.map(
    issue =>
      `  ${issue.level === "error" ? "error" : "warn "} ${issue.message}`,
  );

  return [header, ...lines].join("\n");
};

export { formatPreflightReport, preflightDraft };
export type { PreflightOptions, PreflightReport };
