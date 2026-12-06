import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PostCover } from "./post-cover.tsx";

const cover = { svg: '<rect id="cover-x-a"/>', alt: "A rect", focus: 1 };

describe("PostCover", () => {
  it("renders the full 3:2 canvas with its alt as the accessible name", () => {
    render(<PostCover cover={cover} />);

    const svg = screen.getByRole("img", { name: "A rect" });
    expect(svg.getAttribute("viewBox")).toBe("0 0 600 400");
    expect(svg.querySelector("#cover-x-a")).not.toBeNull();
  });

  it("slides the 4:3 thumb window to the focal point", () => {
    render(
      <PostCover
        cover={cover}
        crop="thumb"
      />,
    );

    const [x, , width] = screen
      .getByRole("img")
      .getAttribute("viewBox")!
      .split(" ")
      .map(Number);
    expect(width).toBeCloseTo(533.333, 2);
    expect(x).toBeCloseTo(600 - 533.333, 2);
  });
});
