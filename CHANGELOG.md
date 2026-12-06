# sudo-overclock

## 0.4.4

### Patch Changes

- [`9b03ed9`](https://github.com/mimshins/sudo-overclock/commit/9b03ed9f3fcc88f323a4d3ef592ef3a4d5bb37c3) Thanks [@mimshins](https://github.com/mimshins)! - Give bar chart labels more room on a narrow screen, where a longer label wrapped one word per line.

- [`313293f`](https://github.com/mimshins/sudo-overclock/commit/313293f0f64602864b66db61c946779a4c19e74c) Thanks [@mimshins](https://github.com/mimshins)! - Remove the extra space a nested quote left at the bottom of the quote around it.

- [`c806b42`](https://github.com/mimshins/sudo-overclock/commit/c806b42f34f33e5b9682616de0be07c39d38c5c3) Thanks [@mimshins](https://github.com/mimshins)! - Keep the numbers of an ordered list inside the text column in posts; they used to hang to the left of it, into the page margin on a phone.

## 0.4.3

### Patch Changes

- [`c67b512`](https://github.com/mimshins/sudo-overclock/commit/c67b512bf861c5f50d1694800a243c1f93ba19b6) Thanks [@mimshins](https://github.com/mimshins)! - Give the token bucket figure the same space above its meter as beside it; the
  meter used to sit closer to the figure's top border than to its sides.

## 0.4.2

### Patch Changes

- [`a9f6f73`](https://github.com/mimshins/sudo-overclock/commit/a9f6f73ca56d8d673cb18489c70738f0e6d77607) Thanks [@mimshins](https://github.com/mimshins)! - Let post text fill the column. Paragraphs, lists, and quotes are now as wide as
  the code blocks and figures around them instead of stopping at 65 characters.

- [`f93a9c4`](https://github.com/mimshins/sudo-overclock/commit/f93a9c49223dfeaab9dbbbf6f9cdaf26eef20c66) Thanks [@mimshins](https://github.com/mimshins)! - State each post image's aspect ratio outright, so Chrome DevTools stops
  reporting lazy-loaded post images as lacking dimensions. Nothing changes on the
  page: the space an image reserves is the same as before.

- [`9b3659c`](https://github.com/mimshins/sudo-overclock/commit/9b3659cea376c369cd4fd3fe3480671d26235cf0) Thanks [@mimshins](https://github.com/mimshins)! - Shrink the cover on the first card of the blog index to the same thumbnail the
  other cards use, so one post no longer fills half the screen. On small screens
  every card shows its whole cover above the text.

## 0.4.1

### Patch Changes

- [`2e85059`](https://github.com/mimshins/sudo-overclock/commit/2e85059dd4fd6d15ce12568a92a406882ff11b07) Thanks [@mimshins](https://github.com/mimshins)! - Update Next.js and the development tooling to versions without known security
  advisories.

## 0.4.0

### Minor Changes

- [`b2fdffd`](https://github.com/mimshins/sudo-overclock/commit/b2fdffd6fcea5b155754bffb0b57abf44e3650c5) Thanks [@mimshins](https://github.com/mimshins)! - Redesign cards and buttons around one gesture. Cards trade the full border for
  corner brackets that light up and step outward on hover and focus. Buttons draw
  their own brackets, so screen readers hear "read the blog" instead of the
  punctuation; the main action in a view is now a filled button, hover styling no
  longer sticks after a tap on touch screens, and a disabled button is a hatched
  plate with a readable label instead of a faded one.

- [`7af2b25`](https://github.com/mimshins/sudo-overclock/commit/7af2b25c6034816a58e958a6b2b4b4833ec6da77) Thanks [@mimshins](https://github.com/mimshins)! - Add a logo: a pixel prompt whose cursor leaves a fading trail. It replaces the
  typed `>` in the header (the cursor arrives once on load), the favicon, and the
  README lockup. The header brand and links no longer wrap, and the menu button
  takes over below 720px.

- [`0c79861`](https://github.com/mimshins/sudo-overclock/commit/0c79861b8fbd7c69fe4b3456786111597c482831) Thanks [@mimshins](https://github.com/mimshins)! - Give the home page something to scroll to: the three newest posts and four
  projects sit below the hero, each with a link to the full list. On the blog
  index the first post leads with a larger card and its whole cover, and the list
  is wider.

- [`b7c98ef`](https://github.com/mimshins/sudo-overclock/commit/b7c98ef5406ccb22574f15e70b9bac15e6057792) Thanks [@mimshins](https://github.com/mimshins)! - Redraw the table of contents. Each heading gets a pixel marker on a dotted
  rail: a ring for sections ahead, a dot for sections read, and a lit block on the
  current one, in place of the text `>` and the inset bar. A block meter beside
  "on this page" shows how far down the page you are.

- [`77717a8`](https://github.com/mimshins/sudo-overclock/commit/77717a8a203630c6c2317c4a41cd05d2dc369d9d) Thanks [@mimshins](https://github.com/mimshins)! - Add a print stylesheet. A printed page is black ink on white whichever theme is
  on screen, without the header, footer, background, table of contents, or copy
  buttons. Code blocks wrap instead of being cut off, external links print their
  address, and figures, tables, and code blocks are kept on one page.

- [`10fb858`](https://github.com/mimshins/sudo-overclock/commit/10fb858fab8c0f5577a98c60e9698f5a6a258b6c) Thanks [@mimshins](https://github.com/mimshins)! - Posts can now carry a cover. A post declares an optional `cover` (an SVG file, a
  required description, and a focal point) and the cover appears under the
  description on the post page and, cropped around the focal point, on the post's
  card. Covers are drawn in the site's phosphor collage
  style from the same colors as the rest of the site, so they follow the light and
  dark themes. A cover that uses scripts, images, links, or off-palette colors is
  rejected when the site is built and when a draft is checked.

- [`05b8253`](https://github.com/mimshins/sudo-overclock/commit/05b82531b330dea25a4b69b3b5cd773f44bc276e) Thanks [@mimshins](https://github.com/mimshins)! - Posts can now include figures. A bar or line chart, a flow diagram, or an
  interactive figure is written as a short block in the post and drawn when the
  site is built. Charts keep their exact numbers in a table, diagrams follow the
  site's colors and themes, and the first interactive figure is a token bucket you
  can fill and drain with the keyboard. Figures read without JavaScript, are
  numbered, and print with their controls hidden. A block with a mistake is
  rejected when the site is built and when a draft is checked.

- [`7ed5bf5`](https://github.com/mimshins/sudo-overclock/commit/7ed5bf503d145ec34de7fd5037610abb1ead23ad) Thanks [@mimshins](https://github.com/mimshins)! - Remove the reading page (`/reading/`), its background, and its book covers. The
  header, sitemap, and `llms.txt` no longer link to it.

- [`7ed5bf5`](https://github.com/mimshins/sudo-overclock/commit/7ed5bf503d145ec34de7fd5037610abb1ead23ad) Thanks [@mimshins](https://github.com/mimshins)! - Add a projects page (`/projects/`) listing open-source work, each card linking
  to its repository. It is in the header, the sitemap, and `llms.txt`.

### Patch Changes

- [`c713555`](https://github.com/mimshins/sudo-overclock/commit/c713555e2e67c5acaf49a9c15af0f8b716c617d4) Thanks [@mimshins](https://github.com/mimshins)! - Make the phosphor background affordable on phones. The canvas is now a sticky
  backdrop one viewport tall instead of growing with the page, so a long blog
  index costs the same as a short one. Its paint work is capped per frame, it
  starts after the page has loaded, and a device that cannot keep up gets a still
  field instead of a stalled page. Touch devices drop the backdrop blur behind
  glass panels and the blend mode of the grain. The background photo and the
  italic text face are no longer preloaded at high priority.

## 0.3.0

### Minor Changes

- [`aa4168a`](https://github.com/mimshins/sudo-overclock/commit/aa4168a7373c91d1caeca35d33068371312d9ad0) Thanks [@mimshins](https://github.com/mimshins)! - Give every page its own Open Graph and Twitter metadata (title, description,
  canonical URL, `article` details for posts) and a build-time 1200×630 share card
  at `<path>og.png`, drawn as phosphor dots from the page's background.
  Tag links in pages, the sitemap, and `llms.txt` are now percent-encoded, so a
  tag with a reserved character such as `#` keeps its URL intact.

- [`1e2cc82`](https://github.com/mimshins/sudo-overclock/commit/1e2cc829a0d4c1c9420be0f39c973033d7b61db4) Thanks [@mimshins](https://github.com/mimshins)! - Make the phosphor background cheaper and touch-aware. Resizing no longer
  rebuilds the whole field. Bursts are coalesced, a container that only gets
  shorter (a mobile toolbar sliding in) keeps its dots, and a real rebuild keeps
  the surviving dots in place without replaying the pop-in. Background photos are
  preloaded and decoded once per visit, so navigating back or switching theme
  reuses them. On touch screens, where there is no hover, a slow phosphor swell
  now rolls across the background instead.

### Patch Changes

- [`8a965b2`](https://github.com/mimshins/sudo-overclock/commit/8a965b2fd61bf61f0a76743f1c9bded71ab44782) Thanks [@mimshins](https://github.com/mimshins)! - Give the about and reading pages backgrounds of their own, both generated
  procedurally: a phosphor fingerprint mid-scan (`whoami`) for about, and an open
  book with the line being read in inverse video for reading. The blog
  background is re-encoded at less than half its previous size.

## 0.2.1

### Patch Changes

- [`a4246bb`](https://github.com/mimshins/sudo-overclock/commit/a4246bb79d7d348d3fc264f1e9ca182addbcd405) Thanks [@mimshins](https://github.com/mimshins)! - Serve the JetBrains Mono text face from the site itself instead of Google
  Fonts, make tag counts readable on the dark theme, and tidy the styles behind
  headers, links, cards, and covers so they follow the design system.

- [`2ebb7e4`](https://github.com/mimshins/sudo-overclock/commit/2ebb7e4947551f477717f9bf82b585f0274a8720) Thanks [@mimshins](https://github.com/mimshins)! - Parse post front matter with the maintained `yaml` package instead of
  gray-matter, and force patched versions of vulnerable build-time dependencies.

- [`799ec44`](https://github.com/mimshins/sudo-overclock/commit/799ec44abb60a841250463a4cccc9f7aeeaf4303) Thanks [@mimshins](https://github.com/mimshins)! - Make the site easier to read: heavier display headings (pixel double-strike),
  fuller body text on the light theme with a 65-character measure, leaders as
  bold phosphor tabs, a clearly marked current section in the table of contents,
  frosted, borderless filter chips and bracket buttons with a readable hover,
  more opaque panels over the background, crisper borders on dark, a theme toggle
  that names the theme it switches to, and no stray border above the first
  history entry.

## 0.2.0

### Minor Changes

- [`708a156`](https://github.com/mimshins/sudo-overclock/commit/708a15658b2cdd345fe1d55eea90b1ef726d649e) Thanks [@mimshins](https://github.com/mimshins)! - Add a CRT 404 page (ASCII art, scanlines, one-shot glitch), draw page and
  section leaders with box-drawing rules through a shared `Leader` primitive, and
  move the root font size to the browser default (16px) so rem tokens render at
  their intended sizes.

- [`76336d5`](https://github.com/mimshins/sudo-overclock/commit/76336d57ea92c5bef89ace7551bf04d6dff1c60f) Thanks [@mimshins](https://github.com/mimshins)! - Show what is live: the footer, the feed's generator, and `llms.txt` carry the
  released code version and the commit the posts were built from.

- [`422476e`](https://github.com/mimshins/sudo-overclock/commit/422476eb869e0046baf380a0ce623ee094cd89e4) Thanks [@mimshins](https://github.com/mimshins)! - Add the paper-CRT light theme: ink on green-bar paper (with banded code
  listings), a `[ light ]` toggle in
  the header that follows your OS until you choose, inverse-video text
  selection, and backgrounds drawn as ink dots on paper. Also fixes invisible
  text on filled neutral buttons and low-contrast diff colors in code blocks,
  and keeps the background field still under reduced motion.

### Patch Changes

- [`564a904`](https://github.com/mimshins/sudo-overclock/commit/564a90481ee54f643ddbd36a9aa2998186c1df65) Thanks [@mimshins](https://github.com/mimshins)! - Make the blog UI speak its state to assistive tech: the home calls to action
  are named by their visible text (`[ read the blog ]`, `[ who am i ]`) instead of
  two identical "read more" labels; the blog sort toggle is named by its visible
  order (`[ newest ]` / `[ oldest ]`) instead of a stateless "toggle sort order";
  a successful code copy is announced through a polite live region and the copy
  button is named by its visible label; and the "on this page" caption no longer
  renders for posts without headings.

- [`564a904`](https://github.com/mimshins/sudo-overclock/commit/564a90481ee54f643ddbd36a9aa2998186c1df65) Thanks [@mimshins](https://github.com/mimshins)! - Make shared primitives do what their props say: button sizes now set padding
  and type (buttons gain a small padded hit area), `Lead` sizes apply,
  `Caption uppercase={false}` turns off uppercase, `ListItem` honors `as`,
  clickable tags expose `aria-pressed`, and the blockquote marker is hidden from
  screen readers.
