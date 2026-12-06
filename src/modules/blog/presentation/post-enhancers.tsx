/*
 * PostEnhancers — server component.
 *
 * Mounts the client enhancers that upgrade a compiled post body in place:
 * copy buttons on code blocks, progressive images, and interactive figures.
 * Each renders nothing of its own; render this once beside `PostBody`.
 */

import { CodeCopy } from "./code-copy.tsx";
import { PostFigures } from "./post-figures.tsx";
import { PostImages } from "./post-images.tsx";

const PostEnhancers = () => (
  <>
    <CodeCopy />
    <PostImages />
    <PostFigures />
  </>
);

export { PostEnhancers };
