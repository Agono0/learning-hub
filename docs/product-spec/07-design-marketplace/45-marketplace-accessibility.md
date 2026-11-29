# 07.45 Design marketplace: using it with a keyboard and a screen reader

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, the marketplace pages and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. The accessibility commitments themselves are MKT-3200; this covers how the marketplace's own screens behave.

### MKT-4400 Browsing with a keyboard only

- **Parent / sub-features:** child of MKT-3200, children MKT-4400.1 (order), MKT-4400.2 (actions), MKT-4400.3 (limits)
- **What it does:** Makes every marketplace screen operable with a keyboard, in an order that matches what a reader sees.
- **Rules and edge cases:**
  - 1. Tab order follows reading order on every marketplace screen, including the front page's four sections.
  - 2. Each item row is one tab stop, and its install or open action is reachable inside it without a second tab stop per row.
  - 3. The search field, the group filter and the category links are each reachable in a fixed order that does not change between visits.
  - 4. Escape closes any panel and returns focus to the control that opened it.
  - 5. No action requires a hover, a right click or a drag.
  - 6. Focus is visible at every step, with a ring that meets the app's contrast rule.
  - 7. A test asserts every interactive element on the item page is reachable by Tab.
- **Data:** focus order.
- **API and events:** none.
- **UI:** keyboard operable screens.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-3200.
- **Acceptance:**
  - [ ] Reading order tab order.
  - [ ] One tab stop per row.
  - [ ] Escape restores focus.
  - [ ] No hover or drag actions.
- **Test plan:** keyboard only pass over five screens, unit (focus order snapshot).
- **Sources:** our design.
- **Baseline:** `[ ]` keyboard path not specified.
- **Arabic and RTL:** Tab order follows the mirrored reading order.

### MKT-4401 What a screen reader says about an item

- **Parent / sub-features:** child of MKT-4400, children MKT-4401.1 (labels), MKT-4401.2 (state), MKT-4401.3 (limits)
- **What it does:** Gives each item row and its actions a name that reads as a sentence rather than a pile of words.
- **Rules and edge cases:**
  - 1. A row announces the item name, its kind, whether it is installed, and its size when not installed, in that order.
  - 2. The action announces what it does with the item's name, such as install followed by the name.
  - 3. A flashing scene marker announces as a warning word before the item name, so it is not missed (AMB-3902 rule 2).
  - 4. Decorative artwork is hidden from the screen reader, and a still frame carries the scene description instead (AMB-3901).
  - 5. State changes are announced once: install started, install finished, install failed.
  - 6. No label contains a symbol read aloud, such as a star or a chevron.
  - 7. A test asserts each row's accessible name contains the four parts in order.
- **Data:** accessible names.
- **API and events:** none.
- **UI:** row and action labels.
- **Repo placement:** marketplace pages, strings.
- **Dependencies:** MKT-4400.
- **Acceptance:**
  - [ ] Four parts in order.
  - [ ] Actions named with the item.
  - [ ] Warning marker first.
  - [ ] No symbol read aloud.
- **Test plan:** screen reader pass, unit (name composition).
- **Sources:** our design.
- **Baseline:** `[ ]` labels are visual only.
- **Arabic and RTL:** Names are composed per language, not concatenated from translated fragments (MKT-3702 rule 3).

### MKT-4402 Text size and contrast on marketplace pages

- **Parent / sub-features:** child of MKT-4400, children MKT-4402.1 (scaling), MKT-4402.2 (contrast), MKT-4402.3 (limits)
- **What it does:** Keeps the marketplace readable when the text is large or the reader needs high contrast.
- **Rules and edge cases:**
  - 1. Text scales to 200 percent without clipping, and rows grow with it rather than truncating.
  - 2. Text meets the app's contrast rule at both normal and large sizes, including text over artwork, where a solid backing is used.
  - 3. Forced colours mode is respected, and no information is carried by colour alone.
  - 4. The installed marker and the flashing marker each carry a word, not only a colour or an icon.
  - 5. No text is rendered as an image, including in the empty and error states.
  - 6. Zooming to 200 percent never requires horizontal scrolling on a phone width.
  - 7. A test asserts contrast on the row text and the marker text.
- **Data:** style values.
- **API and events:** none.
- **UI:** scalable, high contrast pages.
- **Repo placement:** styles, marketplace pages.
- **Dependencies:** MKT-4400.
- **Acceptance:**
  - [ ] 200 percent without clipping.
  - [ ] Contrast met at both sizes.
  - [ ] Markers carry words.
  - [ ] No text as image.
- **Test plan:** visual check at 200 percent and in forced colours, contrast measurement.
- **Sources:** our design.
- **Baseline:** `[ ]` scaling not specified.
- **Arabic and RTL:** Scaling applies in both directions; the layout mirrors.

### MKT-4403 Target sizes and touch on marketplace pages

- **Parent / sub-features:** child of MKT-4400, children MKT-4403.1 (targets), MKT-4403.2 (spacing), MKT-4403.3 (limits)
- **What it does:** Keeps the marketplace usable with a thumb, since most readers install from a phone.
- **Rules and edge cases:**
  - 1. Every action target is at least 44 by 44 points, including the row's install action and the report link.
  - 2. Adjacent targets have at least 8 points between them, so a mis-tap does not hit the wrong action.
  - 3. A destructive action, such as removing an item, is never placed beside the primary action.
  - 4. Targets grow with text size and never overlap at 200 percent.
  - 5. A row's whole surface is not a target when it contains an action, so a tap on the row does not install.
  - 6. No action is triggered by a long press only.
  - 7. A test asserts minimum target size and spacing on the item page and the list rows.
- **Data:** layout measurements.
- **API and events:** none.
- **UI:** larger targets with spacing.
- **Repo placement:** styles, marketplace pages.
- **Dependencies:** MKT-4400.
- **Acceptance:**
  - [ ] 44 by 44 minimum.
  - [ ] 8 points between targets.
  - [ ] Destructive actions apart.
  - [ ] No long press only actions.
- **Test plan:** measurement test, manual thumb pass.
- **Sources:** our design.
- **Baseline:** `[ ]` target sizes not specified.
- **Arabic and RTL:** Spacing mirrors; sizes are direction independent.

### MKT-4404 Reduced motion in the marketplace

- **Parent / sub-features:** child of MKT-4400, children MKT-4404.1 (motion), MKT-4404.2 (system), MKT-4404.3 (limits)
- **What it does:** Keeps the marketplace still for a reader who asked their device for less motion.
- **Rules and edge cases:**
  - 1. The marketplace has no auto playing motion to begin with (MKT-3600 rule 5), so reduce motion removes the remaining transitions.
  - 2. Page transitions become instant cuts, and the install progress indicator becomes a static text state.
  - 3. A scene's motion preview does not play at all when reduce motion is on (AMB-3900 rule 5 is the app side).
  - 4. The system setting is respected without a separate app setting.
  - 5. No content is only available through motion.
  - 6. A test asserts no transition runs when reduce motion is set.
- **Data:** motion preference.
- **API and events:** none.
- **UI:** instant transitions.
- **Repo placement:** styles, marketplace pages.
- **Dependencies:** MKT-4400.
- **Acceptance:**
  - [ ] Transitions removed.
  - [ ] Progress as text.
  - [ ] No motion previews.
  - [ ] System setting respected.
- **Test plan:** visual check with reduce motion, unit (transition check).
- **Sources:** our design.
- **Baseline:** `[ ]` no reduce motion handling.
- **Arabic and RTL:** Not applicable beyond the transitions.

### MKT-4405 What the marketplace does not claim about accessibility

- **Parent / sub-features:** child of MKT-4400, children MKT-4405.1 (no standard), MKT-4405.2 (wording), MKT-4405.3 (limits)
- **What it does:** Keeps the marketplace from claiming a standard or full accessibility while gaps may remain.
- **Rules and edge cases:**
  - 1. No copy claims conformance with any accessibility standard or level.
  - 2. No copy says the marketplace is fully accessible or usable by everyone.
  - 3. The help page lists what is supported today: keyboard path, screen reader names, 200 percent scaling, larger targets, reduced motion.
  - 4. A reader can report a barrier from the help form, and it is treated as a defect.
  - 5. The report asks what the reader was doing and what happened, and nothing about their condition.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no marketplace string names a standard or a conformance level.
- **Data:** statement text.
- **API and events:** none.
- **UI:** a support section in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-4400.
- **Acceptance:**
  - [ ] No conformance claim.
  - [ ] Five supported items listed.
  - [ ] Barrier reports treated as defects.
  - [ ] No condition questions.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
