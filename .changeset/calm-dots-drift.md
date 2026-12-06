---
"sudo-overclock": patch
---

Make the phosphor background affordable on phones. The canvas is now a sticky
backdrop one viewport tall instead of growing with the page, so a long blog
index costs the same as a short one. Its paint work is capped per frame, it
starts after the page has loaded, and a device that cannot keep up gets a still
field instead of a stalled page. Touch devices drop the backdrop blur behind
glass panels and the blend mode of the grain. The background photo and the
italic text face are no longer preloaded at high priority.
