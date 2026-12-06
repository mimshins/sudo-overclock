---
title: "Hello, Overclock"
date: "2026-02-07"
description:
  "The first post. A tour of the blog's architecture and what to expect."
tags:
  - meta
  - architecture
author: "Mostafa Shamsitabar"
cover:
  src: ./cover.svg
  alt:
    "Three loose markdown sheets fan toward a lit slab, the compiler, and leave
    it as one squared stack of pages: raw files in, static pages out."
  focus: 0.5
---

Welcome to the first post. This blog is an engineering log — a place to write
about systems, compilers, and the craft of building software.

This post is also the test page. It uses every element a post can use, so a
change to the design shows up here first.

## What this site is

A static blog with a build-time content pipeline:

1. Markdown lives in `content/raw/`.
2. A compiler turns it into structured, highlighted HTML.
3. Next.js renders it as static pages.

```diagram
src: ./pipeline.svg
alt:
  Markdown in content/raw goes through the compiler, which writes compiled HTML
  with a table of contents. The Next.js build reads that and writes static pages
  to out.
caption: Everything happens at build time; the host only serves files.
```

## Text

Prose is set in one mono face. **Strong text** carries weight, _emphasis_ leans,
and `inline code` sits on its own plate. Links are underlined: an internal one
goes to [the blog index](/blog/), an external one to
[the source on GitHub](https://github.com/mimshins/sudo-overclock).

### A third-level heading

Every heading from the second level down gets an anchor and a `#` permalink, and
the table of contents lists it.

#### A fourth-level heading

Deeper levels step down in size and stay in the text face.

A rule separates what follows from what came before:

---

## Code

Fenced blocks are highlighted at build time, and each one gets a copy button:

```ts
type Post = {
  readonly slug: string;
  readonly body: string;
};

const render = (post: Post): string => `<article>${post.body}</article>`;
```

The same theme covers every language. Shell:

```bash
pnpm author:new my-next-post
pnpm author:preflight my-next-post
pnpm compile
```

And YAML, the language of front matter and figures:

```yaml
cover:
  src: ./cover.svg
  alt: "What the picture shows and how it maps to the post."
  focus: 0.5
```

## A table

| Feature             | Happens at                 | Status |
| ------------------- | -------------------------- | ------ |
| Static generation   | build time                 | done   |
| Syntax highlighting | build time                 | done   |
| Image optimization  | build time                 | done   |
| Figures             | build time, then on demand | done   |

## Lists

Ordered lists carry their own numbering:

1. Write the post in markdown.
2. The compiler parses, highlights, and indexes it.
3. Next.js bakes it into static HTML.

Unordered lists nest, and each level keeps its own marker:

- Content lives next to the post
  - `hello-world.md` in `content/raw/`
  - the cover and diagrams beside it
- Code is highlighted at build time
  - zero runtime JS
  - one Shiki theme, green-mono

## Quotes

Blockquotes get a phosphor rail so they read as spoken, not authored:

> Compilers are the closest thing software has to a mirror — they show you what
> you actually wrote, not what you meant to write.

Quote inside a quote keeps its own rail:

> A common saying around here:
>
> > A static blog is a blog that never 500s.

## Figures

A post can draw. Each figure below is a short YAML block in the markdown,
checked and drawn when the site is built.

### A bar chart

A bar chart compares magnitudes. This one is the script a post page loads,
grouped by who wrote it:

```chart
type: bar
title: Script on a post page (gzip)
labels: [React and React DOM, Next.js runtime and router, this site]
values: [71.6, 64.3, 10.8]
unit: " kB"
caption: The site's own code is the smallest part of what a post page loads.
source: production build of this site on Next.js 16.4.6, 2026-12-06
```

### A line chart

A line chart follows one quantity along an ordered axis. Take a bucket of eight
tokens, where three requests arrive between ticks and every tick returns two:

```chart
type: line
title: Tokens left after each tick
labels: [start, "1", "2", "3", "4", "5", "6", "7", "8"]
values: [8, 7, 6, 5, 4, 3, 2, 2, 2]
caption: Once the burst allowance is spent, only the refill gets through.
```

### A figure you can operate

An interactive figure lets you run the mechanism yourself. This is the bucket
from the chart above:

```figure
name: token-bucket
alt: A bucket of eight tokens. Each request spends one; a tick returns two.
guide:
  - Press request three times, then tick. Repeat it for eight rounds.
  - Notice the level falls by one each round until it settles at two.
capacity: 8
refill: 2
caption: A burst drains the bucket, but the refill rate is what is sustained.
```

That's it for now. `[ read more ]` later.
