"use client";

/*
 * PhosphorField — client component.
 *
 * Renders the phosphor dot field described in `phosphor-field-session.ts`.
 * No `src` keeps the procedural home-page look; passing a `src` turns the
 * field into a pointillist sampling of that photo (blog page). Set
 * `glowOnHover` to false to render the field statically without the pointer
 * light-up.
 *
 * The field is decoration, so it stays out of the page's way: the session
 * starts once the document has loaded, and the `src` is preloaded at low
 * priority so it never competes with fonts, styles, or content images.
 */

import { cx } from "@repo/shared/lib/cx";
import { PhosphorSession } from "@repo/shared/ui/phosphor-field-session";
import { useEffect, useRef } from "react";
import { preload } from "react-dom";

import styles from "./phosphor-field.module.css";

type PhosphorFieldProps = {
  readonly src?: string;
  readonly className?: string;
  /** Light dots toward phosphor as the pointer approaches (default on). */
  readonly glowOnHover?: boolean;
};

const PhosphorField = ({
  src,
  className,
  glowOnHover = true,
}: PhosphorFieldProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  if (src !== undefined) preload(src, { as: "image", fetchPriority: "low" });

  useEffect(() => {
    const canvas = canvasRef.current;
    let session: PhosphorSession | null = null;

    const themeObserver = new MutationObserver(() => {
      session?.refreshColors();
    });

    const start = (): void => {
      if (canvas === null) return;

      try {
        session = new PhosphorSession(canvas, src ?? null, glowOnHover);
      } catch {
        return;
      }

      session.start();
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    };

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      themeObserver.disconnect();
      session?.stop();
    };
  }, [src, glowOnHover]);

  return (
    <div
      className={cx(styles.frame, className)}
      aria-hidden="true"
      data-slot="phosphor-field-frame"
    >
      <canvas
        ref={canvasRef}
        className={styles.field}
        aria-hidden="true"
        data-slot="phosphor-field"
      />
    </div>
  );
};

export type { PhosphorFieldProps };
export { PhosphorField };
