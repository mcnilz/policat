# 14: Flag missing English site content during setup

**What to build:** Help administrators identify incomplete site pages before publishing.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Identify essential operator-supplied texts and document the English baseline, including the Terms title and body.
- [x] During setup, show administrators each missing or empty English entry and where to edit it. Preserve authored translations and avoid supplying invented legal text.
- [x] Exercise missing, partially completed and complete Terms content. Verify another language alone does not clear the English warning, saving English clears it and the public page renders the supplied content.

## Resolution

[Setup instructions](../../../docs/localization.md). The site-content scenario reproduced missing warnings, then a stale empty public title after inserting partial content. Reading the two entries directly on Terms view misses fixed the latter. The isolated run passed through saving and anonymous rendering. No legal text was seeded.
