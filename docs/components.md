# Component Documentation

How components are organised, how to build a new one, and what already exists.
For the authoritative architecture rules see
[`docs/architecture.md`](./architecture.md); [`AGENTS.md`](../AGENTS.md) is the
onboarding index.

## Three layers

| Layer             | Location                         | Role                                                  |
| ----------------- | -------------------------------- | ----------------------------------------------------- |
| Shared primitives | `src/shared/ui/`                 | Generic, themable, domain-free building blocks        |
| Module components | `src/modules/blog/presentation/` | Blog-specific, render application/domain data         |
| App shell         | `src/app/`                       | Routes + global chrome (header, footer, link helpers) |

Dependency direction points inward: `app/` → module presentation → module
application → domain. `shared/` never imports from `modules/`; module
presentation never imports its own `infrastructure/` (it receives adapters via
context/DI wired in `app/`).

## Existing components

### Shared primitives — `src/shared/ui/`

| Component           | Props                                                                                                                          | Notes                                                                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`            | `variant: ghost\|outlined\|filled\|soft`, `color: neutral\|phosphor\|positive\|negative\|warn\|info`, `size: sm\|md\|lg`, `as` | Base UI button, polymorphic; draws its own `[` `]` (`data-slot="button-bracket"`, `aria-hidden`) around a `button-label` slot, so pass the bare label; `size` sets padding and type (sm caption, md/lg body) |
| `Heading`           | `size: h1…h6`, `variant: default\|muted\|phosphor`, `glow`                                                                     | Polymorphic, defaults to `h2`                                                                                                                                                                                |
| `Paragraph`         | `size: body1\|body2`, `variant: default\|muted`                                                                                | Body copy                                                                                                                                                                                                    |
| `Lead`              | `size: subheading1\|subheading2`, `variant: default\|muted\|phosphor`                                                          | Intro/standfirst paragraphs                                                                                                                                                                                  |
| `Caption`           | `variant: default`, `uppercase`                                                                                                | Small labels                                                                                                                                                                                                 |
| `Leader`            | `as` (default `div`; `h2` for section heads), `children` (label)                                                               | `──── label ────` ASCII section title                                                                                                                                                                        |
| `Tag`               | `active`, `onClick`                                                                                                            | Chip; a `<button>` with `aria-pressed` when `onClick` is set                                                                                                                                                 |
| `Kbd`               | `variant: default\|phosphor`                                                                                                   | Keyboard key                                                                                                                                                                                                 |
| `InlineCode`        | `variant: default\|phosphor`                                                                                                   | Inline code snippet                                                                                                                                                                                          |
| `CodeBlock`         | `language`, `filename`                                                                                                         | Framed `<pre>` with optional header chips                                                                                                                                                                    |
| `Blockquote`        | `cite`                                                                                                                         | Quote with a phosphor marker (`aria-hidden`) and nesting support                                                                                                                                             |
| `List` / `ListItem` | `ordered`, `tight`, `as`                                                                                                       | `ul`/`ol` and `li` wrappers; both polymorphic                                                                                                                                                                |
| `Glyph`             | `name: arrow\|block\|dot\|external\|ring`                                                                                      | Decorative pixel glyph (5 × 5 grid, `aria-hidden`); add a glyph to its `GLYPHS` table when a use needs one                                                                                                   |
| `Card`              | `as` (default `div`)                                                                                                           | Glass surface with corner brackets; rendered as a link (`as={Link}`, `as="a"`) its corners light and step outward on hover and focus                                                                         |
| `PhosphorField`     | `src`, `glowOnHover`                                                                                                           | Client canvas dot field (procedural or image); see notes below                                                                                                                                               |

All primitives are polymorphic where it makes sense and expose a
`data-slot="<name>"` hook.

`PhosphorField` notes:

- **Markup:** a `phosphor-field-frame` wrapper spans the page's `<main>`; the
  `phosphor-field` canvas inside it is `position: sticky` and at most `100lvh`
  tall, so the page scrolls over a backdrop whose size and dot count never grow
  with the page ([ADR-020](../decisions/ADR-020-phosphor-field-budget.md)).
- **Start:** the session starts after the document's `load` event (at once on a
  client navigation), so the field never competes with first paint or hydration.
- **`src`** is preloaded from the document head at low fetch priority
  (`react-dom` `preload`) and decoded once per page load; remounts (client
  navigation, theme changes) reuse the decoded image and its grid samples.
- **Paint budget:** the image field pops in by painting only each frame's new
  dots, and a drift repaint spends at most 4ms per frame on the offscreen layer
  before it is shown. A device that cannot finish a repaint in 12 frames stops
  drifting and keeps the still field. The home loop steps at 60fps at most
  (30fps for the touch swell) and repaints only when something changed.
- **Resizes** are coalesced (150ms settle). A canvas that only gets shorter at
  the same width (a mobile toolbar sliding in) skips the rebuild and crops the
  existing field with `object-fit: cover`; any other change rebuilds at the new
  size. A real rebuild keeps every surviving dot in place (dot traits are seeded
  by grid position) and never replays the pop-in reveal, which plays once per
  mount.
- **`glowOnHover`** follows a fine hovering pointer
  (`(hover: hover) and (pointer: fine)`). Elsewhere (touch screens) a rolling
  swell lights the dots instead: a bending crest sweeps across the field about
  every 7.5s, each dot lights within its own reach of the crest, and the usual
  easing leaves an afterglow. The swell belongs to the session, so resizes and
  theme changes continue it rather than restarting it. Reduced motion turns both
  off.

### Blog components — `src/modules/blog/presentation/`

| Component         | Kind   | Role                                                                                                                                                                                                                                                                                                                               |
| ----------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PostList`        | server | Renders `PostSummary[]` as linked `Card`s (title, date, description, tags, and the cover, hidden from assistive tech, when the post has one: a 4:3 thumbnail beside the text, the whole cover above it below 640px); empty state included. `titleAs: h2\|h3` sets the card title level; `lead` gives the first card a larger title |
| `PostHeader`      | server | Post title block: slug leader, `Heading as="h1" glow`, date + reading time, description, and the full cover when the post has one                                                                                                                                                                                                  |
| `PostCover`       | server | Inlines a post's SVG cover on its whole 3:2 canvas (`data-slot="post-cover"`, `role="img"`, alt as its name)                                                                                                                                                                                                                       |
| `PostBody`        | server | Prose wrapper around the compiled post HTML                                                                                                                                                                                                                                                                                        |
| `PostImages`      | client | Wraps post images in a skeleton frame + fade-in (progressive)                                                                                                                                                                                                                                                                      |
| `TableOfContents` | client | TOC list with its own "on this page" caption + scroll-spy (`aria-current="location"`); each entry has a pixel marker on a dotted rail (`data-state`: `ahead`, `read`, `current`) and the caption row a block meter of page progress, both decorative; renders nothing without headings                                             |
| `PostFilter`      | client | Tag filter + sort toolbar for the blog index                                                                                                                                                                                                                                                                                       |
| `CodeCopy`        | client | Adds `[ copy ]` → `[ copied ]` buttons to post code blocks; announces the copy in a polite live region                                                                                                                                                                                                                             |
| `PostFigures`     | client | Renders nothing; when a `[data-figure]` in the post body nears the viewport it imports that figure's module, which defines its custom element (today `soc-token-bucket`, in `presentation/figures/`). Until then, and without JavaScript, the compiled fallback text and guide stay                                                |
| `PostEnhancers`   | server | Mounts `CodeCopy`, `PostImages`, and `PostFigures` together; the post page renders it once beside `PostBody`                                                                                                                                                                                                                       |

`blog-module.ts` is the module's server-safe composition root. It wires the
compiled-content adapter into the application services and exports
`blogServices`, which server pages import directly at build time.

### Projects components — `src/modules/projects/presentation/`

| Component     | Kind   | Role                                                                                                                                                           |
| ------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProjectList` | server | Renders `Project[]` as `Card`s linking to each repository: name, status (glyph + word), summary, stack, repo path. `titleAs: h2\|h3` sets the card title level |

`projects-module.ts` exports the `projects` shown on `/projects/`, in display
order. To add, reorder, or re-status one, edit
`src/modules/projects/content/projects.ts`.

### App shell — `src/app/`

| Component                  | Kind   | Role                                                                                                                                                         |
| -------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SiteHeader`               | client | Brand (`BrandMark` + wordmark, never wraps), primary nav, responsive menu below 720px (Esc closes + refocus)                                                 |
| `BrandMark`                | server | The pixel brand mark (`data-slot="brand-mark"`, `aria-hidden`); its cursor arrives once on load                                                              |
| `HomeHero` / `HomeSection` | server | The home page's parts (`home-sections.tsx`): the hero, and a section made of a `Leader as="h2"`, its children, and an "all …" ghost button                   |
| `SiteFooter`               | server | Copyright, ASCII tagline, social links                                                                                                                       |
| `LinkButton`               | client | `Button` rendered `as={Link}` (functions can't cross RSC)                                                                                                    |
| `NotFound`                 | server | 404 page (`not-found.tsx`); exported as `404.html`                                                                                                           |
| `SkipLink`                 | server | "skip to content" link to `#main` (`data-slot="skip-link"`)                                                                                                  |
| `ThemeToggle`              | client | `light` / `dark` in a ghost `Button`: names the theme it switches to (`aria-label` "switch to … theme"); stores the choice, follows the OS until one is made |

### `Leader`

The ASCII section title from the design language. Renders `──── label ────`: two
rules of four U+2500 BOX DRAWINGS LIGHT HORIZONTAL characters around the label,
uppercase caption type, the label a bold phosphor tab, tertiary rules.

- **Slots:** `leader` (root), `leader-rule` (each rule, `aria-hidden`),
  `leader-label` (the label — the only text exposed to assistive tech).
- **Element:** a `div` above a page `h1`; `as="h2"` when it is the heading of a
  section (about panels).
- **Styling:** local `--leader-size`, `--leader-font-weight`,
  `--leader-letter-spacing`, `--leader-label-color`, `--leader-plate`, and
  `--leader-rule-color`; the rules drop letter-spacing so the box-drawing cells
  join into one line.

```tsx
<Leader>about.md</Leader>
<Leader as="h2">history</Leader>
```

### 404 page — `src/app/not-found.tsx`

Standard page pattern on `<main id="main">` with the global `.scanlines`
overlay: `Leader` (`404.log`) → `Heading as="h1" size="h1" glow` with the global
`.glitch-once` utility (one `@keyframes glitch` run on first render, neutralized
by the global reduced-motion rule) → a narrow column with:

- a block-letter `404` in a `<pre>` (phosphor, `.phosphor-glow`), wrapped in
  `role="img"` + `aria-label="404"` so it is announced once instead of glyph by
  glyph;
- terminal copy (`$ cd ./this-page` → `no such file or directory`), with the `$`
  prompt `aria-hidden`;
- `[ home ]` and `[ read the blog ]` as soft phosphor `LinkButton`s.

Root `not-found.tsx` also handles unmatched URLs, and the static export writes
it to `out/404.html`. Next adds `noindex` to it automatically.

## Testing a component

Every component ships a `*.test.tsx` beside it (Vitest `ui` project, happy-dom,
React Testing Library — see
[`architecture.md#testing-strategy`](./architecture.md#testing-strategy)). Test
what a reader can observe: the element's role and accessible name, state exposed
through ARIA (`aria-pressed`, `aria-expanded`, `aria-current`), slots, and the
behavior of interactions. A variant or size whose effect is purely visual is
covered by the CSS-module contract test instead.

```tsx
render(<Tag onClick={onToggle}>go</Tag>);
await userEvent.setup().click(screen.getByRole("button", { name: "go" }));
expect(onToggle).toHaveBeenCalledOnce();
```

## Building a component

1. **Pick the layer.** Shared if it is generic; module presentation if it knows
   about blog data; app if it is route/global chrome.
2. **File naming.** `kebab-case.tsx` with a co-located `kebab-case.module.css`;
   the exported identifier is `PascalCase`. No barrel files.
3. **Add a `data-slot`** to every HTML layer that should be reachable from
   global CSS.
4. **Style with tokens.** Reference semantic tokens (`var(--color-phosphor)`,
   `var(--color-foreground)`) in the CSS Module — never inline hex. All spacing
   is a multiple of `var(--spacing)`.
5. **Variants set CSS variables, they don't duplicate declarations.** The base
   class declares each property once and consumes local variables; size and
   variant classes only set those variables:

   ```css
   .heading {
     font-size: var(--heading-size);
     color: var(--heading-color);
   }
   .sizeH1 {
     --heading-size: var(--typography-h1-size);
   }
   .variantPhosphor {
     --heading-color: var(--color-phosphor);
   }
   ```

6. **Compose classes with `cx`** from `@repo/shared/lib/cx`. CSS Module keys are
   `string | undefined` under `noUncheckedIndexedAccess`; pass them straight to
   `cx` rather than coalescing.
7. **Mark client components.** Add `"use client"` only when the component needs
   state, effects, or event handlers. Keep data-fetching in server components
   and pass props down.
8. **Motion is snap and respects `prefers-reduced-motion`** (handled globally in
   `globals.css`).

## Theming

The site has a dark and a light (paper-CRT) theme: the boot script from
`src/app/theme.ts` sets `data-theme` before paint and `ThemeToggle` switches it.
Tokens live in `src/app/globals.css` (primitives and semantic roles in `:root`,
Tailwind names in `@theme inline`). The single accent is phosphor green
(`--color-phosphor`). Components consume semantic tokens; hex values belong in
`globals.css` only. The token inventory, patterns, and extension rules are in
[`design-system.md`](./design-system.md); props that currently have no effect
are listed under its _Known deviations_.
