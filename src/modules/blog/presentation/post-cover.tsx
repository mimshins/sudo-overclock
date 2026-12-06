/*
 * PostCover — server component.
 *
 * Inlines a post's composed SVG cover (ADR-022) on its whole 3:2 canvas.
 */

import { cx } from "@repo/shared/lib/cx";

import type { PostCover as PostCoverData } from "../domain/post.ts";

import styles from "./post-cover.module.css";

type PostCoverProps = {
  readonly cover: PostCoverData;
  readonly className?: string;
};

const PostCover = ({ cover, className }: PostCoverProps) => (
  <svg
    className={cx(styles.cover, className)}
    data-slot="post-cover"
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- inline <svg> has no <img> equivalent; role="img" gives the collage one accessible name
    role="img"
    aria-label={cover.alt}
    viewBox="0 0 600 400"
    xmlns="http://www.w3.org/2000/svg"
    // oxlint-disable-next-line react-perf/jsx-no-new-object-as-prop
    dangerouslySetInnerHTML={{ __html: cover.svg }}
  />
);

export type { PostCoverProps };
export { PostCover };
