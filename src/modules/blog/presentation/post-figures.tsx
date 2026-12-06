"use client";

/*
 * PostFigures — client component.
 *
 * Renders nothing. After mount it finds each `[data-figure]` in the post body
 * and, when one nears the viewport, imports only that figure's module, which
 * defines its custom element. Until then (and without JavaScript) the
 * compiler's static fallback and guide stay in place (ADR-023).
 */

import { useEffect } from "react";

import { isFigureName, type FigureName } from "../domain/figures.ts";

const FIGURE_SELECTOR = '[data-slot="post-body"] [data-figure]';
const NEAR_VIEWPORT = "300px";

const figureModules: Record<FigureName, () => Promise<unknown>> = {
  "token-bucket": () => import("./figures/token-bucket.ts"),
};

const loadFigure = (figure: Element): void => {
  const name = figure instanceof HTMLElement ? figure.dataset["figure"] : null;

  if (isFigureName(name)) {
    // A failed import leaves the static fallback in place.
    figureModules[name]().catch(() => null);
  }
};

const PostFigures = () => {
  useEffect(() => {
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            entries => {
              for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                observer?.unobserve(entry.target);
                loadFigure(entry.target);
              }
            },
            { rootMargin: NEAR_VIEWPORT },
          );

    for (const figure of document.querySelectorAll(FIGURE_SELECTOR)) {
      if (observer === null) loadFigure(figure);
      else observer.observe(figure);
    }

    return () => {
      observer?.disconnect();
    };
  }, []);

  return null;
};

export { PostFigures };
