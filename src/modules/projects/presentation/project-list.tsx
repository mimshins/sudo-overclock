/*
 * ProjectList — server component.
 *
 * Renders projects as cards that link to their repositories. The status glyph
 * is decorative; the status word beside it carries the meaning.
 */

import { cx } from "@repo/shared/lib/cx";
import { Card } from "@repo/shared/ui/card";
import { Glyph, type GlyphName } from "@repo/shared/ui/glyph";

import type { Project, ProjectStatus } from "../domain/project.ts";

import styles from "./project-list.module.css";

type ProjectListProps = {
  readonly projects: readonly Project[];
  readonly titleAs?: "h2" | "h3";
  readonly className?: string;
};

const STATUS_GLYPH: Record<ProjectStatus, GlyphName> = {
  active: "block",
  shipped: "dot",
  archived: "ring",
};

const ProjectList = ({
  projects,
  titleAs: Title = "h2",
  className,
}: ProjectListProps) => (
  <ul
    className={cx(styles.list, className)}
    data-slot="project-list"
  >
    {projects.map(project => (
      <li
        key={project.name}
        className={styles.item}
        data-slot="project-list-item"
      >
        <Card
          as="a"
          href={project.repo}
          target="_blank"
          rel="noreferrer"
          className={styles.card}
        >
          <div
            className={styles.header}
            data-slot="project-card-header"
          >
            <Title
              className={styles.name}
              data-slot="project-card-name"
            >
              {project.name}
            </Title>
            <span
              className={styles.status}
              data-status={project.status}
              data-slot="project-card-status"
            >
              <Glyph name={STATUS_GLYPH[project.status]} />
              {project.status}
            </span>
          </div>
          <span
            className={styles.summary}
            data-slot="project-card-summary"
          >
            {project.summary}
          </span>
          <span
            className={styles.stack}
            data-slot="project-card-stack"
          >
            {project.stack.join(" · ")}
          </span>
          <span
            className={styles.repo}
            data-slot="project-card-repo"
          >
            {project.repo.replace("https://", "")}
            <Glyph name="external" />
          </span>
        </Card>
      </li>
    ))}
  </ul>
);

export type { ProjectListProps };
export { ProjectList };
