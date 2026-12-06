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
});
