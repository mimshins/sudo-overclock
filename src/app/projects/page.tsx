import { ProjectList } from "@repo/modules/projects/presentation/project-list";
import { projects } from "@repo/modules/projects/presentation/projects-module";
import { Heading } from "@repo/shared/ui/heading";
import { Leader } from "@repo/shared/ui/leader";
import { PhosphorField } from "@repo/shared/ui/phosphor-field";

import { pageMetadata } from "../metadata.ts";
import { PAGES } from "../pages.ts";

import styles from "./projects.module.css";

export const metadata = pageMetadata(PAGES.projects);

const ProjectsPage = () => (
  <main
    id="main"
    className={`${styles.main} noise`}
    data-slot="projects"
  >
    <PhosphorField glowOnHover={false} />
    <Leader>{PAGES.projects.leader}</Leader>
    <Heading
      as="h1"
      size="h1"
      glow
      className={styles.title}
    >
      projects
    </Heading>
    <ProjectList
      projects={projects}
      className={styles.list}
    />
  </main>
);

export default ProjectsPage;
