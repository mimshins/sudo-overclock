/*
 * Domain types for the projects showcase.
 *
 * Pure types; imports nothing outside the module.
 */

type ProjectStatus = "active" | "shipped" | "archived";

type Project = {
  readonly name: string;
  readonly summary: string;
  readonly status: ProjectStatus;
  readonly stack: readonly string[];
  readonly repo: string;
};

export type { Project, ProjectStatus };
