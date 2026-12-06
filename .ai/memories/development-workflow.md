---
description:
  Commands, gates, and the change workflow. Read before starting work and before
  handing off.
last-verified: 2026-12-06
---

# Development workflow

Commands and troubleshooting: [`docs/runbook.md`](../../docs/runbook.md). The
contribution flow: [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

- Route the change: architectural or trade-off → spec + RFC
  ([write-an-rfc](../skills/write-an-rfc/SKILL.md)); UI → design brief
  ([design-a-feature](../skills/design-a-feature/SKILL.md)); otherwise implement
  directly.
- Verify: `pnpm check:lint` + `pnpm test`; `pnpm build` when the compiler,
  content, or app changed. oxlint runs with `--deny-warnings`: a warning fails
  the check, so restructure rather than leave one.
- `pnpm install` sets `core.hooksPath=.githooks`; `pre-push` runs
  `pnpm check:lint` and `pnpm test`. Never bypass with `--no-verify` unless the
  author asks.
- No AI or agent attribution in commit messages (no `Co-Authored-By:` for a
  model, no "Generated with …"); the `commit-msg` hook rejects it.
- Scripts are wireit tasks with declared `files`/`output`; a file a script reads
  must be covered by its `files` globs or the task will skip stale. Force a
  fresh run with `rm -rf .wireit` (`WIREIT_CACHE=none` alone still skips
  unchanged scripts).
- Code, public-asset, build-config, or dependency changes carry a changeset
  (`pnpm changesets:create`; `pnpm changesets:empty` if internal). Posts and
  docs do not. Bump rules: `docs/runbook.md#release`
  ([ADR-009](../../decisions/ADR-009-changesets-semver-releases.md)); never
  `major` while on `0.x`.
- Code reaches the site only through a release (merging the version PR); a push
  that changes posts deploys them on the latest release's code
  ([ADR-012](../../decisions/ADR-012-release-gated-code-deploys.md)).
- Before merging the version PR, approve its held `ci` run and wait for green;
  merged first, the run is recorded as a failure (`docs/runbook.md#release`).
- Before handing off:
  [knowledge-drift-sync](../skills/knowledge-drift-sync/SKILL.md); resolve
  working memories tied to the change.
- **Approval gate:** never `git add`, `commit`, or `push` unless the author
  asks. Stop after verification and hand over the diff. The reviewer agent runs
  on request.
