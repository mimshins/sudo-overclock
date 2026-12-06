import { act } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

const mount = (
  attributes: Readonly<Record<string, string>> = {},
): HTMLElement => {
  const host = document.createElement("soc-token-bucket");
  for (const [name, value] of Object.entries(attributes)) {
    host.setAttribute(name, value);
  }
  host.innerHTML = "<p>fallback</p>";
  document.body.replaceChildren(host);
  return host;
};

const press = (host: HTMLElement, label: string, times = 1): void => {
  const button = [...host.querySelectorAll("button")].find(
    candidate => candidate.textContent === `[${label}]`,
  );
  expect(button).toBeDefined();
  for (let i = 0; i < times; i += 1) act(() => button?.click());
};

const readout = (host: HTMLElement): string =>
  host.querySelector('[role="status"]')?.textContent ?? "";

const lit = (host: HTMLElement): number =>
  host.querySelectorAll("i[data-on]").length;

const count = (host: HTMLElement): string =>
  host.querySelector('[data-slot="token-bucket-count"]')?.textContent ?? "";

beforeAll(async () => {
  await import("./token-bucket.ts");
});

describe("<soc-token-bucket>", () => {
  it("replaces the fallback with a full bucket and labelled real buttons", () => {
    const host = mount();

    expect(host.textContent).not.toContain("fallback");
    expect(host.querySelectorAll("i")).toHaveLength(8);
    expect(lit(host)).toBe(8);
    expect(host.querySelector('[role="img"]')?.getAttribute("aria-label")).toBe(
      "8 of 8 tokens in the bucket",
    );
    expect(
      [...host.querySelectorAll("button")].map(button => button.textContent),
    ).toEqual(["[request]", "[burst]", "[tick]"]);
    expect(
      host.querySelector('[role="status"]')?.getAttribute("aria-live"),
    ).toBe("polite");
  });

  it("request spends a token and announces it", () => {
    const host = mount();
    const before = readout(host);

    press(host, "request");

    expect(lit(host)).toBe(7);
    expect(readout(host)).toBe("Accepted. One token spent; 7 of 8 remain.");
    expect(readout(host)).not.toBe(before);
  });

  it("refuses a request on an empty bucket and counts it", () => {
    const host = mount({ capacity: "2" });

    press(host, "request", 3);

    expect(lit(host)).toBe(0);
    expect(readout(host)).toMatch(/^Refused: the bucket is empty/u);
    expect(count(host)).toContain("refused 1");
  });

  it("burst spends five and reports the refused remainder", () => {
    const host = mount({ capacity: "8" });

    press(host, "burst");
    expect(lit(host)).toBe(3);
    expect(readout(host)).toBe(
      "Burst of 5: 5 accepted, 0 refused. 3 of 8 tokens remain.",
    );

    press(host, "burst");
    expect(lit(host)).toBe(0);
    expect(readout(host)).toMatch(/3 accepted, 2 refused/u);
    expect(count(host)).toContain("refused 2");
  });

  it("tick refills by `refill` and never past capacity", () => {
    const host = mount({ capacity: "5", refill: "3" });

    press(host, "burst");
    expect(lit(host)).toBe(0);

    press(host, "tick");
    expect(lit(host)).toBe(3);
    expect(readout(host)).toBe("Tick: 3 tokens returned. 3 of 5 now.");

    press(host, "tick");
    expect(lit(host)).toBe(5);

    press(host, "tick");
    expect(readout(host)).toBe(
      "Tick: the bucket was already full, so nothing was added.",
    );
  });

  it("reads capacity and refill from attributes, with defaults for bad values", () => {
    const host = mount({ capacity: "3", refill: "1" });
    expect(host.querySelectorAll("i")).toHaveLength(3);
    expect(count(host)).toContain("refill 1 per tick");

    const fallback = mount({ capacity: "0", refill: "x" });
    expect(fallback.querySelectorAll("i")).toHaveLength(8);
    expect(count(fallback)).toContain("refill 2 per tick");
  });
});
