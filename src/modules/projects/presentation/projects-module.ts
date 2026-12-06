/*
 * Projects module composition root (server-safe).
 *
 * The one place that hands the module's content to pages. The list is static
 * and has no use cases beyond "show it in order", so there is no application
 * service between the content and its presentation.
 */

import { projects } from "../content/projects.ts";

export { projects };
