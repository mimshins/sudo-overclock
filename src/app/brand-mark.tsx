import { cx } from "@repo/shared/lib/cx";

import styles from "./brand-mark.module.css";

type BrandMarkProps = {
  readonly className?: string;
};

const CHEVRON =
  "M1 3h2v1h-2zM2 4h2v1h-2zM3 5h2v1h-2zM4 6h2v1h-2zM5 7h2v1h-2zM4 8h2v1h-2zM3 9h2v1h-2zM2 10h2v1h-2zM1 11h2v1h-2z";

const BrandMark = ({ className }: BrandMarkProps) => (
  <svg
    className={cx(styles.mark, className)}
    viewBox="0 3 16 9"
    aria-hidden="true"
    focusable="false"
    data-slot="brand-mark"
  >
    <path d={CHEVRON} />
    <path
      className={styles.far}
      d="M8 3h1v9h-1z"
      opacity="0.25"
    />
    <path
      className={styles.near}
      d="M10 3h1v9h-1z"
      opacity="0.55"
    />
    <path
      className={styles.cursor}
      d="M12 3h3v9h-3z"
    />
  </svg>
);

export type { BrandMarkProps };
export { BrandMark };
