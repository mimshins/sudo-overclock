import { blogServices } from "@repo/modules/blog/presentation/blog-module";
import { PostList } from "@repo/modules/blog/presentation/post-list";
import { ProjectList } from "@repo/modules/projects/presentation/project-list";
import { projects } from "@repo/modules/projects/presentation/projects-module";
import { PhosphorField } from "@repo/shared/ui/phosphor-field";

import { HomeHero, HomeSection } from "./home-sections.tsx";
import { pageMetadata } from "./metadata.ts";
import { PAGES } from "./pages.ts";

import styles from "./page.module.css";

export const metadata = pageMetadata(PAGES.home);

const LATEST_POSTS = 3;
const SHOWN_PROJECTS = 4;

const HomePage = () => (
  <main
    id="main"
    className={`${styles.main} noise`}
    data-slot="home"
  >
    <PhosphorField />
    <HomeHero />
    <HomeSection
      leader="latest.log"
      href={PAGES.blog.path}
      more="all posts"
    >
      <PostList
        posts={blogServices.listPosts().slice(0, LATEST_POSTS)}
        titleAs="h3"
      />
    </HomeSection>
    <HomeSection
      leader="projects.md"
      href={PAGES.projects.path}
      more="all projects"
    >
      <ProjectList
        projects={projects.slice(0, SHOWN_PROJECTS)}
        titleAs="h3"
      />
    </HomeSection>
  </main>
);

export default HomePage;
