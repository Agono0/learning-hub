# 14.89 A form's own branding

**Status:** reachable - `packages/core/src/forms/publish.ts` exists and the import graph reaches it; `packages/core/tests/forms-publish.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the owner's logo and accent color on a published form, and the platform's own mark. Publishing is FRS-004's family; the confirmation page is 26's family; the platform-branding rule is SIT-004's.

Read in the tree before writing:

- 26 states that branding follows SIT-004's rule; nothing owns the owner's own branding controls on a form. This file owns the controls, their limits and their rendering discipline.

### FBR-001 The owner can set a logo and one accent color per form or per workspace, with the form winning

- **Parent / sub-features:** root of 14.89, beside FRS-004. Children FBR-002 (rendering discipline), FBR-003 (the platform mark).
- **What it does:** Branding settings live per workspace with a per-form override: one logo image and one accent color, applied to the form's header, buttons and focus rings.
- **Rules and edge cases:**
  - 1. Per-workspace defaults with a per-form override that wins whole (not per-property merging), because merged branding (workspace logo, form color, half-remembered) is how forms end up in a livery nobody chose.
  - 2. One accent color, entered as a hex value with a contrast-checked preview, because a color picker with no contrast guard is an accessibility violation generator aimed at the owner's own respondents.
  - 3. The logo is one image with a stated format and size cap, stored on the form's own assets, because branding that hotlinks a marketing site is a form whose header 404s the day marketing reorganizes.
  - 4. No custom CSS, stated plainly, because arbitrary CSS on hosted forms is a phishing surface and a maintenance debt in one feature.
  - 5. A test sets workspace branding, overrides one property-set on a form, and asserts the form's override wins whole.
- **Data:** branding columns on workspace and form rows (`new`, migration placeholder 072); the logo file rides the form's asset storage.
- **API and events:** the settings write paths. Event `form.branding_changed`.
- **UI:** the branding settings with the contrast-checked preview.
- **Repo placement:** core `packages/core/src/forms/publish.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-004.
- **Acceptance:**
  - [ ] Workspace default, form override wins whole.
  - [ ] Contrast-checked accent.
  - [ ] No custom CSS, stated.
- **Test plan:** an override test; a contrast test.
- **Sources:** our design.
- **Baseline:** `[ ]` no owner branding controls exist; SIT-004 covers the platform mark only.
- **Arabic and RTL:** Branding mirrors with the page; the logo placement flips.

### FBR-002 Branding never fights readability: the accent degrades to a safe fallback, and the logo never blocks the form

- **Parent / sub-features:** FBR-001. Children FBR-002.1 (the contrast rule), FBR-002.2 (the rendering limits).
- **What it does:** If the chosen accent fails contrast on the page's background, the form renders a stated safe fallback for interactive elements; the logo renders at a fixed modest size, never full-bleed.
- **Rules and edge cases:**
  - 1. Interactive elements (buttons, focus rings, required marks) must meet the stated contrast ratio; a failing accent is swapped for the fallback on those elements only, with the fact shown in the settings preview, because the owner's color on decorative elements is theirs, and on a submit button it is everyone's problem.
  - 2. The logo renders at a stated maximum height, centered or leading per the direction, because a logo that pushes the first question below the fold is advertising in the respondent's way.
  - 3. Branding assets load lazily and never block the first question rendering, because a form that waits on a logo is a form that loses respondents to a marketing asset.
  - 4. If the logo fails to load, the form renders without it, no broken-image glyph, per the quiet-degradation rule, because a broken-image icon on a public form is the owner's embarrassment, not the respondent's information.
  - 5. A test renders with a failing-contrast accent and a dead logo URL and asserts the fallback and the quiet omission.
- **Data:** no new storage.
- **API and events:** the public render path.
- **UI:** the preview warnings and the rendered states.
- **Repo placement:** the form renderer, tests (`new`).
- **Dependencies:** FBR-001, FRS-004.
- **Acceptance:**
  - [ ] Contrast fallback on interactive elements.
  - [ ] Modest fixed logo size.
  - [ ] Non-blocking, quiet on failure.
- **Test plan:** a fallback test.
- **Sources:** our design.
- **Baseline:** `[ ]` no branding rendering rules exist.
- **Arabic and RTL:** Placement flips; the rules are direction-independent.

### FBR-003 The platform mark follows SIT-004's rule exactly: present on the free plan, absent on paid, and never negotiable per form

- **Parent / sub-features:** FBR-001. Children FBR-003.1 (the rule), FBR-003.2 (the boundary).
- **What it does:** The platform's small footer mark follows the plan rule (SIT-004): free forms carry it, paid forms do not; there is no per-form toggle.
- **Rules and edge cases:**
  - 1. The mark's presence derives from the plan at render time, per the plan family's rules, because a cached branding flag that survives a plan change is either an ad on a paid form or a gift on a free one.
  - 2. The mark is one small line in the footer, identical on every free form, because a platform mark that varies by form is a negotiation surface, and the rule is no negotiation.
  - 3. Removing the mark by any means other than the plan (hiding via embed tricks) is stated as a terms matter in the embed family's rules, not a technical arms race we promise to win.
  - 4. The mark never appears on the confirmation page of a paid form (26's rule 5), and a test guards the pairing.
  - 5. A test renders the form on both plan states and asserts the mark's presence and absence.
- **Data:** no new storage.
- **API and events:** the public render path.
- **UI:** the footer mark.
- **Repo placement:** the form renderer, tests (`new`).
- **Dependencies:** FBR-001, SIT-004, PLN-001.
- **Acceptance:**
  - [ ] Plan-derived at render time.
  - [ ] One small line, no toggle.
  - [ ] Paid confirmation stays clean.
- **Test plan:** a plan-states test.
- **Sources:** our design.
- **Baseline:** `[ ]` the platform mark's form behavior is stated only via SIT-004 references.
- **Arabic and RTL:** The mark is translated text, mirrored with the footer.
