import { cx } from "@repo/shared/lib/cx";
import type { PolymorphicProps } from "@repo/shared/lib/polymorphic";
import type * as React from "react";

import styles from "./card.module.css";

type CardProps<T extends React.ElementType = "div"> = PolymorphicProps<
  T,
  object
>;

const Card = <T extends React.ElementType = "div">({
  className,
  children,
  as,
  ...rest
}: CardProps<T>) => {
  const Component: React.ElementType = as ?? "div";

  return (
    <Component
      className={cx(styles.card, className)}
      {...rest}
      data-slot="card"
    >
      {children}
    </Component>
  );
};

export type { CardProps };
export { Card };
