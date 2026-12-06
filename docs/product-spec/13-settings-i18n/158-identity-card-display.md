# 13.158 Identity card display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CNT-001, CNT-002, CNT-003, CNT-004, CNT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CNT block: how the learner's identity card (display name, avatar, pronouns field, status line) renders across surfaces and what the learner controls. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CNT-001 Display name model

- **Parent / sub-features:** Parent surface: Settings -> Account -> Identity card.
- **What it does:** the learner's display name is a single field used everywhere; per-workspace display names override it within that workspace only.
- **Rules and edge cases:**
  1. The global name edits in one place; the surface lists where it renders (workspaces, shares, exports the learner initiates).
  2. Per-workspace names edit on the workspace's settings row and state their scope.
  3. Names render as authored, any language and script; no transliteration is applied, stated.
  4. Name changes propagate on next render; historical records (authorship rows) keep the name at the time, documented.
  5. Empty names fall back to a locale-appropriate placeholder (Learner, or its Arabic equivalent), documented.
- **Data:** Name rows per scope.
- **API and events:** Account routes; workspace routes.
- **UI:** Name editor.
- **Repo placement:** Settings -> Account -> Identity card; Settings -> Workspaces.
- **Dependencies:** CNT-002, WSP-001.
- **Acceptance:**
  - [ ] Scope rendering (UI test).
  - [ ] Historical immutability (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic names render natively; placeholder localizes.

### CNT-002 Avatar choices

- **Parent / sub-features:** Parent surface: Settings -> Account -> Identity card.
- **What it does:** the avatar is an image upload, an initials monogram, or none; the choice states where the avatar appears.
- **Rules and edge cases:**
  1. The surface lists render locations (workspace member lists, shares, comments) with per-location visibility toggles.
  2. Monogram initials derive from the display name with correct behavior for Arabic names (first letter of the first word, documented).
  3. Uploads validate type and size with plain messages; no face cropping automation runs, stated.
  4. Removing the avatar reverts to monogram or none per choice.
  5. The avatar never renders to anonymous audiences (public links show no identity, stated).
- **Data:** Avatar rows; visibility toggles.
- **API and events:** Account routes; media handling per media.ts.
- **UI:** Avatar editor.
- **Repo placement:** Settings -> Account -> Identity card.
- **Dependencies:** CNT-001, MED-002.
- **Acceptance:**
  - [ ] Per-location toggles (unit test).
  - [ ] Anonymous-audience exclusion (code review check).
- **Test plan:** Unit; code review.
- **Sources:** media.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic monogram rule documented and tested.

### CNT-003 Status line

- **Parent / sub-features:** Parent surface: Settings -> Account -> Identity card.
- **What it does:** an optional status line (short free text) renders on the identity card in workspaces; the learner controls its visibility per workspace.
- **Rules and edge cases:**
  1. The status is plain text, length-capped (documented, 120 characters), learner-authored.
  2. Visibility toggles per workspace; the default hides the status everywhere.
  3. The status never renders on public links or exports, stated.
  4. The status carries no presence semantics (it is not an online indicator); the docs say so.
  5. Clearing the status is one action.
- **Data:** Status row; visibility flags.
- **API and events:** Account routes; workspace routes.
- **UI:** Status editor.
- **Repo placement:** Settings -> Account -> Identity card; Settings -> Workspaces.
- **Dependencies:** CNT-001, WSP-001.
- **Acceptance:**
  - [ ] Default hidden (unit test).
  - [ ] No presence semantics (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Status accepts Arabic; direction auto-detects.

### CNT-004 Pronouns field

- **Parent / sub-features:** Parent surface: Settings -> Account -> Identity card.
- **What it does:** an optional pronouns free-text field renders on the identity card where the learner enables it; it is plain free text with no validation list.
- **Rules and edge cases:**
  1. The field is off by default; enabling renders it in workspaces only, never on public surfaces, stated.
  2. Free text accepts any language and formulation; there is no preset list to maintain, documented.
  3. The field is length-capped (documented, 40 characters).
  4. Removal is one action and clears the stored value.
  5. The field never feeds analytics or per-user reporting (ARE-585 pattern).
- **Data:** Pronouns row; visibility flag.
- **API and events:** Account routes.
- **UI:** Pronouns editor.
- **Repo placement:** Settings -> Account -> Identity card.
- **Dependencies:** CNT-001, CNT-003.
- **Acceptance:**
  - [ ] Off by default (unit test).
  - [ ] Workspace-only rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Field accepts Arabic text.

### CNT-005 Identity card in shared surfaces

- **Parent / sub-features:** Parent surface: Settings -> Account -> Identity card.
- **What it does:** on shared content (shared decks, group resources) the identity card renders a minimal form: display name and avatar per the visibility toggles.
- **Rules and edge cases:**
  1. The minimal form never includes status, pronouns or account identifiers, stated.
  2. Revoking a share stops future identity rendering on that surface immediately.
  3. Cached external views (a recipient's opened copy) are outside the app's control; the docs say so plainly.
  4. The learner previews their minimal card from settings.
  5. The rules hold for workspace and group surfaces equally.
- **Data:** None beyond identity rows.
- **API and events:** Share routes.
- **UI:** Minimal card preview.
- **Repo placement:** Settings -> Account -> Identity card; share surfaces.
- **Dependencies:** CNT-002, CNT-003, SHS-002.
- **Acceptance:**
  - [ ] Minimal-form scoping (UI test).
  - [ ] Revocation effect (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
