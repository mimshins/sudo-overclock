/*
 * PostList — server component.
 *
 * Renders a list of post summaries as linked cards. Posts are passed in as
 * props (server components cannot read context), keeping compiled content out
 * of the client bundle. A post's cover is hidden from assistive tech here: the
 * card link is named by its text, and the cover's description lives with the
 * cover on the post page. The cover is rendered whole; the stylesheet windows it
 * to a 4:3 thumbnail slid to `focus`. With `lead`, the first card's title is
 * larger.
 */

import { cx } from "@repo/shared/lib/cx";
import { Card } from "@repo/shared/ui/card";
import { Glyph } from "@repo/shared/ui/glyph";
import { Tag } from "@repo/shared/ui/tag";
import Link from "next/link";
import type { CSSProperties } from "react";

import type { PostSummary } from "../domain/post.ts";
import { PostCover } from "./post-cover.tsx";

import styles from "./post-list.module.css";

type PostListProps = {
  readonly posts: readonly PostSummary[];
  readonly titleAs?: "h2" | "h3";
  readonly lead?: boolean;
  readonly className?: string;
};

const coverStyle = (focus: number): CSSProperties => ({
  ["--post-card-cover-focus" as string]: focus,
});

const PostList = ({
  posts,
  titleAs: Title = "h2",
  lead = false,
  className,
}: PostListProps) => {
  if (posts.length === 0) {
    return (
      <p
        className={cx(styles.empty, className)}
        data-slot="empty"
      >
        no posts yet
      </p>
    );
  }

  return (
    <ul
      className={cx(styles.list, className)}
      data-slot="post-list"
    >
      {posts.map((post, index) => (
        <li
          key={post.id}
          className={styles.item}
          data-slot="post-list-item"
        >
          <Card
            as={Link}
            href={`/blog/posts/${post.slug}/`}
            className={cx(
              styles.card,
              post.cover !== null && styles.withCover,
              lead && index === 0 && styles.lead,
            )}
          >
            {post.cover !== null && (
              <span
                className={styles.cover}
                data-slot="post-card-cover"
                aria-hidden="true"
                style={coverStyle(post.cover.focus)}
              >
                <PostCover
                  cover={post.cover}
                  className={styles.art}
                />
              </span>
            )}
            <div
              className={styles.body}
              data-slot="post-card-body"
            >
              <Title
                className={styles.title}
                data-slot="post-card-title"
              >
                {post.title}
                <Glyph
                  name="arrow"
                  className={styles.go}
                />
              </Title>
              <span
                className={styles.meta}
                data-slot="post-card-meta"
              >
                {post.date} &middot; {post.readingTimeMinutes} min
              </span>
              {post.description.length > 0 && (
                <span
                  className={styles.description}
                  data-slot="post-card-description"
                >
                  {post.description}
                </span>
              )}
              {post.tags.length > 0 && (
                <span
                  className={styles.tags}
                  data-slot="post-card-tags"
                >
                  {post.tags.map(tag => (
                    <Tag key={tag}>{tag}</Tag>
                  ))}
                </span>
              )}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
};

export type { PostListProps };
export { PostList };
