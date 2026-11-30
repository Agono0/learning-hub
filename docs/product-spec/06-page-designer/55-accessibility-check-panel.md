# 06.55 Page designer: the accessibility check panel

Repo checked at commit a51a9b1e. Template: `../00-entry-template.md`. Baseline read from the board code, the style code and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. Accessibility rules for designed surfaces are DSG-300s; this covers the panel that reports on them.

### DSG-5500 What the panel checks

- **Parent / sub-features:** child of DSG-306, children DSG-5500.1 (checks), DSG-5500.2 (report), DSG-5500.3 (limits)
- **What it does:** Runs a fixed list of checks over a page and reports what it finds, without scoring the page.
- **Rules and edge cases:**
  - 1. The panel checks five things: text contrast against its backing, text size below the minimum, blocks with no accessible name, images with no description, and targets below the minimum size.
  - 2. Each finding names the block, the check and the measured value against the rule, such as a contrast ratio of 3.1 against 4.5.
  - 3. Findings are listed by block in reading order, so a designer works down the page.
  - 4. The panel runs on demand and never on every keystroke, and it never blocks saving or sharing.
  - 5. A page with no findings says so plainly, with the number of blocks checked.
  - 6. The panel never changes the page and offers no automatic fix.
  - 7. A test asserts each of the five checks produces a finding for a fixture that breaks it.
- **Data:** check results.
- **API and events:** none.
- **UI:** a panel opened from the page menu.
- **Repo placement:** board, accessibility checks.
- **Dependencies:** DSG-306.
- **Acceptance:**
  - [ ] Five checks.
  - [ ] Each finding names block, check and value.
  - [ ] On demand only, never blocking.
  - [ ] No automatic fix.
- **Test plan:** unit (five fixtures), integration (open the panel).
- **Sources:** our design.
- **Baseline:** `[ ]` panel exists without a specified check list.
- **Arabic and RTL:** Findings are translated; measured values stay numeric.

### DSG-5501 A finding the designer disagrees with

- **Parent / sub-features:** child of DSG-5500, children DSG-5501.1 (dismiss), DSG-5501.2 (effect), DSG-5501.3 (limits)
- **What it does:** Lets a designer dismiss a finding with a reason, since a check can be wrong about context.
- **Rules and edge cases:**
  - 1. A finding can be dismissed with one of three reasons: the text is decorative, the image is described in the surrounding text, or the target is not interactive.
  - 2. A dismissal is stored per block and per check, and the panel shows it as dismissed with the reason.
  - 3. A dismissed finding is not re-reported until the block's relevant value changes.
  - 4. A dismissal is never shared, exported or sent anywhere, since it is the designer's own note about their page.
  - 5. A dismissal does not change the page, so the underlying value is unchanged.
  - 6. No copy says a dismissed finding is resolved.
  - 7. A test asserts a dismissal is kept and re-surfaces after a value change.
- **Data:** dismissals per block and check.
- **API and events:** none.
- **UI:** a dismiss action with a reason list.
- **Repo placement:** accessibility checks.
- **Dependencies:** DSG-5500.
- **Acceptance:**
  - [ ] Three reasons.
  - [ ] Kept per block and check.
  - [ ] Re-surfaces after a value change.
  - [ ] Never exported.
- **Test plan:** unit (dismissal lifecycle), integration (change a value).
- **Sources:** our design.
- **Baseline:** `[ ]` no dismissal path.
- **Arabic and RTL:** Reasons are translated.

### DSG-5502 Contrast findings over images and scenes

- **Parent / sub-features:** child of DSG-5500, children DSG-5502.1 (measurement), DSG-5502.2 (unknown), DSG-5502.3 (limits)
- **What it does:** Handles the hardest case, text over an image, where the measured contrast depends on what is behind the text.
- **Rules and edge cases:**
  - 1. For text over an image, the panel measures the contrast against the darkest and lightest points behind the text and reports the worst ratio.
  - 2. Where a solid backing is used behind the text, the panel measures against the backing and states that it did.
  - 3. Where the image is animated or a video, the panel reports the finding as unmeasurable and asks for a solid backing instead of guessing.
  - 4. An unmeasurable finding is not dismissed automatically and stays in the list until a backing is added or the designer dismisses it.
  - 5. The panel never samples a single pixel and reports it as the page's contrast.
  - 6. A test asserts an animated background produces an unmeasurable finding.
- **Data:** measurements per block.
- **API and events:** none.
- **UI:** a worst ratio with a note.
- **Repo placement:** accessibility checks.
- **Dependencies:** DSG-5500.
- **Acceptance:**
  - [ ] Worst ratio over the text area.
  - [ ] Backing measured and stated.
  - [ ] Animated backgrounds unmeasurable.
  - [ ] Never a single pixel sample.
- **Test plan:** unit (measurement fixtures), visual check with a backing.
- **Sources:** our design.
- **Baseline:** `[ ]` no image contrast rule.
- **Arabic and RTL:** Not applicable beyond measured values.

### DSG-5503 The panel on a shared page

- **Parent / sub-features:** child of DSG-5500, children DSG-5503.1 (who), DSG-5503.2 (scope), DSG-5503.3 (limits)
- **What it does:** Decides who can run the panel, since findings reveal a page's structure.
- **Rules and edge cases:**
  - 1. The owner and an editor with edit access can run the panel.
  - 2. A viewer and a guest cannot, and the panel is absent rather than disabled in those views.
  - 3. The panel never reports on blocks outside the page it was run on, including blocks on child pages (DSG-5100).
  - 4. Findings are computed locally and never sent anywhere, and no finding leaves the device.
  - 5. An editor's dismissals are their own and are not shown to the owner (DSG-4401 rule 1 is the note equivalent).
  - 6. A test asserts the panel is absent in a guest view and that findings are not transmitted.
  - 7. A test asserts an editor's dismissals are invisible to the owner.
- **Data:** panel access per state.
- **API and events:** none.
- **UI:** the panel per access state.
- **Repo placement:** accessibility checks, sharing.
- **Dependencies:** DSG-5500, DSG-4200.
- **Acceptance:**
  - [ ] Owner and editor only.
  - [ ] Absent in viewer and guest views.
  - [ ] This page only.
  - [ ] Findings never transmitted.
- **Test plan:** integration (each access state), unit (no transmission).
- **Sources:** our design.
- **Baseline:** `[ ]` no panel access rules.
- **Arabic and RTL:** Not applicable beyond the panel's own layout.

### DSG-5504 What the panel does not promise

- **Parent / sub-features:** child of DSG-5500, children DSG-5504.1 (no conformance), DSG-5504.2 (wording), DSG-5504.3 (limits)
- **What it does:** Keeps the panel from being read as an accessibility certification or a guarantee.
- **Rules and edge cases:**
  - 1. No copy claims the panel makes a page accessible or conformant with any standard or level.
  - 2. The panel states it checks five specific things and nothing else, in one line.
  - 3. It does not check reading order for a screen reader, keyboard operability of a block's own controls, or whether the text makes sense.
  - 4. No copy calls a page accessible, compliant or verified when the panel is clean.
  - 5. The panel never produces a score, a grade or a percentage.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no panel string names a standard or a conformance level.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line at the top of the panel.
- **Repo placement:** strings.
- **Dependencies:** DSG-5500.
- **Acceptance:**
  - [ ] No conformance claim.
  - [ ] Five checks stated as the limit.
  - [ ] Three things it cannot check named.
  - [ ] No score.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
