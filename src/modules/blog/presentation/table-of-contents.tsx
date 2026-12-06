"use client";

/*
 * TableOfContents — client component.
 *
 * Renders the post's heading anchors as a captioned ordered list (nothing at
 * all when the post has no headings) and highlights the section currently
 * being read. A section is "active" from when its heading crosses a reference
 * line near the top of the viewport until the next heading crosses it, so the
 * entry stays selected while you read the body, not only while the header
 * itself is on screen. Each entry carries a pixel marker on a dotted rail
 * (ring ahead, dot once read, lit block on the current one), and a block
 * meter beside the caption shows how far down the page the reader is; both
 * are decorative, the location itself is `aria-current`. The `toc` items are
 * passed in as props (server-rendered); only the scroll tracking is hydrated
 * on the client.
 */

import { cx } from "@repo/shared/lib/cx";
import { Caption } from "@repo/shared/ui/caption";
import { Glyph, type GlyphName } from "@repo/shared/ui/glyph";
import { useEffect, useState } from "react";

import type { PostTocItem } from "../domain/post.ts";

import styles from "./table-of-contents.module.css";

type TableOfContentsProps = {
  readonly items: readonly PostTocItem[];
  readonly className?: string;
};

const PICK_REFERENCE_LINE = 0.3;

const PROGRESS_BLOCKS = Array.from({ length: 12 }, (_, block) => block);

type EntryState = "ahead" | "read" | "current";

const MARKER: Record<EntryState, GlyphName> = {
  ahead: "ring",
  read: "dot",
  current: "block",
};

const entryState = (index: number, activeIndex: number): EntryState => {
  if (index === activeIndex) return "current";
  return index < activeIndex ? "read" : "ahead";
};

const readBlocks = (): number => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress =
    scrollable <= 0 ? 1 : Math.min(1, Math.max(0, window.scrollY / scrollable));

  return Math.round(progress * PROGRESS_BLOCKS.length);
};

const findHeadingEls = (items: readonly PostTocItem[]): HTMLElement[] =>
  items
    .map(item => document.querySelector<HTMLElement>(`#${item.id}`))
    .filter((el): el is HTMLElement => el !== null);

const pickActiveId = (headings: readonly HTMLElement[]): string | null => {
  const line = window.innerHeight * PICK_REFERENCE_LINE;
  let current: string | null = null;

  for (const heading of headings) {
    if (heading.getBoundingClientRect().top <= line) {
      current = heading.id;
    } else {
      break;
    }
  }

  const atBottom =
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 2;
  if (current === null && atBottom) {
    current = headings.at(-1)?.id ?? null;
  }

  return current;
};

type ReadingPosition = {
  readonly activeId: string | null;
  readonly blocks: number;
};

const useReadingPosition = (items: readonly PostTocItem[]): ReadingPosition => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [blocks, setBlocks] = useState(0);

  useEffect(() => {
    const headings = findHeadingEls(items);

    let frame: number | null = null;

    const update = (): void => {
      frame = null;
      setActiveId(pickActiveId(headings));
      setBlocks(readBlocks());
    };

    const schedule = (): void => {
      frame ??= requestAnimationFrame(update);
    };

    if (headings.length > 0) update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [items]);

  return { activeId, blocks };
};

const TableOfContents = ({ items, className }: TableOfContentsProps) => {
  const { activeId, blocks } = useReadingPosition(items);

  if (items.length === 0) return null;

  const activeIndex = items.findIndex(item => item.id === activeId);

  return (
    <nav
      className={cx(styles.nav, className)}
      aria-label="table of contents"
      data-slot="toc"
    >
      <div
        className={styles.head}
        data-slot="toc-head"
      >
        <Caption variant="default">on this page</Caption>
        <span
          className={styles.progress}
          data-slot="toc-progress"
          aria-hidden="true"
        >
          {PROGRESS_BLOCKS.map(block => (
            <span
              key={block}
              className={styles.block}
              data-slot="toc-progress-block"
              data-on={block < blocks ? "" : undefined}
            />
          ))}
        </span>
      </div>
      <ol
        className={styles.list}
        data-slot="toc-list"
      >
        {items.map((item, index) => (
          <li
            key={item.id}
            className={styles.item}
            data-depth={item.depth}
            data-state={entryState(index, activeIndex)}
            data-slot="toc-item"
          >
            <span
              className={styles.marker}
              data-slot="toc-marker"
            >
              <Glyph
                name={MARKER[entryState(index, activeIndex)]}
                className={styles.glyph}
              />
            </span>
            <a
              href={`#${item.id}`}
              className={cx(styles.link, item.id === activeId && styles.active)}
              aria-current={item.id === activeId ? "location" : undefined}
              data-slot="toc-link"
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
};

export type { TableOfContentsProps };
export { TableOfContents };
