import { Glyph } from "@repo/shared/ui/glyph";
import { Heading } from "@repo/shared/ui/heading";
import { Leader } from "@repo/shared/ui/leader";
import type { ReactNode } from "react";

import { LinkButton } from "./link-button.tsx";
import { PAGES } from "./pages.ts";

import styles from "./page.module.css";

const HomeHero = () => (
  <section
    className={styles.hero}
    data-slot="home-hero"
  >
    <Leader>{PAGES.home.leader}</Leader>
    <Heading
      as="h1"
      size="h1"
      glow
      className={styles.title}
    >
      sudo-overclock
    </Heading>
    <p
      className={styles.subtitle}
      data-slot="home-subtitle"
    >
      $ cat /dev/brain &gt; engineering.log &amp;&amp; ./sudo-overclock --ship
    </p>
    <div
      className={styles.actions}
      data-slot="home-actions"
    >
      <LinkButton
        href="/blog/"
        variant="filled"
        color="phosphor"
        size="md"
      >
        read the blog
        <Glyph name="arrow" />
      </LinkButton>
      <LinkButton
        href="/about/"
        variant="soft"
        color="phosphor"
        size="md"
      >
        who am i
      </LinkButton>
    </div>
  </section>
);

type HomeSectionProps = {
  readonly leader: string;
  readonly href: string;
  readonly more: string;
  readonly children: ReactNode;
};

const HomeSection = ({ leader, href, more, children }: HomeSectionProps) => (
  <section
    className={styles.section}
    data-slot="home-section"
  >
    <Leader as="h2">{leader}</Leader>
    {children}
    <LinkButton
      href={href}
      variant="ghost"
      color="neutral"
      size="sm"
      className={styles.more}
    >
      {more}
      <Glyph name="arrow" />
    </LinkButton>
  </section>
);

export type { HomeSectionProps };
export { HomeHero, HomeSection };
