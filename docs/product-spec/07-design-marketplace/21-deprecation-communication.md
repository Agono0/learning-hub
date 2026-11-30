# 07.21 Design marketplace: telling users a theme is going away

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/online/index.ts` (`communityItemSchema`) and the deprecation rules in MKT-703. Everything below is our design unless a Sources line says otherwise.

### MKT-2000 Notice before a theme is removed

- **Parent / sub-features:** child of MKT-703, children MKT-2000.1 (notice), MKT-2000.2 (timing), MKT-2000.3 (channels)
- **What it does:** Users who have a theme installed get a clear notice with the reason and a successor suggestion before the theme is removed from browse.
- **Rules and edge cases:**
  - 1. The notice goes to users with an install record only, once, and names the theme and the reason category.
  - 2. A publisher's own removal gets at least 30 days between the notice and the removal; a moderation removal is immediate and shows the moderation reason.
  - 3. The notice appears in the theme list and in the theme detail page, not as a pop up.
  - 4. It suggests a successor only when the publisher named one, and never invents a recommendation.
  - 5. The notice links to what happens to pages using the theme (they keep working).
  - 6. Notices are never sent by email unless the user turned on theme notifications.
  - 7. A user who dismisses the notice is not shown it again for that theme.
- **Data:** notice state per user per theme.
- **API and events:** events `theme.deprecation.noticed`.
- **UI:** an inline notice row in the theme list and detail page.
- **Repo placement:** theme store, theme detail page.
- **Dependencies:** MKT-703.
- **Acceptance:**
  - [ ] Installers only, once.
  - [ ] 30 day window for publisher removals.
  - [ ] No invented recommendation.
  - [ ] No pop up.
- **Test plan:** handler (notice targeting), UI (dismiss and reload).
- **Sources:** our design.
- **Baseline:** `[x]` `communityItemSchema` covers community items; a notice model for themes does not exist.
- **Arabic and RTL:** Notice text is translated; the row mirrors.

### MKT-2001 What happens to pages when a theme is removed

- **Parent / sub-features:** child of MKT-2000, children MKT-2001.1 (behavior), MKT-2001.2 (fallback), MKT-2001.3 (choice)
- **What it does:** Pages using a removed theme keep rendering with it while it is installed, and the user is offered a switch rather than forced into one.
- **Rules and edge cases:**
  - 1. A removed theme keeps rendering for pages that already use it, for as long as the package is installed and verified.
  - 2. If the package is evicted from cache, the page falls back to neutral tokens with a visible note in edit mode only.
  - 3. The user is offered a switch to a chosen successor in one action, with a preview of three sample pages.
  - 4. Nothing is switched automatically, ever.
  - 5. A page whose owner is gone keeps its theme reference and renders as long as the theme resolves.
  - 6. The switch action is available from the theme list and from the page's theme row.
  - 7. Switching is undoable for 30 days per page (MKT-1503 rules apply).
- **Data:** none new.
- **API and events:** events `theme.switched`.
- **UI:** a switch action with a preview.
- **Repo placement:** theme store, page settings.
- **Dependencies:** MKT-2000, MKT-1500.
- **Acceptance:**
  - [ ] Removed theme keeps rendering.
  - [ ] Neutral fallback only when the package is gone.
  - [ ] Never automatic.
  - [ ] Undo window.
- **Test plan:** handler (render after removal, after cache eviction), UI (switch with preview).
- **Sources:** our design.
- **Baseline:** `[ ]` no behavior defined.
- **Arabic and RTL:** Notes are translated; the preview mirrors.

### MKT-2002 Guidance when a theme stops being maintained

- **Parent / sub-features:** child of MKT-2000, children MKT-2002.1 (staleness), MKT-2002.2 (guidance), MKT-2002.3 (no alarm)
- **What it does:** A theme that has not been updated for a long time is marked as unmaintained with plain guidance, without implying it is broken.
- **Rules and edge cases:**
  - 1. A theme with no update for 12 months and no publisher response to a report for 60 days is marked unmaintained.
  - 2. The mark is a label on the detail page and the theme list, with one line of guidance: it still works, updates are unlikely.
  - 3. It is removed if the publisher ships an update or answers the report.
  - 4. An unmaintained theme is not demoted in search beyond the normal recency signal (MKT-804).
  - 5. It is never hidden from browse.
  - 6. The publisher sees the same label on their own theme with a note on how to clear it.
  - 7. The label never appears on a theme that passes its checks and was updated recently, whatever its install count.
- **Data:** `unmaintained` computed flag.
- **API and events:** none.
- **UI:** a label with guidance text.
- **Repo placement:** theme detail page, theme list.
- **Dependencies:** MKT-2000, MKT-805.
- **Acceptance:**
  - [ ] 12 month and 60 day thresholds.
  - [ ] Cleared by an update or a response.
  - [ ] Not hidden or heavily demoted.
  - [ ] Publisher sees how to clear it.
- **Test plan:** unit (flag computation), UI (label states).
- **Sources:** our design.
- **Baseline:** `[ ]` no maintenance signal.
- **Arabic and RTL:** The label and guidance are translated.

### MKT-2003 Telling the difference between deprecated and removed

- **Parent / sub-features:** child of MKT-2000, children MKT-2003.1 (states), MKT-2003.2 (wording), MKT-2003.3 (consistency)
- **What it does:** The app uses three distinct states with distinct wording so a user can tell "still installable", "no longer installable" and "taken down" apart.
- **Rules and edge cases:**
  - 1. States: available, deprecated (installable, marked, with a reason), removed (not installable, installed copies work), taken down (moderation, with a category).
  - 2. Each state has one sentence of plain wording used everywhere the state appears.
  - 3. The wording never uses jargon like "sunset", "EOL" or "legacy" without explanation.
  - 4. Deprecated and removed are visually distinct labels, not two shades of the same badge.
  - 5. A taken down theme shows the moderation category and nothing about the reporter.
  - 6. The same wording strings are used in the theme list, detail page, install flow and notices, from one source.
  - 7. A test asserts that no state renders without its sentence.
- **Data:** state to sentence mapping.
- **API and events:** none.
- **UI:** three badge styles with sentences.
- **Repo placement:** theme list and detail components, strings file.
- **Dependencies:** MKT-2000, MKT-703.
- **Acceptance:**
  - [ ] Four states with sentences.
  - [ ] No unexplained jargon.
  - [ ] Visually distinct labels.
  - [ ] One strings source, asserted by a test.
- **Test plan:** UI (each state), unit (strings coverage test).
- **Sources:** our design.
- **Baseline:** `[ ]` no state wording.
- **Arabic and RTL:** Sentences are translated with the same plainness; badges mirror.

### MKT-2004 Migration guidance for a theme's users

- **Parent / sub-features:** child of MKT-2001, children MKT-2004.1 (guide), MKT-2004.2 (successor diff), MKT-2004.3 (limits)
- **What it does:** When a theme is replaced by a successor, the user can read a short guide describing what will look different, generated from the two themes' token diff.
- **Rules and edge cases:**
  - 1. The guide lists the token families that differ, in plain words (colors warmer, borders stronger, spacing unchanged).
  - 2. It is generated from the diff, not written by the publisher, so it cannot overstate similarity.
  - 3. It states which accessibility checks the successor passes, from its own disclosures (MKT-1300).
  - 4. It links to a preview of three sample pages in the successor.
  - 5. It never promises that pages will look the same.
  - 6. The guide is available only when the publisher named a successor.
  - 7. It is stored with the theme version so an old guide can be read later.
- **Data:** generated guide per successor pair.
- **API and events:** none.
- **UI:** a guide panel with the diff summary and a preview link.
- **Repo placement:** theme detail page.
- **Dependencies:** MKT-2001, MKT-1101.
- **Acceptance:**
  - [ ] Generated from the diff.
  - [ ] Successor checks stated.
  - [ ] No sameness promise.
  - [ ] Stored with the version.
- **Test plan:** unit (guide generation), UI (guide with preview).
- **Sources:** our design.
- **Baseline:** `[ ]` no migration guide.
- **Arabic and RTL:** The guide is translated; token names stay as identifiers.

### MKT-2005 Telling a publisher their theme is being removed

- **Parent / sub-features:** child of MKT-2000, children MKT-2005.1 (publisher notice), MKT-2005.2 (reason), MKT-2005.3 (appeal)
- **What it does:** A publisher gets a specific notice with the reason, the affected versions and what happens to installs, plus the appeal path where one exists.
- **Rules and edge cases:**
  - 1. The notice names the theme, the versions affected, the reason category and the date the change takes effect.
  - 2. It states plainly that installed copies keep working and no pages break.
  - 3. It states the appeal path and its deadline, or says plainly that a moderation takedown has no appeal.
  - 4. The notice is stored in the theme's history so it can be re-read.
  - 5. It never names the reporter.
  - 6. It is sent once per removal, not repeated, and appears in the publisher's own dashboard.
  - 7. A publisher can ask one question through the same thread and gets a reply from the maintainer.
- **Data:** publisher notice record.
- **API and events:** events `theme.removal.noticed`.
- **UI:** a notice in the publisher dashboard with a question action.
- **Repo placement:** theme metadata module, publisher dashboard.
- **Dependencies:** MKT-2000, MKT-1203.
- **Acceptance:**
  - [ ] Versions, reason, date stated.
  - [ ] Installs reassurance stated.
  - [ ] Appeal path or its absence stated.
  - [ ] Reporter never named.
- **Test plan:** handler (notice content), UI (dashboard notice).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher notice.
- **Arabic and RTL:** The notice is translated; the dashboard mirrors.

### MKT-2006 Measuring whether the notice worked

- **Parent / sub-features:** child of MKT-2000, children MKT-2006.1 (signal), MKT-2006.2 (aggregate), MKT-2006.3 (limits)
- **What it does:** The maintainer can see, in aggregate, how many users saw the notice and how many switched themes, to judge whether the communication was clear.
- **Rules and edge cases:**
  - 1. Counters: notices shown, notices dismissed, switches to the successor, switches to any other theme, and no action after 30 days.
  - 2. All counters are aggregates with the same minimum cell size rules as publisher reporting (MKT-802).
  - 3. No per user data is stored or shown, and no user is contacted based on the counters.
  - 4. The counters are for the maintainer only and never shown to publishers as a performance metric.
  - 5. They are computed from existing notice and switch records, not from a new tracker.
  - 6. A removal with fewer than 20 installs shows no counters at all.
  - 7. The counters are deleted with the notice records after 180 days.
- **Data:** aggregate counters per removal.
- **API and events:** none.
- **UI:** a small summary in the maintainer's moderation view.
- **Repo placement:** worker aggregation, moderation view.
- **Dependencies:** MKT-2005, MKT-802.
- **Acceptance:**
  - [ ] Five counters.
  - [ ] Minimum cell rules applied.
  - [ ] Never shown to publishers.
  - [ ] No per user data.
- **Test plan:** unit (masking), handler (counter computation).
- **Sources:** our design.
- **Baseline:** `[ ]` no measurement.
- **Arabic and RTL:** The summary is translated; numbers use locale digits.
