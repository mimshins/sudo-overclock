# Content Authoring

How to write and publish a blog post on sudo-overclock.

## Writing pipeline

Writing is a staged, human-led process
([ADR-001](../decisions/ADR-001-ai-post-authoring-pipeline.md)). The author owns
voice, facts, and every final decision. Assistance — from a person or an AI tool
— drafts, gathers, and critiques; it proposes diffs and inline notes and never
rewrites the author's prose silently.

| #   | Stage         | Owner                     | Artifact                                     | Assistance                              |
| --- | ------------- | ------------------------- | -------------------------------------------- | --------------------------------------- |
| 0   | Seed          | Author                    | `post.md`                                    | none                                    |
| 1   | Brief         | Author seeds, AI expands  | `brief.md`                                   | expand into a tight brief               |
| 2   | Research pack | AI drafts, author curates | `research.md`                                | cheatsheet + checklist + open questions |
| 3   | Outline       | Author                    | `snapshots/outline-<date>.md`                | critique structure, flag gaps           |
| 4   | Draft         | Author                    | `post.md`                                    | none — the voice stays the author's     |
| 5   | Editorial     | Lead editor               | `snapshots/editorial-<date>.md` + `.diff.md` | structural → line → copy pass           |
| 6   | Resolve       | Author                    | `post.md`                                    | none                                    |
| 7   | Preflight     | Editor + CLI              | `snapshots/preflight-<date>.md`              | mechanical + content audit              |
| 8   | Publish       | Author                    | `content/raw/<slug>/`                        | none                                    |

`post.md` frontmatter `stage` values, in order: `seed` → `brief` → `research` →
`outline` → `draft` → `review` → `resolve` → `preflight` → `ready`.

### Gates

A stage is complete when its artifact exists and the next stage has what it
needs. Do not skip a gate.

- **0 → 1** `post.md` states the subject, audience, and a bullet-level intent.
- **1 → 2** `brief.md` has angle, takeaway, why-now, non-goals, target length.
- **2 → 3** `research.md` answers the brief's open questions with sources.
- **3 → 4** `snapshots/outline-*.md` has an `h2`/`h3` skeleton with per-section
  intent, and the critique is addressed.
- **4 → 5** `post.md` is a complete rough draft (start at `h2`).
- **5 → 6** `snapshots/editorial-*.diff.md` lists every proposed change with a
  rationale; the author resolves each in `post.md`.
- **6 → 7** `pnpm author:preflight <slug>` exits clean and the content audit is
  recorded in `snapshots/preflight-*.md`.
- **7 → 8** `pnpm author:publish <slug>` moves the post to `content/raw/`.

### Rules

- Only the author publishes. Nothing but `pnpm author:publish` writes to
  `content/raw/`, and nothing writes to `public/` or `content/compiled/` by
  hand.
- During editorial, `post.md` is never edited in place; changes arrive as a
  snapshot plus a diff.
- Facts and claims the author did not provide are flagged `[unverified]`, never
  asserted.
- Code fences always carry a language; images always carry alt text.

`pnpm author:new` scaffolds the workspace from the templates in
`src/modules/blog/infrastructure/authoring/templates/`. AI tools run the
assisted stages with the prompts in `.ai/skills/post-authoring/`; those prompts
implement this contract and never override it.

### Editorial standard

The editorial pass (stage 5) checks the draft against this standard.

Every editorial note carries one severity:

| Severity  | Meaning                                                              |
| --------- | -------------------------------------------------------------------- |
| `blocker` | Must be fixed before publishing (factual error, broken logic).       |
| `should`  | Clear improvement; the author should address or consciously decline. |
| `nit`     | Taste-level; optional.                                               |

#### Structural

- [ ] The draft delivers the brief's single takeaway.
- [ ] Section order supports the argument; no section is doing two jobs.
- [ ] No missing sections, no redundant ones.
- [ ] Headings form a clean `h2`/`h3` tree; the body starts at `h2`.

#### Line

- [ ] Hedges, filler, and throat-clearing removed.
- [ ] Sentences varied; no repeated scaffold ("In this section we…").
- [ ] The author's voice and idioms preserved.

#### Copy

- [ ] Grammar and punctuation correct.
- [ ] Terminology matches `research.md`'s glossary.
- [ ] Every code fence has a language; code is correct and runnable.
- [ ] Every image has meaningful alt text.
- [ ] Links resolve and point where they claim.

#### Facts

- [ ] Every factual claim traces to `research.md` or is flagged `[unverified]`.
- [ ] No invented benchmarks, statistics, quotes, or citations.

### Preflight checklist

The preflight (stage 7) is complete when every item passes.

The `pnpm author:preflight <slug>` command covers the mechanical items marked
**[auto]**. Walk the rest by hand (or with the assistant).

#### Frontmatter

- [ ] `title` present and descriptive. **[auto]**
- [ ] `date` present and ISO `YYYY-MM-DD`. **[auto]**
- [ ] `description` present, 50–160 chars. **[auto]**
- [ ] `tags` present and non-empty. **[auto]**
- [ ] `stage` is `ready`. **[auto]**
- [ ] No draft-only keys left behind. **[auto]**

#### Body

- [ ] Body starts at `h2` (a leading `h1` is stripped at compile time).
      **[auto]**
- [ ] Every relative image path exists next to the post. **[auto]**
- [ ] Every fenced code block declares a language. **[auto]**
- [ ] Every image has non-empty alt text. **[auto]**
- [ ] A declared `cover` has a non-empty `alt`, an existing SVG in `assets/`,
      and passes the cover validator. **[auto]**
- [ ] Heading anchors do not collide after slugification (compiler suffixes
      duplicates; confirm that is acceptable). **[auto]**

#### Uniqueness

- [ ] Slug does not collide with a published post in `content/raw/`. **[auto]**
- [ ] Slug does not collide with another draft. **[auto]** (self excluded)

#### Content (human/assistant)

- [ ] Every factual claim is sourced or flagged.
- [ ] Every link resolves and points where it claims.
- [ ] Code samples are correct and runnable.
- [ ] Alt text describes the image's purpose, not "image".
- [ ] `description` reads well as a list excerpt and meta description.
- [ ] Tags are consistent with existing tags where sensible.
- [ ] Assets are final and reasonably sized.

The rest of this document covers the publishing mechanics: where files live,
frontmatter, markdown rules, and the commands that build and ship a post.

## Where posts live

Source markdown lives in `src/modules/blog/content/raw/`. Give every post its
own directory so images can sit next to the markdown:

```
src/modules/blog/content/raw/
  hello-world/
    hello-world.md
    diagram.png
  my-next-post/
    my-next-post.md
    hero.svg
```

In-progress posts live in the sibling `src/modules/blog/content/drafts/<slug>/`
directory:

```
src/modules/blog/content/drafts/my-next-post/
  post.md        # the draft; frontmatter `stage` tracks progress
  brief.md       # stage-1 reference
  research.md    # stage-2 reference
  snapshots/     # frozen outline/editorial/preflight gates
  assets/        # co-located images and the cover SVG
```

The compiler globs `content/raw/**` only, so drafts never reach the build.
Publishing moves `post.md` and `assets/` out of `drafts/` and into `raw/`.

Assets are resolved against the post's directory, so a post referenced as
`![diagram](./diagram.png)` inside `my-next-post/` finds
`my-next-post/diagram.png`. Never touch `public/` or
`src/modules/blog/content/compiled/` by hand — both are generated.

### Images

Always write meaningful **alt text**; `pnpm author:preflight` warns when it is
missing, and it is what screen readers announce.

```md
![A request flowing through the cache layer](./diagram.png)
```

The compiler optimizes each local image at build time: it transcodes to AVIF and
WebP with a same-format fallback, applies EXIF orientation, downscales to a 2048
px maximum width, and emits `width`, `height`, `loading="lazy"`, and
`decoding="async"` alongside a content-hashed `src`. The reserved
`width`/`height` box means images never cause cumulative layout shift, and the
post page shows a skeleton placeholder until each image loads. Because the URL
is hashed from the image's bytes, replacing a file automatically busts any cache
— just overwrite it and recompile. Prefer **local** assets: external
(`https://…`) and root-relative (`/…`) images are passed through untouched and
therefore get no optimization or reserved space.

## Frontmatter

Frontmatter is YAML between `---` fences at the top of the file. Supported
fields:

| Field         | Required | Notes                                                               |
| ------------- | -------- | ------------------------------------------------------------------- |
| `title`       | yes      | Page `<title>` and list/header display name.                        |
| `date`        | yes      | ISO date, `YYYY-MM-DD`. Drives sort order and sitemap.              |
| `description` | no\*     | Meta description, list excerpt. \*Required by `author:preflight`.   |
| `tags`        | no       | YAML list (`- go\n- distributed-systems`) or a single string.       |
| `author`      | no       | Defaults to the site author.                                        |
| `slug`        | no       | URL slug override. Defaults to the file's base name.                |
| `cover`       | no       | Post cover: `src`, `alt`, optional `focus`. See [Cover](#cover).    |
| `stage`       | drafts   | Pipeline stage; stripped on publish. Not a built-in compiler field. |

```md
---
title: "My Next Post"
date: "2026-03-15"
description: "A few sentences for the blog index and search engines."
tags:
  - systems
  - distributed-systems
---
```

`title`, `date`, `description`, `tags`, and `author` also fill the post's Open
Graph and Twitter tags (`og:type` `article`), and `title`, `date`, and reading
time are drawn onto its share card at `/blog/posts/<slug>/og.png` — see
[`imagery.md`](./imagery.md#share-cards-open-graph).

Slugs are derived from the `slug` field, falling back to the file name, and
lower-cased with runs of non-alphanumerics collapsed to `-`
(`src/modules/blog/infrastructure/compiler/slug.ts`).

### Cover

A post may carry one cover: an inline SVG composed in the phosphor collage style
([`imagery.md`](./imagery.md#post-covers-phosphor-collage),
[ADR-022](../decisions/ADR-022-phosphor-collage-covers.md)).

```md
---
cover:
  src: ./cover.svg
  alt:
    "A token bucket drawn as a column of eight slots, three still lit, with
    spent tokens arcing out toward a refused 429."
  focus: 0.5
---
```

- `src` is a path relative to the post's markdown file. In a draft, put the file
  in `assets/`; publishing carries it beside the post like any other asset.
- `alt` is required and non-empty. It must stand alone for a screen-reader user:
  say what the picture shows and how that maps to the mechanism the post
  explains, in one or two sentences, without "image of".
- `focus` is optional, a number from 0 to 1 (default `0.5`): the horizontal
  focal point of the 4:3 card crop.
- The file must be an SVG with `viewBox="0 0 600 400"`, no scripts, styles,
  images, links, or event attributes, and only palette tokens for colors. The
  compiler and `pnpm author:preflight` run the same validator
  (`src/modules/blog/infrastructure/cover.ts`); a violation fails the compile or
  blocks preflight with a message naming the offending element or value.
- The compiler inlines the SVG's inner markup, with every `id` renamed to
  `cover-<slug>-<id>`, into the compiled post (`cover: { svg, alt, focus }`).
  Nothing is copied to `public/posts/`.
- The full 3:2 cover appears in the post page header after the description. Post
  cards show a 4:3 thumbnail around `focus`; on small screens they show the
  whole cover.

## Figures

Three fenced blocks turn YAML into a figure at build time
([ADR-023](../decisions/ADR-023-post-figure-kit.md)). Each compiles to a
`<figure>`; an invalid block fails `pnpm compile` (and blocks
`pnpm author:preflight`) with a message naming the post, the fence, and the
field. A fence cannot be used to write raw HTML or styles into a post.

### Choosing a form

| The reader needs…                                        | Use                                         |
| -------------------------------------------------------- | ------------------------------------------- |
| A mechanism they can operate, as its inputs change       | `figure` — the first choice when one exists |
| Magnitudes compared across categories                    | `chart` — `bar`                             |
| One quantity changing over an ordered axis               | `chart` — `line`                            |
| Structure or flow: what connects to what, in what order  | `diagram`                                   |
| A handful of exact values, or more than seven categories | A table                                     |
| One number                                               | A sentence. One number is not a chart.      |

- One point per figure. If the caption needs "and", it is two figures.
- The text carries the argument; a reader who skips the figure still follows.
- Never a dual axis, 3D, a pie, or decoration. Every mark is data or a label.

### Captions

Every fence takes an optional `caption`. It becomes the `<figcaption>`, and the
site numbers captions "Figure N." in order across the post, so write only the
takeaway (what the reader should notice), never "Figure 1:". Captions are plain
text.

### `chart`

Single-series bar and line charts. Multi-series charts are not supported yet;
use two charts or a table until a post needs one.

| Field     | Required | Meaning                                                     |
| --------- | -------- | ----------------------------------------------------------- |
| `type`    | yes      | `bar` or `line`                                             |
| `title`   | yes      | Names the chart (the table's caption for `bar`)             |
| `labels`  | yes      | Non-empty list of strings                                   |
| `values`  | yes      | Finite numbers, one per label; `bar` values must be `>= 0`  |
| `unit`    | no       | Appended as written to every printed value (`" ms"`, `"%"`) |
| `max`     | no       | `bar` only: scale maximum, at least the largest value       |
| `caption` | no       | Takeaway, see above                                         |
| `source`  | no       | Plain text, printed as "source: …" under the chart          |

````md
```chart
type: bar
title: p99 latency by region
labels: [eu, us, ap]
values: [84, 112, 140]
unit: " ms"
caption: The farthest region pays most of its budget on the wire.
source: load test, 2026-11
```
````

`bar` renders a real table (label, value, and an `aria-hidden` block-meter bar
drawn from zero); the table is the accessible form. `line` renders an
`aria-hidden` drawing with the min and max value labels and the first and last
label, plus the exact values in a `data` disclosure, so no value depends on the
picture.

### `diagram`

A hand- or agent-drawn SVG beside the post, validated like a cover.

| Field     | Required | Meaning                                                                    |
| --------- | -------- | -------------------------------------------------------------------------- |
| `src`     | yes      | Path to an `.svg` beside the post (in a draft: `assets/`)                  |
| `alt`     | yes      | Non-empty; stands in for the drawing, see [imagery](./imagery.md#diagrams) |
| `caption` | no       | Takeaway, see above                                                        |

````md
```diagram
src: ./request-path.svg
alt: A request passes the rate limiter, then the API, then the store.
caption: Only the limiter can refuse a request before it costs anything.
```
````

The SVG follows the cover rules (well-formed, no scripts, styles, images, links,
or event attributes, palette tokens only) with two differences: the `viewBox` is
free (four numbers) and `class` may only use the diagram classes listed in
[`imagery.md`](./imagery.md#diagrams). Ids are renamed `diagram-<slug>-<n>-<id>`
so several diagrams share a page.

### `figure`

An interactive figure: a framework-free custom element loaded only when it nears
the viewport.

| Field     | Required | Meaning                                                              |
| --------- | -------- | -------------------------------------------------------------------- |
| `name`    | yes      | A registered figure (`token-bucket`); unknown names list the known   |
| `alt`     | yes      | One or two sentences that stand in for the figure without JavaScript |
| `guide`   | yes      | At least two strings: what to do, and what to notice                 |
| `caption` | no       | Takeaway, see above                                                  |
| other     | no       | Any other scalar key becomes an attribute on the element             |

Attribute names match `^[a-z][a-z0-9-]*$` and may not start with `on` or be
`style`; values are escaped.

````md
```figure
name: token-bucket
alt: A bucket of eight tokens. Each request spends one; a tick returns two.
guide:
  - Press request until the bucket is empty, then press it once more.
  - Notice that a refused request changes nothing but the refused count.
capacity: 8
refill: 2
caption: A burst drains the bucket, but the refill rate is what is sustained.
```
````

Without JavaScript the reader gets the `alt` text and the guide; on paper the
current state prints and the controls are hidden. `token-bucket` takes
`capacity` (default 8) and `refill` (tokens per tick, default 2).

#### Adding an interactive figure

1. Add its name to `FIGURE_NAMES` in `src/modules/blog/domain/figures.ts`.
2. Add `presentation/figures/<name>.ts` (plus a CSS Module) that defines the
   custom element `soc-<name>` once, with no framework, in the light DOM,
   deterministic, keyboard operable, and announcing changes in a polite live
   region.
3. Add the name to the loader map in `presentation/post-figures.tsx`; the map is
   typed by `FigureName`, so a name without a module does not compile.
4. Add `<name>.test.tsx` that drives the element through the DOM.

## Markdown body rules

- **Start at `h2`.** A single leading `h1` is stripped from the rendered body
  (the page already renders the title as its only `h1`).
- **Headings** (`h2`–`h6`) get an anchor `id`, a `#` permalink, and appear in
  the table of contents. Duplicate headings get a numeric suffix
  (`introduction`, `introduction-1`).
- **Code fences** are highlighted at build time by Shiki using the single
  green-mono theme. Language is optional but recommended; common aliases map to
  canonical Shiki ids (`ts`→typescript, `sh`/`shell`→bash, `py`→python,
  `js`→javascript, etc.). Every block gets a copy-to-clipboard button.
- **GFM is enabled**: tables, task lists, footnotes not included, nested lists,
  and autolinks.
- **Images** use relative paths and are optimized into `public/posts/<slug>/` as
  content-hashed AVIF/WebP/fallback variants; the compiler emits a `<picture>`
  whose `src` values are `/posts/<slug>/...`. External URLs, data URIs, and
  `/`-rooted paths are left untouched.
- **Blockquotes** render with the phosphor rail styling; nesting is supported.
- **Figures** are the fences `chart`, `diagram`, and `figure`; see
  [Figures](#figures).

## Local workflow

```bash
# 1. Scaffold a draft, write, and stage it
pnpm author:new my-next-post

# 2. Validate, then publish (moves it to content/raw/)
pnpm author:preflight my-next-post
pnpm author:publish my-next-post

# 3. Compile raw markdown -> compiled content (public/posts + content/compiled)
pnpm compile

# 4. Preview
pnpm dev
```

`pnpm build` runs `pnpm compile` first whenever the markdown, its assets, or the
compiler changed, and CI does the same, so generated content never needs to be
committed.

## Publishing

Push to `main`. A push that changes posts (`content/raw/`) deploys right away:
the site is rebuilt from the latest release's code with the posts from `main`
([ADR-012](../decisions/ADR-012-release-gated-code-deploys.md)). A post that
relies on unreleased compiler or UI changes goes live with the next release; if
it does not build against the released code, the deploy fails visibly.

## Pipeline reference

Compilation is orchestrated by `src/modules/blog/infrastructure/compiler/`:

- `compile.ts` — walks `raw/**`, writes `compiled/index.ts`, copies assets.
- `compile-post.ts` — compiles one post: front matter, cover, body.
- `pipeline.ts` — remark-parse → remark-gfm → remark-rehype → figure fences →
  Shiki → assets → headings → rehype-stringify.
- `figures.ts` — validates and renders the `chart`, `diagram`, and `figure`
  fences (shared with preflight); one renderer per fence in `fence-chart.ts`,
  `fence-diagram.ts`, and `fence-figure.ts`, over `fence-spec.ts`.
- `reading-time.ts` — reading-time estimation stored on each post.
- `headings.ts` — heading anchors, permalinks, and TOC extraction.
- `assets.ts` — relative image resolution, `<picture>`/`src` rewrite,
  dimensions.
- `image-optimizer.ts` — content hashing, EXIF rotate, resize, AVIF/WebP encode.

Draft scaffolding and validation live in
`src/modules/blog/infrastructure/authoring/`, invoked by `scripts/author/*.ts`.
