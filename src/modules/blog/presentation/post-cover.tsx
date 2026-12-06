/*
 * PostCover — server component.
 *
 * Inlines a post's composed SVG cover (ADR-022). `full` is the 3:2 canvas;
 * `thumb` is a 4:3 window slid horizontally to the cover's focal point.
 */

import { cx } from "@repo/shared/lib/cx";

import type { PostCover as PostCoverData } from "../domain/post.ts";

import styles from "./post-cover.module.css";

const WIDTH = 600;
const HEIGHT = 400;
const THUMB_WIDTH = (HEIGHT * 4) / 3;

type PostCoverProps = {
  readonly cover: PostCoverData;
  readonly crop?: "full" | "thumb";
  readonly className?: string;
};

const viewBoxFor = (cover: PostCoverData, crop: "full" | "thumb"): string =>
  crop === "thumb"
    ? `${cover.focus * (WIDTH - THUMB_WIDTH)} 0 ${THUMB_WIDTH} ${HEIGHT}`
    : `0 0 ${WIDTH} ${HEIGHT}`;

const PostCover = ({ cover, crop = "full", className }: PostCoverProps) => (
  <svg
    className={cx(styles.cover, className)}
    data-slot="post-cover"
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- inline <svg> has no <img> equivalent; role="img" gives the collage one accessible name
    role="img"
    aria-label={cover.alt}
    viewBox={viewBoxFor(cover, crop)}
    xmlns="http://www.w3.org/2000/svg"
    // oxlint-disable-next-line react-perf/jsx-no-new-object-as-prop
    dangerouslySetInnerHTML={{ __html: cover.svg }}
  />
);

export type { PostCoverProps };
export { PostCover };
