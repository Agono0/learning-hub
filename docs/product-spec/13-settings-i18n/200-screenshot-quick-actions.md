# 13.200 Screenshot quick actions display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VXD-001, VXD-002, VXD-003, VXD-004, VXD-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VXD block: the quick actions offered after the learner takes a screenshot inside the app (attach to a record, annotate, share), their privacy behavior and platform variance. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VXD-001 Screenshot detection and quick actions

- **Parent / sub-features:** Parent surface: Settings -> General -> Screenshots.
- **What it does:** when the learner takes a screenshot with the app in the foreground, a quick-action strip offers attach, annotate or share.
- **Rules and edge cases:**
  1. The strip offers: attach to current record, annotate, share, dismiss; the set documents in help.
  2. The strip appears only when the platform supports screenshot detection, stated per platform.
  3. The strip auto-dismisses after a documented interval and never blocks the surface, tested.
  4. Taking a screenshot never triggers any upload or sync by itself, enforced.
  5. The feature toggles in settings; default on where supported.
- **Data:** Per-device feature flag.
- **API and events:** Platform screenshot APIs.
- **UI:** Quick-action strip.
- **Repo placement:** Global (foreground only).
- **Dependencies:** STG-001.
- **Acceptance:**
  - [ ] Strip behavior (manual device pass).
  - [ ] No auto-upload (code review check).
- **Test plan:** Manual; code review.
- **Sources:** Platform screenshot knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strip labels localize.

### VXD-002 Attach-to-record flow

- **Parent / sub-features:** Parent surface: Settings -> General -> Screenshots.
- **What it does:** attach saves the screenshot as media on the current record; the flow names the destination before saving.
- **Rules and edge cases:**
  1. Attach shows the destination record's title before saving; a wrong context offers a picker instead, tested.
  2. The screenshot stores as a local media item following the media rules (MED), including sync behavior.
  3. The saved item shows its capture time in the record's media list (GRL rules).
  4. Attach in a locked record inherits the lock immediately (LCK rules), enforced.
  5. Undo after attach removes the media item cleanly, tested.
- **Data:** Media rows.
- **API and events:** Local persistence; sync.
- **UI:** Attach confirmation.
- **Repo placement:** Records; media lists.
- **Dependencies:** GRL-001, LCK-001, MED-001, VXD-001.
- **Acceptance:**
  - [ ] Destination naming (UI test).
  - [ ] Undo (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Confirmation text localizes.

### VXD-003 Annotate flow

- **Parent / sub-features:** Parent surface: Settings -> General -> Screenshots.
- **What it does:** annotate opens a small markup surface with pen, highlight and crop; annotations flatten into the saved image.
- **Rules and edge cases:**
  1. The markup tool set: pen, highlighter, crop, undo; the set documents in help.
  2. Saving flattens annotations into a new image; the original screenshot stays unchanged in the photo library, documented.
  3. The annotate surface follows the app's theme and RTL layout rules, tested.
  4. Markup colors come from a fixed accessible palette (ACC rules), tested.
  5. Cancel discards without saving anything, tested.
- **Data:** Annotated image rows.
- **API and events:** Local persistence.
- **UI:** Markup surface.
- **Repo placement:** Screenshot flow.
- **Dependencies:** ACC-001, RTL-001, VXD-001.
- **Acceptance:**
  - [ ] Tool set (UI test).
  - [ ] Original preservation (unit test).
- **Test plan:** UI; unit.
- **Sources:** Platform markup knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Markup surface mirrors in RTL; labels localize.

### VXD-004 Screenshot privacy notes

- **Parent / sub-features:** Parent surface: Settings -> General -> Screenshots.
- **What it does:** the docs state what screenshots capture and remind the learner that locked content in a screenshot leaves the app's protection.
- **Rules and edge cases:**
  1. Help states plainly: a screenshot captures whatever is on screen, including locked content if it is visible.
  2. Locked surfaces offer a setting to blank their content in screenshots where the platform supports it (LCK rules), documented.
  3. The quick-action strip never appears over the locked section's entry prompt, tested.
  4. The app never detects or restricts screenshots beyond platform capabilities, stated.
  5. The privacy notes list in the locked-section help article.
- **Data:** Per-device blanking flag.
- **API and events:** Platform screenshot APIs.
- **UI:** Help article.
- **Repo placement:** Help; locked section.
- **Dependencies:** LCK-001, VXD-001.
- **Acceptance:**
  - [ ] Blanking behavior (manual device pass, where supported).
  - [ ] Help accuracy (copy review).
- **Test plan:** Manual; release process.
- **Sources:** Platform screenshot knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes in both locales.

### VXD-005 Share flow from the strip

- **Parent / sub-features:** Parent surface: Settings -> General -> Screenshots.
- **What it does:** share sends the screenshot through the system share sheet; the app adds no watermark and strips no metadata beyond platform defaults.
- **Rules and edge cases:**
  1. Share opens the system share sheet with the image only; no app branding or text attaches, tested.
  2. The flow states in help that image metadata follows platform defaults, not app policy.
  3. Sharing from a locked surface warns once per session that content is leaving the lock (LCK rules), tested.
  4. The share action never logs the recipient anywhere, enforced.
  5. The behaviors list in the screenshot help article.
- **Data:** None.
- **API and events:** System share sheet.
- **UI:** Share flow.
- **Repo placement:** Screenshot flow.
- **Dependencies:** SHS-001, VXD-001.
- **Acceptance:**
  - [ ] Plain share (manual device pass).
  - [ ] Locked warning (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Platform sharing knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Warning text localizes.
