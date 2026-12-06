/*
 * The projects shown on `/projects/`, in display order.
 *
 * Hand-maintained: add, reorder, or re-status an entry here. `repo` is the
 * public repository URL the card links to.
 */

import type { Project } from "../domain/project.ts";

const projects: readonly Project[] = [
  {
    name: "ork",
    summary:
      "Local orchestration harness for coding agents: hierarchical workflows in git-friendly YAML, run on your machine.",
    status: "active",
    stack: ["typescript"],
    repo: "https://github.com/mimshins/ork",
  },
  {
    name: "sudo-overclock",
    summary: "This site: a statically generated engineering blog.",
    status: "active",
    stack: ["typescript", "react", "next.js"],
    repo: "https://github.com/mimshins/sudo-overclock",
  },
  {
    name: "containerized-state",
    summary:
      "Fast and minimal state container which can be used and shared across every environment.",
    status: "active",
    stack: ["typescript"],
    repo: "https://github.com/mimshins/containerized-state",
  },
  {
    name: "react-design-tokens",
    summary:
      "An optimized theming solution that generates CSS custom properties from a typed design token map.",
    status: "shipped",
    stack: ["typescript", "react"],
    repo: "https://github.com/mimshins/react-design-tokens",
  },
  {
    name: "tiered-loader",
    summary: "Tiered module loading system inspired by Meta's approach.",
    status: "shipped",
    stack: ["typescript"],
    repo: "https://github.com/mimshins/tiered-loader",
  },
  {
    name: "utilityjs",
    summary:
      "A collection of useful JavaScript utility classes, functions, and React hooks.",
    status: "shipped",
    stack: ["typescript", "react"],
    repo: "https://github.com/mimshins/utilityjs",
  },
  {
    name: "figma-backup",
    summary:
      "A Node.js CLI to back up Figma files and store them as local .fig files.",
    status: "archived",
    stack: ["typescript", "node.js"],
    repo: "https://github.com/mimshins/figma-backup",
  },
];

export { projects };
