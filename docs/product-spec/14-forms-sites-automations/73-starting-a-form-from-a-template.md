# 14.73 Starting a form from a template

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the template gallery: a stated set of whole forms a workspace can install and edit. The shared question library is `29-a-shared-question-library.md` (QLB-001's family); copying a form is FFM-008.

Read in the tree before writing:

- QLB-001 keeps single fields shared across a workspace's forms; a template is the opposite unit: a whole form, copied in once, then fully independent.
- No network and no paid services: templates ship with the app like the learning lane's starter decks (DKC-008's discipline), defined in the repo.

### FTG-001 The gallery ships a small stated set of whole-form templates, installed as ordinary editable forms

- **Parent / sub-features:** root of 14.73. Children FTG-002 (what install copies and never copies), FTG-003 (template updates after install).
- **What it does:** The new-form screen offers a blank start and the template gallery; installing a template creates a normal draft form the owner edits like any other.
- **Rules and edge cases:**
  - 1. Each template declares its name, its purpose in one line, its field count and its language, shown before install, per DKC-008's picker discipline, because "Contact us" and "Job application" must be tellable apart before they land.
  - 2. Templates ship as definitions in the repo, installed locally with no network call, because a gallery that phones home is a telemetry channel wearing a gift.
  - 3. Install creates an independent draft: later template updates never touch an installed form, per DKC-008 rule 2, because a form that changes under the owner is not theirs.
  - 4. A template declares which field types it uses, and install refuses with a stated reason if the workspace's plan lacks one, per ENT-003's refusal discipline, because a half-installed template is a broken form with a friendly name.
  - 5. Every template passes the same field and content validation a hand-built form passes, at build time, because a broken template must fail CI, not a user's first impression.
  - 6. A test installs each shipped template and asserts a valid, editable draft.
  - 7. A test asserts no network call at install.
- **Data:** definitions in the repo; installed forms are ordinary form rows.
- **API and events:** `GET /api/forms/templates` (reads bundled definitions), `POST /api/forms/templates/:id/install` (`new`). Event `form.template_installed`.
- **UI:** the gallery on the new-form screen with the declared facts per template.
- **Repo placement:** core `packages/core/src/form-templates/` (`new`) with definitions, tests (`new`).
- **Dependencies:** FFM-001, FFM-008, ENT-003.
- **Acceptance:**
  - [ ] Declared facts before install.
  - [ ] Repo-shipped, offline install.
  - [ ] Independent after install.
  - [ ] Build-time validation.
- **Test plan:** an install test; an offline test.
- **Sources:** our design.
- **Baseline:** `[ ]` no template gallery exists.
- **Arabic and RTL:** An Arabic template is authored in Arabic, never a runtime translation, per DKC-008 rule 7's discipline, and the gallery mirrors.

### FTG-002 Install copies the form's definition only: no responses, no published links, no automations, no shared-library bindings

- **Parent / sub-features:** FTG-001. Children FTG-002.1 (the exclusions), FTG-002.2 (the statement).
- **What it does:** The installed draft carries fields, sections, conditions and settings; it carries nothing that connects it to the template or to anything published.
- **Rules and edge cases:**
  - 1. No published state comes along: the installed form is a draft with no link, per FFM-008's no-stale-links rule, because a template that installs already-live is publishing by ambush.
  - 2. No automations come along: template-defined automation placeholders, if any, install as disabled drafts the owner must enable, per the automation engine's activation discipline (INT-001's family), because a template that starts sending mail on install is a spam kit.
  - 3. No question-library bindings are created: template fields are plain local fields, per QLB-001's one-item-kept-once rule, because a silent binding to a library the owner cannot see is an invisible dependency.
  - 4. The installed form records which template and version it came from, shown in its settings, because "where did this form come from" is the support question with the cheapest possible answer.
  - 5. A test installs and asserts draft state, no link, no active automations and the recorded origin.
  - 6. A test asserts the fields are local and unbound.
- **Data:** the form row's origin note (template id and version).
- **API and events:** covered by FTG-001's install.
- **UI:** the origin line in the form's settings.
- **Repo placement:** core `packages/core/src/form-templates/` (`new`), tests (`new`).
- **Dependencies:** FTG-001, FFM-008, QLB-001, INT-001.
- **Acceptance:**
  - [ ] Draft only, no link.
  - [ ] Automations install disabled or absent.
  - [ ] No library bindings.
  - [ ] Origin recorded and shown.
- **Test plan:** an exclusions test; an origin test.
- **Sources:** our design.
- **Baseline:** `[ ]` no install rules exist.
- **Arabic and RTL:** The origin line is translated.

### FTG-003 A newer template version never reaches installed forms; the gallery just says what version it ships

- **Parent / sub-features:** FTG-001. Children FTG-003.1 (the version line), FTG-003.2 (no update path).
- **What it does:** Templates carry a version shown in the gallery; installed forms keep their installed copy, and there is no update mechanism, stated plainly.
- **Rules and edge cases:**
  - 1. The gallery shows the template's version and the form's settings show the installed version, because the pair answers "am I on the old one" without any machinery.
  - 2. There is no update or merge path, stated on the settings line, per DKC-008's independence rule, because merging template changes into an edited form is a conflict generator that helps no one.
  - 3. The owner who wants the new version installs it fresh and moves over by hand, with both forms side by side, because a conscious copy beats a clever merge.
  - 4. A retired template stays installable for a stated grace period with a retired mark, then leaves the gallery, because a template vanishing between someone's planning and their click is a broken promise (`proposal`).
  - 5. A test asserts installed forms are untouched by a template version bump.
  - 6. A test asserts the retired mark and the grace behavior.
- **Data:** the version strings in definitions and origin notes.
- **API and events:** the gallery read path.
- **UI:** the version lines and the retired mark.
- **Repo placement:** core `packages/core/src/form-templates/` (`new`), tests (`new`).
- **Dependencies:** FTG-001, FTG-002, DKC-008.
- **Acceptance:**
  - [ ] Versions visible on both sides.
  - [ ] No update path, stated.
  - [ ] Retirement with a stated grace.
- **Test plan:** an independence test; a retirement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no version rules exist.
- **Arabic and RTL:** The version and retirement lines are translated.
