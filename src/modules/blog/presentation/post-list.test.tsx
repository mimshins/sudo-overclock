import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PostList } from "./post-list.tsx";

const posts = [
  {
    id: "a",
    slug: "a",
    title: "A",
    date: "2026-01-01",
    description: "",
    tags: [],
    readingTimeMinutes: 1,
    cover: { svg: "<rect/>", alt: "A rect", focus: 0.25 },
  },
];

describe("PostList", () => {
  it("hands the cover's focal point to the stylesheet that windows it", () => {
    const { container } = render(<PostList posts={posts} />);

    const cover = container.querySelector<HTMLElement>(
      '[data-slot="post-card-cover"]',
    )!;
    expect(cover.style.getPropertyValue("--post-card-cover-focus")).toBe(
      "0.25",
    );
    expect(cover.querySelector("svg")!.getAttribute("viewBox")).toBe(
      "0 0 600 400",
    );
  });
});
