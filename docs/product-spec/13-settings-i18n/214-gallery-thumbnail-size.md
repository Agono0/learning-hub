# 13.214 Gallery thumbnail size display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SZY-001, SZY-002, SZY-003, SZY-004, SZY-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SZY block: thumbnail size choices in the media gallery, the grid behavior at each size, and performance at large counts. The gallery surface lives in the GRL block; this file covers the size control. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SZY-001 Thumbnail size choices

- **Parent / sub-features:** Parent surface: Settings -> Media -> Thumbnail size.
- **What it does:** the gallery offers three thumbnail sizes: small, medium (default) and large; the choice persists per device.
- **Rules and edge cases:**
  1. Choices: small, medium, large; default medium, tested.
  2. The choice applies to media gallery surfaces (GRL rules), not record attachments lists, documented.
  3. The size control lives on the gallery surface and in settings; both stay in sync, tested.
  4. The choice persists per device and never syncs (display comfort is per-device), documented.
  5. Size changes animate per the motion settings (TRX rules), tested.
- **Data:** Per-device size choice.
- **API and events:** Local persistence.
- **UI:** Size control.
- **Repo placement:** Gallery surfaces; settings.
- **Dependencies:** GRL-001, the Settings reading options, TRX-001.
- **Acceptance:**
  - [ ] Control sync (UI test).
  - [ ] Animation behavior (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Control labels localize; grid flows RTL-correct.

### SZY-002 Grid behavior per size

- **Parent / sub-features:** Parent surface: Settings -> Media -> Thumbnail size.
- **What it does:** the grid computes column counts from the size choice and available width; labels show per size rules.
- **Rules and edge cases:**
  1. Column counts derive from width divided by the size's target, within documented bounds, documented.
  2. Small size hides captions; medium shows title on demand; large shows title and date, documented.
  3. The grid keeps square cells at every size, tested.
  4. Resize or rotation recomputes columns without losing scroll position, tested.
  5. The size rules hold on phones and tablets, tested on both classes.
- **Data:** None.
- **API and events:** None.
- **UI:** Gallery grid.
- **Repo placement:** Gallery surfaces.
- **Dependencies:** GRL-001, SZY-001.
- **Acceptance:**
  - [ ] Column computation (UI tests).
  - [ ] Scroll retention (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Captions localize; grid order follows reading direction.

### SZY-003 Thumbnail quality and data use

- **Parent / sub-features:** Parent surface: Settings -> Media -> Thumbnail size.
- **What it does:** thumbnails render at the resolution their size needs; remote media thumbs follow the data-saver rules honestly.
- **Rules and edge cases:**
  1. Thumbs render at the pixel size the grid cell needs, never full-resolution decode for thumbs, documented.
  2. Remote media thumbnails follow the data-saver settings and remote-content rules (RMU), tested.
  3. The docs state thumbnail loading counts as data use and how data-saver limits it.
  4. Failed thumbnail loads render the type icon placeholder, never a broken frame (GRL rules), tested.
  5. Thumbnail caches follow the media cache rules (MED), including clearing.
- **Data:** Thumbnail cache.
- **API and events:** Local persistence.
- **UI:** Gallery grid.
- **Repo placement:** Gallery surfaces.
- **Dependencies:** MED-001, RMU-001, SZY-001.
- **Acceptance:**
  - [ ] Resolution policy (code review check).
  - [ ] Failure placeholder (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Platform media knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Placeholder behavior locale-neutral.

### SZY-004 Size choice and accessibility

- **Parent / sub-features:** Parent surface: Settings -> Media -> Thumbnail size.
- **What it does:** every size keeps accessible labels; the grid exposes items with their titles and dates regardless of visual captions.
- **Rules and edge cases:**
  1. Every thumbnail announces title and date to assistive tech even when captions hide (ACC rules), tested.
  2. The size control itself is labeled and adjustable by keyboard, tested.
  3. Touch targets meet minimums at small size, enforced.
  4. Large size pairs with large type settings without layout breakage, tested.
  5. The behaviors list in the accessibility help article.
- **Data:** None.
- **API and events:** None.
- **UI:** Gallery grid.
- **Repo placement:** Gallery surfaces.
- **Dependencies:** ACC-002, SZY-001.
- **Acceptance:**
  - [ ] Announcements (manual scripted pass).
  - [ ] Touch targets (UI test).
- **Test plan:** Manual; UI.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.

### SZY-005 Grid performance at scale

- **Parent / sub-features:** Parent surface: Settings -> Media -> Thumbnail size.
- **What it does:** galleries with thousands of items scroll smoothly at every size; thumbnail decode stays off the scroll path.
- **Rules and edge cases:**
  1. Thumbnail decode runs off the main thread with placeholder-first rendering, documented.
  2. The contract: full frame-rate fling through 5,000-item galleries on the reference device, stated.
  3. Small size reduces decode pressure; the docs note it as the performance choice.
  4. The grid virtualizes rows; off-screen items cost nothing, documented.
  5. Memory pressure trims thumbnail caches per the media cache rules (MED), tested.
- **Data:** Thumbnail cache.
- **API and events:** Local persistence.
- **UI:** Gallery grid.
- **Repo placement:** Gallery surfaces.
- **Dependencies:** MED-001, SZY-001.
- **Acceptance:**
  - [ ] Scroll benchmark (manual run).
  - [ ] Virtualization (code review check).
- **Test plan:** Manual; code review.
- **Sources:** Platform performance knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.
