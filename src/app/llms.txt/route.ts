import { blogServices } from "@repo/modules/blog/presentation/blog-module";

import { tagPath } from "../pages.ts";
import {
  CONTENT_REVISION,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  SITE_VERSION,
} from "../site.ts";

export const dynamic = "force-static";

const GET = (): Response => {
  const posts = blogServices.listPosts();
  const tags = blogServices.listTags();

  const pages = [
    `- [Home](${SITE_URL}/): Landing page.`,
    `- [Blog](${SITE_URL}/blog/): All published posts.`,
    `- [Projects](${SITE_URL}/projects/): Open-source projects by the author.`,
    `- [About](${SITE_URL}/about/): About the author and the blog.`,
    `- [RSS feed](${SITE_URL}/feed.xml): Subscribe to new posts.`,
  ];

  const postLines = posts.map(
    post =>
      `- [${post.title}](${SITE_URL}/blog/posts/${post.slug}/): ${post.description}`,
  );

  const tagLines = tags.map(tag => `- [${tag}](${SITE_URL}${tagPath(tag)})`);

  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Version: v${SITE_VERSION} (content ${CONTENT_REVISION})`,
    "",
    "## Pages",
    "",
    ...pages,
    "",
    "## Posts",
    "",
    ...postLines,
    "",
    "## Tags",
    "",
    ...tagLines,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
};

export { GET };
