/*
 * <soc-token-bucket> — an interactive figure (ADR-023).
 *
 * A framework-free custom element in the light DOM. It is deterministic and
 * steps only on input: `request` spends a token, `burst` makes five requests,
 * `tick` returns `refill` tokens up to `capacity`. Attributes: `capacity`
 * (default 8) and `refill` (default 2). Loaded on demand by `PostFigures`;
 * importing this module defines the element once.
 */

import styles from "./token-bucket.module.css";

const DEFAULT_CAPACITY = 8;
const DEFAULT_REFILL = 2;
const BURST_SIZE = 5;

const positiveInteger = (value: string | null, fallback: number): number => {
  const parsed = Math.trunc(Number(value ?? ""));
  return parsed >= 1 ? parsed : fallback;
};

const bracket = (glyph: string): HTMLSpanElement => {
  const span = document.createElement("span");
  span.setAttribute("aria-hidden", "true");
  span.textContent = glyph;
  return span;
};

const element = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  slot: string,
): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = className;
  node.dataset["slot"] = slot;
  return node;
};

class TokenBucketElement extends HTMLElement {
  static observedAttributes = ["capacity", "refill"];

  #capacity = DEFAULT_CAPACITY;
  #refill = DEFAULT_REFILL;
  #tokens = DEFAULT_CAPACITY;
  #refused = 0;
  #mounted = false;
  #slots = element("div", styles["slots"] ?? "", "token-bucket-slots");
  #count = element("p", styles["count"] ?? "", "token-bucket-count");
  #readout = element("p", styles["readout"] ?? "", "token-bucket-readout");

  connectedCallback(): void {
    if (this.#mounted) return;
    this.#mounted = true;

    const root = element("div", styles["root"] ?? "", "token-bucket");
    const controls = element(
      "div",
      styles["controls"] ?? "",
      "token-bucket-controls",
    );

    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", "Token bucket controls");
    controls.append(
      this.#button("request", () => {
        this.#request();
      }),
      this.#button("burst", () => {
        this.#burst();
      }),
      this.#button("tick", () => {
        this.#tick();
      }),
    );
    this.#slots.setAttribute("role", "img");
    this.#readout.setAttribute("role", "status");
    this.#readout.setAttribute("aria-live", "polite");

    root.append(this.#slots, this.#count, controls, this.#readout);
    this.replaceChildren(root);
    this.#reset();
  }

  attributeChangedCallback(): void {
    if (this.#mounted) this.#reset();
  }

  #button(label: string, onClick: () => void): HTMLButtonElement {
    const button = element(
      "button",
      styles["button"] ?? "",
      "token-bucket-button",
    );
    button.type = "button";
    button.append(bracket("["), label, bracket("]"));
    button.addEventListener("click", onClick);
    return button;
  }

  #reset(): void {
    this.#capacity = positiveInteger(
      this.getAttribute("capacity"),
      DEFAULT_CAPACITY,
    );
    this.#refill = positiveInteger(this.getAttribute("refill"), DEFAULT_REFILL);
    this.#tokens = this.#capacity;
    this.#refused = 0;
    this.#paint(
      `The bucket is full: ${this.#capacity} of ${this.#capacity} tokens.`,
    );
  }

  #spend(): boolean {
    if (this.#tokens === 0) {
      this.#refused += 1;
      return false;
    }
    this.#tokens -= 1;
    return true;
  }

  #request(): void {
    this.#paint(
      this.#spend()
        ? `Accepted. One token spent; ${this.#tokens} of ${this.#capacity} remain.`
        : "Refused: the bucket is empty. Wait for a tick.",
    );
  }

  #burst(): void {
    let accepted = 0;
    for (let i = 0; i < BURST_SIZE; i += 1) {
      if (this.#spend()) accepted += 1;
    }
    this.#paint(
      `Burst of ${BURST_SIZE}: ${accepted} accepted, ${BURST_SIZE - accepted} refused. ${this.#tokens} of ${this.#capacity} tokens remain.`,
    );
  }

  #tick(): void {
    const before = this.#tokens;
    this.#tokens = Math.min(this.#capacity, before + this.#refill);
    const added = this.#tokens - before;
    this.#paint(
      added === 0
        ? "Tick: the bucket was already full, so nothing was added."
        : `Tick: ${added} ${added === 1 ? "token" : "tokens"} returned. ${this.#tokens} of ${this.#capacity} now.`,
    );
  }

  #paint(message: string): void {
    this.#slots.replaceChildren(
      ...Array.from({ length: this.#capacity }, (_, index) => {
        const slot = document.createElement("i");
        slot.className = styles["slot"] ?? "";
        if (index < this.#tokens) slot.dataset["on"] = "";
        return slot;
      }),
    );
    this.#slots.setAttribute(
      "aria-label",
      `${this.#tokens} of ${this.#capacity} tokens in the bucket`,
    );
    this.#count.textContent = `${this.#tokens} / ${this.#capacity} tokens · refill ${this.#refill} per tick · refused ${this.#refused}`;
    this.#readout.textContent = message;
  }
}

if (customElements.get("soc-token-bucket") === undefined) {
  customElements.define("soc-token-bucket", TokenBucketElement);
}

export { TokenBucketElement };
