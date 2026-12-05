# 14.91 The form's link preview

**Status:** reachable - `packages/core/src/forms/publish.ts` exists and the import graph reaches it; `packages/core/tests/forms-publish.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `54342bd4` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what a chat app or social site shows when someone pastes the form's link: the title, the description, the image. The public link is FRS-004's family; the slug is FSL-001's family; sites' previews are 04's family.

Read in the tree before writing:

- The form's public page serves respondents; pasted into a chat it also serves as its own invitation. The preview's rules are about honesty (it says what the form is) and restraint (it leaks nothing).

### OGP-001 A form's link renders a preview with the form's title, a stated description and the owner's branding, never response data

- **Parent / sub-features:** root of 14.91, beside FRS-004. Children OGP-002 (the owner's controls), OGP-003 (the closed and private cases).
- **What it does:** The public page carries preview metadata: the form's title, a description (the form's own intro text, truncated at a stated length), and the form's logo where branding sets one (FBR-001's family).
- **Rules and edge cases:**
  - 1. The preview shows the form's public facts only: title, intro, logo, never a question list, never counts, never respondent data, because a preview that leaks the form's contents to a chat's link-expander is a disclosure to a third party the respondent never met.
  - 2. The description truncates at a stated length with an ellipsis, because a preview carrying the form's whole intro essay is a wall of text in someone's chat.
  - 3. The preview metadata renders server-side in the page's head, because link expanders do not run the app, and a preview that needs a script is a preview that never happens.
  - 4. The title is the form's public title as rendered, in its language, per the form's language rules (23's family), because the preview is the form's first impression and it must match the page behind it.
  - 5. A test fetches the page and asserts the head metadata with the truncation and no question content.
- **Data:** no new storage; the metadata derives from the form row.
- **API and events:** the public page render path.
- **UI:** the preview as seen by link expanders; the form's intro setting states it feeds the preview.
- **Repo placement:** the public form renderer (`new`), tests (`new`).
- **Dependencies:** FRS-004, FBR-001.
- **Acceptance:**
  - [ ] Public facts only.
  - [ ] Truncated description.
  - [ ] Server-rendered head.
- **Test plan:** a head-content test.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview metadata exists on form pages.
- **Arabic and RTL:** The preview text renders in the form's language; direction metadata follows the page.

### OGP-002 The owner can replace the preview text and image, and the replacement is stated as public text

- **Parent / sub-features:** OGP-001. Children OGP-002.1 (the override), OGP-002.2 (the plainness rule).
- **What it does:** The publish settings carry an optional preview title, description and image override; the editor states that this text is public to anyone holding the link.
- **Rules and edge cases:**
  - 1. The override replaces whole fields, not merges: a set preview title replaces the form title in the preview only, never on the form, because the preview is an invitation and the form is the room, and renaming the room from the invitation is a surprise.
  - 2. The editor marks the fields as public, per the honest-surface discipline, because owners write internal shorthand in places they think are private, and a link preview is not one of them.
  - 3. The override image follows the logo's format and size rules (FBR-001's family), because a second image pipeline is a second place for things to break.
  - 4. Clearing the override returns the preview to the derived defaults immediately, per the derive-never-store discipline.
  - 5. A test sets and clears overrides and asserts the preview content each time.
- **Data:** `forms.preview_override` (`new` column, JSON; migration placeholder 077).
- **API and events:** the publish settings write path. Event `form.preview_changed`.
- **UI:** the override fields with the public marking.
- **Repo placement:** core `packages/core/src/forms/publish.ts` (`new`), tests (`new`).
- **Dependencies:** OGP-001, FBR-001.
- **Acceptance:**
  - [ ] Whole-field override, preview only.
  - [ ] Marked as public.
  - [ ] Clearing restores derived.
- **Test plan:** an override test.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview override exists.
- **Arabic and RTL:** The public marking is translated.

### OGP-003 A closed, scheduled or password form's preview says the state plainly, and a private form's link previews nothing at all

- **Parent / sub-features:** OGP-001. Children OGP-003.1 (the state previews), OGP-003.2 (the private case).
- **What it does:** The preview reflects the form's public state: a closed form previews as closed, a scheduled one with its opening date; a form behind a code or login previews the platform's plain page, never the form's content.
- **Rules and edge cases:**
  - 1. The state in the preview matches the page behind it, per the honest-surface discipline, because a cheerful preview over a closed form is a bait the owner did not mean to set.
  - 2. A code- or login-protected form (the access family's rules) serves the plain platform preview with no title, because the title itself can be the secret ("ACME layoffs survey" pasted into the wrong chat).
  - 3. State changes update the preview on the next fetch, with no caching promises made to expanders beyond the page's stated cache rules, because platforms cache previews and we state, not control, that.
  - 4. A test fetches previews for closed, scheduled and protected forms and asserts each state's rendering.
- **Data:** no new storage.
- **API and events:** the public render path.
- **UI:** the state previews.
- **Repo placement:** the public form renderer (`new`), tests (`new`).
- **Dependencies:** OGP-001, FRS-004, FFM-009.
- **Acceptance:**
  - [ ] Preview matches the page's state.
  - [ ] Protected forms preview nothing.
  - [ ] No cache promises.
- **Test plan:** a states test.
- **Sources:** our design.
- **Baseline:** `[ ]` no state-aware preview exists.
- **Arabic and RTL:** The state text is translated.
