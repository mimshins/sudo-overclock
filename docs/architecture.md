# Architecture

Authoritative guide to sudo-overclock's structure, boundaries, and conventions.
`AGENTS.md` indexes it; this file holds the detail.

## Project Layout

The codebase follows a DDD-inspired, layered module structure. Every module has
the same internal shape so refactoring and module extraction stay predictable.

```
src/
  app/                  # Composition root (Next.js App Router routes)
                        # ONLY assembles pages from module presentation.
                        # No business logic, no direct module access.
  shared/               # Cross-cutting primitives, no domain knowledge
    ui/                 # Reusable, themable UI primitives (Button, Heading…)
                        #   Each in its own kebab-case folder with co-located
                        #   .module.css. NO barrel files.
    lib/                # Framework-agnostic helpers (polymorphic, DI context…)
  modules/
    <module-name>/
      domain/           # Pure types, value objects, domain events.
                        # No imports outside the module.
      application/      # Use cases, application services, ports.
                        #   ports/  — interfaces for adapters the module needs
                        #              from the outside (persistence, peers).
                        # May import shared/ + own domain/.
      infrastructure/   # Concrete adapters (compiler, file IO, peer bindings).
                        # May import shared/ + own domain/ + own application/.
      presentation/     # React components rendered by app/.
                        # May import shared/ + own application/ + own domain/.
                        # NEVER imports own infrastructure/ — gets it via DI.
      content/          # (Optional) module-owned resources:
                          content/raw/      — source markdown
                          content/compiled/ — generated TS
                          content/drafts/   — in-progress posts (excluded from build)
```

A module has only the layers it needs. `modules/blog/` has all of them.
`modules/projects/` is a hand-maintained list with no use cases, so it is
`domain/` (the `Project` type), `content/projects.ts` (the list), and
`presentation/` (`ProjectList`, plus `projects-module.ts`, the composition file
that hands the list to `app/`); add `application/` when it gains logic.

## Module Boundaries (DDD / Clean Architecture)

- **Inner layers never import outer layers.** `domain/` is the most inner,
  `presentation/` is the most outer. Cross-layer arrows point inward only.
- **Peer modules do NOT import each other directly.** Module A talks to Module B
  via B's `application/ports/` interface. B's `infrastructure/` provides the
  adapter. The composition root (`app/`) wires the actual implementation in.
- **Boundaries are enforced by `oxlint`'s `no-restricted-imports`** with a
  per-folder override. See `oxlint.config.ts`.

### Layer import rules

- `app/` is the composition root. It composes routes from
  `modules/*/presentation/` and may import from `@repo/shared/*`. It does NOT
  import `modules/*/domain/`, `application/`, or `infrastructure/` directly.
- `shared/` has no domain knowledge. It imports nothing from `modules/`.
- `modules/<x>/domain/` imports nothing outside the module.
- `modules/<x>/application/` may import `shared/` and own `domain/`. It may
  declare **ports** (TS interfaces) under `application/ports/` for any external
  dependency (persistence, peer modules, time, randomness).
- `modules/<x>/infrastructure/` provides the concrete adapters that satisfy the
  ports. It may import `shared/`, own `domain/`, own `application/`, and bind to
  peer modules through their `application/ports/` — never by reaching into a
  peer's `infrastructure/` or `presentation/`.
- `modules/<x>/presentation/` consumes application services (and
  context-injected adapters) to render React components. It NEVER imports its
  own `infrastructure/` directly — the composition root wires the adapter. The
  single exception is a `*-provider.tsx` / `*-module.ts` file (the module's
  composition root).
- `modules/<x>/content/` (when present) is owned by that module. Markdown goes
  in `content/raw/`, generated artifacts in `content/compiled/`, drafts in
  `content/drafts/`.

## Naming

- **Folders and component files use kebab-case.** A component lives in
  `shared/ui/<kebab-name>.tsx` with a co-located `<kebab-name>.module.css`. The
  flat layout keeps path aliases short (`@repo/shared/ui/button` resolves to a
  single file via a wildcard `paths` entry). Use a sub-folder only when the
  component has sub-files (e.g. multiple variants).
- **Component identifiers are PascalCase** in code (`Button`, `Heading`) even
  though the file is kebab-case (`button.tsx`).
- **No barrel files** (`index.ts`) except where an interface boundary actually
  needs one (e.g. a module's public API surface to other modules).
- **Aliases are scoped:**
  - `@repo/app/*` → `./src/app/*`
  - `@repo/shared/*` → `./src/shared/*`
  - `@repo/modules/*` → `./src/modules/*`
- **Inside a module, use relative imports** (`./types`, `../domain/post.ts`).
  This makes refactors and module extraction trivial — moving the folder keeps
  inner imports intact.
- **The `shared/` layer is the exception.** Files inside `src/shared/**` may
  only reference each other through aliases (`@repo/shared/lib/cx`,
  `@repo/shared/ui/button`). The internal `lib/` ↔ `ui/` boundary is treated as
  a cross-package reference: components always import helpers via the alias,
  never via `../lib/...`. This keeps `shared/` portable — extracting it into a
  separate package is mechanical.
- **Across module layers, use relative imports too** — never reach for an alias
  from inside a module. Cross-module references go through aliases.

## Dependency Injection

A small `shared/lib/create-context.ts` exports `createContext<T>()` that
produces a typed React context plus a `useContext` hook. Modules declare ports
(TS interfaces) in `application/ports.ts`; consumers in `presentation/` pull
implementations through context. The composition root in `app/` is the only
place that knows about concrete implementations.

## Content Pipeline

The project uses a two-stage content pipeline, owned by `modules/blog/`:

1. **Raw Content** (`modules/blog/content/raw/**/*.md`) — source markdown.
2. **Compiled Content** (`modules/blog/content/compiled/`) — structured,
   processed content ready for consumption.

The compiler lives at `modules/blog/infrastructure/compiler/` and uses
Unified.js, Rehype, and Remark plugins. It is invoked from a build-time script
(`scripts/compile.ts`) and writes to `modules/blog/content/compiled/`.
`pnpm build` depends on `pnpm compile` through wireit, which re-runs it only
when its inputs changed.

Drafts live in `modules/blog/content/drafts/<slug>/` — a sibling of `raw/`. The
compiler globs only `raw/**`, so drafts are excluded from the build for free.
See [`docs/authoring.md`](./authoring.md).

Pipeline stages: `compile.ts` orchestrates (walks `raw/**`, schedules posts,
writes the compiled module); `compile-post.ts` compiles one post and reads its
front matter through `../frontmatter.ts` (shared with the authoring CLI; YAML
1.2 via `yaml`, so unquoted dates stay strings); `pipeline.ts` runs remark-parse
→ remark-gfm → remark-rehype → figure fences → Shiki → assets → headings →
rehype-stringify; `reading-time.ts` estimates reading time; `headings.ts` adds
anchors and TOC; `assets.ts` resolves and rewrites images; `image-optimizer.ts`
hashes and encodes them; `image-store.ts` / `image-sidecar.ts` keep encoded
variants between runs; `concurrency.ts` bounds the CPU-bound work. An optional
`cover` front matter block is resolved by `compile-post.ts` and run through
`../cover.ts`, a pure validator shared with the authoring preflight: it parses
the SVG (happy-dom), rejects forbidden elements and attributes, locks every
paint value to the semantic-token allow-list, requires `viewBox="0 0 600 400"`,
and namespaces ids. The result is stored on the compiled post as
`cover: { svg, alt, focus }` and mapped to `Post.frontmatter.cover` /
`PostSummary.cover`
([ADR-022](../decisions/ADR-022-phosphor-collage-covers.md)). `figures.ts` turns
the `chart`, `diagram`, and `figure` fenced blocks (YAML) into `<figure>` markup
(one renderer per fence in `fence-chart.ts`, `fence-diagram.ts`, and
`fence-figure.ts`, over the shared spec helpers in `fence-spec.ts`) and swaps
them into the tree as raw nodes — the only raw nodes the pipeline emits, since
raw HTML in markdown is still dropped. Diagrams reuse the cover validator with a
free `viewBox` and a fixed class list; interactive figure names come from the
pure registry in `domain/figures.ts`, and the presentation layer loads each
figure's custom element on demand
([ADR-023](../decisions/ADR-023-post-figure-kit.md)).

Two compiler-level details are worth knowing. **Shiki grammars load lazily**:
the highlighter starts with none, and each post's fences are scanned
(`collectFenceLanguages`) so only the languages it uses are loaded — cold start
and memory track the content, not the supported-language list. **Work is
bounded**: `withPipelineSlot` caps concurrent post compilations at
`availableParallelism()`, and `withEncodeSlot` caps image encodes at roughly
half the cores (independent limiters, so nesting cannot deadlock). Post
compilation is synchronous main-thread work, so it is bounded for memory, not
parallelized; image encoding is the CPU-heavy stage and is where concurrency
pays off.

## Assets and Code Blocks

**Images, fonts, and any binary asset** the markdown needs are co-located with
the post:

```
modules/blog/content/raw/
  hello-world/
    hello-world.md
    diagram.png
    hero.svg
  another-post/
    another-post.md
```

In markdown, reference them with relative paths:

```md
![diagram](./diagram.png)
```

The compiler resolves `./diagram.png` against the post's directory, prepares the
file into Next.js's `public/posts/<slug>/`, and rewrites the markup. Authors
never touch `public/` directly — the compiler owns that.

**Local raster images are content-addressed and optimized at build time**
(`infrastructure/compiler/image-optimizer.ts`):

- Each image is transcoded to **AVIF** (q55) and **WebP** (q80) with a fallback
  in its original format (JPEG q82, or PNG when the source has alpha); EXIF
  orientation is applied and images are downscaled to a **2048 px** maximum
  width (never upscaled).
- Variants are written as `<basename>.<hash>.<ext>`, where the hash is
  `sha256(source bytes + transform parameters)`. Hashing the **source**, not the
  encoded output, keeps filenames stable across machines and libvips versions.
- A local raster image becomes
  `<picture data-slot="post-picture"><source type="image/avif">…<source type="image/webp">…<img …></picture>`.
  The `<img>` carries intrinsic `width`/`height`, `loading="lazy"`,
  `decoding="async"`, and `data-slot="post-image"`.
- The three formats encode in parallel from one shared pipeline, and how many
  encodes run at once is derived from `os.availableParallelism()` (roughly half
  the cores, since libvips already multithreads a single operation).
  `SOC_IMAGE_CONCURRENCY` overrides it; see
  `infrastructure/compiler/concurrency.ts`.
- Encoded variants are kept in a persistent, content-addressed **image store**
  at `node_modules/.cache/sudo-overclock/images/<encoder>/` (`image-store.ts`),
  keyed by the same hash ([ADR-011](../decisions/ADR-011-build-caching.md)).
  Each entry holds the variants plus a `<hash>.json` sidecar (formats, fallback
  extension, width, height), so an unchanged image is copied into
  `public/posts/<slug>/` with no decode or encode. `<encoder>` is the `sharp` +
  libvips version, so an upgrade starts a fresh store without changing URLs.
  Writes are atomic (temp file + rename, sidecar last); a corrupt or incomplete
  entry is a miss. Entries unused for 30 days and other encoder directories are
  pruned at the end of each compile. Store failures only warn. The root is
  injected through `CompileOptions.imageCacheDir` (`scripts/compile.ts` sets it;
  `null` disables it).

The intrinsic dimensions reserve layout space so images are CLS-free **before
hydration and without JavaScript**; `PostImages` (a client component) wraps the
`<picture>` in a skeleton frame and fades the image in as pure progressive
enhancement. `picture { display: contents }` keeps the wrapper
layout-transparent.

**SVG** is copied with a hash but not transcoded; **animated** images are passed
through unchanged. External/root-relative images are left untouched. A file that
cannot be decoded or encoded is copied as-is under a hashed name, emitted as a
plain `<img>` without dimensions, and the compiler warns on stderr — the build
never fails for an image.

**Code blocks** are highlighted at build time by **Shiki**, with a custom theme
derived from our token palette (green-mono). Output is static HTML — zero
runtime JS for the highlight itself.

## Styling Strategy

- **Tailwind CSS** — used for design tokens, CSS variables, and its preflight
  reset; not for utility classes.
- **CSS Modules** — primary styling solution for components.
- **BaseUI** — component library for UI primitives.
- **Vendor prefixes are generated, never hand-written.** The Next build runs
  every stylesheet (CSS Modules included) through Lightning CSS against the
  `browserslist` targets pinned in `package.json`: Next's own "baseline widely
  available" defaults, kept in step by `src/app/browser-targets.test.ts`, which
  fails after a Next upgrade moves them so the change is a deliberate edit.
  Write standard properties only; stylelint (`property-no-vendor-prefix`,
  `value-no-vendor-prefix`) rejects hand-written prefixes, except non-standard
  properties with no unprefixed form (`-webkit-font-smoothing`). No
  autoprefixer: Tailwind's PostCSS plugin skips files without Tailwind at-rules,
  and the build already prefixes the rest.

### Token Naming

CSS custom properties live in `src/app/globals.css` in three layers: primitives
and semantic roles in `:root` (with dark overrides), re-exported under Tailwind
v4 names in `@theme inline`, which is also the only home of spacing, radius, and
breakpoints. Primitive hues use `--color-<hue>-<step>` (e.g.
`--color-phosphor-500`). The full inventory, naming rules, and extension rules
are in [`design-system.md`](./design-system.md).

There is no `--token-*` prefix. The token system itself is the single source of
truth.

Components in `shared/ui/**` and `modules/*/presentation/**` consume semantic
tokens directly via `var(--color-phosphor)` etc. Hex colors and ad-hoc values
belong in `globals.css` only.

### Component Conventions

- **Shared primitives live in `src/shared/ui/<kebab>.tsx`** with a co-located
  `<kebab>.module.css`. Module-scoped components live in
  `src/modules/<x>/presentation/`. App routes live in `src/app/`.
- Components reference **semantic tokens** (`--color-phosphor`,
  `--color-foreground`) in their CSS Modules. They never inline hex.
- Variant props (`variant="outlined" | "ghost"`) map to CSS Module classes
  composed with **`cx`** (`@repo/shared/lib/cx`, a `clsx` wrapper). Look up the
  existing `@base-ui/react` usage pattern in `shared/ui/button.tsx` for the
  template.
- **Variant and size classes override local CSS custom properties — they never
  duplicate property declarations.** The base class declares every property
  exactly once and consumes the local variables; each variant/size class only
  sets those variables. This keeps states (`:hover`, `:active`) and layout
  centralized so adding a new variant means setting a handful of variables, not
  re-declaring the whole rule set:

  ```css
  .heading {
    font-size: var(--heading-size);
    line-height: var(--heading-line-height);
    color: var(--heading-color);
  }

  .sizeH1 {
    --heading-size: var(--typography-h1-size);
    --heading-line-height: var(--typography-h1-leading);
  }

  .variantPhosphor {
    --heading-color: var(--color-phosphor);
  }
  ```

- **Every HTML layer that exposes a `className` hook carries a
  `data-slot="<name>"` attribute.** Slots give consumers and global styles a
  stable hook (e.g. `img[data-slot="post-image"]`) without descending into a
  component's internals.
- CSS Module imports return `string | undefined` per key (because of
  `noUncheckedIndexedAccess`). `cx` accepts `undefined` directly, so **do not**
  defensively write `styles.foo ?? ""` — pass the value straight into
  `cx(styles.foo, …)`.
- Button affordance text uses ASCII brackets: `[ read more ]`, `[ ok ]`.

## Static Generation

Next.js is configured for Static Site Generation (SSG). All blog content is
pre-rendered at build time. The site stays on Next.js
([ADR-024](../decisions/ADR-024-stay-on-nextjs.md)); the ADR lists what would
reopen that.

### Page metadata and share cards

Every route builds its metadata with `pageMetadata` / `articleMetadata`
(`src/app/metadata.ts`): title, description, `alternates.canonical`, and a full
`openGraph` + `twitter` set. Next.js merges metadata shallowly — a page's
`openGraph` replaces the layout's — so pages never hand-write those objects.
Paths are normalised to a leading and trailing slash. Each route with a path
points `og:image` at its own card, `<path>og.png`; pages without a path (404)
fall back to the home card. The route table in `src/app/pages.ts` holds each
static page's path, title, Leader label, description, and card background once,
for both the page and its card; `postPath` / `tagPath` build the dynamic paths
with the segment percent-encoded (tags are free text).

Cards are `og.png/route.tsx` route handlers (`force-static`, like `feed.xml`)
that call `renderOgCard` (`src/app/og-card.tsx`). They are plain route handlers
rather than `opengraph-image.tsx` files because a static export writes those
without a file extension, which GitHub Pages serves as
`application/octet-stream` ([ADR-018](../decisions/ADR-018-og-share-cards.md)).
The pure parts live in `shared/lib/`: `dot-painter.ts` paints the dot layer into
an RGBA buffer from a `DotStyle` (the live field's styles satisfy it, so the
card passes them with its overrides), and `css-tokens.ts` resolves `:root`
custom properties from stylesheet text (`var()` substitution, simple `calc()`).
`src/app/og-theme.ts` reads `globals.css` and maps the dark tokens the card
draws, including `--display-glow` and `--display-strike`; `og-card.tsx` sets the
text with next/og using build-only TTF copies of the two faces in
`src/app/fonts/` (Satori cannot read woff2) and loads the theme, fonts, and each
background's dot layer once per build worker. A new route adds an entry to
`pages.ts` and an `og.png/route.tsx` beside its `page.tsx`. Look and rules:
[`imagery.md`](./imagery.md#share-cards-open-graph).

## Comments

Code explains itself through names and structure; comments are the exception.
Two kinds are standard:

- **File-header doc comments** that open scripts (`scripts/**`) and
  infrastructure modules, stating the file's job and its contract.
- **Constraint comments**: one or two lines where the code cannot express a
  non-obvious reason (a workaround, a platform quirk, a visual constraint such
  as box-drawing glyphs needing `letter-spacing: 0` to join).

Everything else — narrating what the code does, commented-out code, TODOs
without a tracked item — does not belong in the source.

## Circular Dependencies

The project uses oxlint's `import/no-cycle` rule to detect circular dependencies
as part of `pnpm check:lint`.

## Testing Strategy

Tests run on **Vitest** (`pnpm test`, wireit-cached) in two projects defined in
`vitest.config.ts` ([ADR-013](../decisions/ADR-013-component-testing.md)):

| Project | Files                                   | Environment | For                                                                     |
| ------- | --------------------------------------- | ----------- | ----------------------------------------------------------------------- |
| `node`  | `src/**/*.test.ts`, `test/**/*.test.ts` | Node        | compiler, authoring CLI, image store, domain logic; git hooks (`test/`) |
| `ui`    | `src/**/*.test.tsx`                     | happy-dom   | components, with React Testing Library and jest-dom                     |

- Tests live beside the code they cover.
- Component tests query the way a reader does — by role, accessible name, label,
  or text — and interact through `@testing-library/user-event`. They do not
  assert generated class names or exact markup; `data-slot` hooks and ARIA
  attributes are contracts and may be asserted.
- Next.js modules (`next/navigation`, …) are mocked with `vi.mock`; build-time
  env is stubbed with `vi.stubEnv`.
- `src/shared/ui/css-module-contract.test.ts` checks every CSS Module
  statically: each local custom property a module sets must be read in that
  module, and each `styles.<name>` a component uses must exist. It is what keeps
  variant and size props from silently doing nothing.
- No end-to-end tests (static site); the static export is verified by
  `pnpm build` in CI.

## Performance Considerations

- All content is pre-rendered (SSG).
- Local images carry intrinsic `width`/`height` (CLS-free), `loading="lazy"`,
  `decoding="async"`, and a skeleton placeholder until load. They are served as
  content-hashed AVIF/WebP with a same-format fallback
  ([ADR-004](../decisions/ADR-004-post-asset-pipeline.md)); a multi-width
  `srcset` is future work.
- Code-split components where appropriate.
- Minimize client-side JavaScript. A new interactive piece is written without
  React where that is natural (a custom element or plain DOM code, loaded on
  demand, like the figure kit), so the framework is never the reason a page
  ships more script ([ADR-024](../decisions/ADR-024-stay-on-nextjs.md)).
- The background `PhosphorField` runs on a budget
  ([ADR-020](../decisions/ADR-020-phosphor-field-budget.md)): its canvas is a
  sticky backdrop at most one viewport tall, it starts after `load`, its paint
  work is capped per frame, and touch devices drop the backdrop blur and the
  blended grain around it. Anything new that animates behind content follows the
  same rule: cost bounded by the viewport, never by the page.
- Fonts are self-hosted through `src/app/fonts.ts`. Only the faces every page
  needs are preloaded (the display face and upright JetBrains Mono); the italic
  loads on first use.
