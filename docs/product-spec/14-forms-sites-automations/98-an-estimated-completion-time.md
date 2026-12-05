# 14.98 An estimated completion time

Header: repo read at branch head `9279bc82` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the "about five minutes" figure a form can show a respondent before they start: how it is set, where it appears and when it must not appear. The welcome screen that shows it is `93-a-welcome-screen-before-the-first-question.md` (WSC-001); the duration question type is `79-a-duration-field.md` (DUR-001), an unrelated field.

Read in the tree before writing:

- `apps/forms-renderer/` for the surfaces that show it

### FTE-001 The estimate is a short owner-set range, shown on the welcome screen and the shared link, never a live guess

- **Parent / sub-features:** FRS-004. Children FTE-001.1 (setting), FTE-001.2 (display).
- **What it does:** An owner can state that a form takes about N minutes; the figure appears where a respondent decides whether to start, and stays exactly what the owner wrote.
- **Rules and edge cases:**
  - 1. The estimate is one of a few stated buckets (a couple of minutes, about 5, about 10, over 15), not a free number, because precision here is a promise the form cannot keep.
  - 2. No automatic estimate from question count or past response times: a computed figure looks authoritative and is wrong often enough to burn the trust it was meant to build. The owner may look at the median response duration in analytics (09's family) and set the bucket accordingly.
  - 3. The figure shows on the welcome screen (WSC-001 rule 3) and in the link preview text when the owner includes it; it never appears mid-form, where it would only pressure the respondent.
  - 4. A form with a closing date shows the date, not the estimate, when space forces a choice, because the deadline changes behavior and the estimate only informs it.
  - 5. The estimate is per-language text: the owner writes it once per translation (23's family), and an untranslated language shows no estimate rather than a machine guess.
  - 6. The estimate is not validated against reality and says "about" wherever it renders; the owner's analytics median is shown next to the setting so the owner can keep themselves honest.
  - 7. Removing the estimate removes it everywhere at once; there are no stale copies in cached link previews beyond the preview cache's normal lifetime (OGP-001's family).
- **Data:** `forms.settings jsonb` gains `time_estimate` (`new` key): bucket id and per-language label; no migration.
- **API and events:** none new; the settings ride the form payload.
- **UI:** a choice in the form's share settings; the rendered figure on the welcome screen.
- **Repo placement:** the setting in the share settings screen; the render in `apps/forms-renderer/`.
- **Dependencies:** WSC-001; the translation rules of 23; OGP-001 for preview caching; FBR-001 for styling.
- **Acceptance:**
  - [ ] The estimate is an owner-set bucket with per-language labels, never computed live.
  - [ ] It appears on the welcome screen and optional preview text only.
  - [ ] Removal clears it everywhere within the preview cache's lifetime.
- **Test plan:** a bucket-render test; a per-language fallback test; a removal test.
- **Sources:** our design; the median response duration comes from the analytics surface of 09.
- **Baseline:** [ ] verify the analytics surface already exposes a median response duration before pointing owners at it.
- **Arabic and RTL:** the bucket labels are full Arabic phrases ("حوالي خمس دقائق"), with Arabic-Indic digits per locale.

### FTE-002 The estimate never gates anything

- **Parent / sub-features:** FTE-001.
- **What it does:** The estimate is informational only: no logic, no timer, no expiry derives from it.
- **Rules and edge cases:**
  - 1. A response that takes longer than the estimate is valid and unmarked, because the estimate is the owner's word, not a contract.
  - 2. The estimate cannot start, stop or extend a session, and the renderer keeps no countdown from it; a real session timer was refused by the session lane and this file does not smuggle one back.
  - 3. The figure is excluded from the spam and bot signals (SPM-001's family); how long a response took is measured separately from what the owner estimated.
- **Data:** none new.
- **API and events:** none.
- **UI:** none beyond FTE-001.
- **Repo placement:** none beyond FTE-001.
- **Dependencies:** FTE-001; SPM-001.
- **Acceptance:**
  - [ ] Nothing in the product reads the estimate except the renderers named in FTE-001.
- **Test plan:** a grep-level test asserting no consumer outside the render list.
- **Sources:** our design.
- **Baseline:** [ ] confirm no existing code path reads `time_estimate` once added, as the acceptance test states.
- **Arabic and RTL:** no additional surface.
