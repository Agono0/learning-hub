# 24.102 Exam result certificate design depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-720+). Anchors: certificates ARE-63-file, bands ARE-624, verification surfaces (lane 13 VRF block), exports ARE-476.

### ARE-720 Certificate template model

- **Parent / sub-features:** ARE-624.
- **What it does:** workspaces design result certificates from documented blocks: title, learner name, exam, score or band, date, workspace mark, signature line.
- **Rules and edge cases:**
  1. Blocks are fixed types with per-block toggles; custom free-form layout is out of scope, stated.
  2. Templates version; issued certificates record the template version (ARE-621 snapshot rules).
  3. The learner name renders per the workspace-scoped display name (CNT-001).
  4. Templates render a live preview with sample data, never real learner data.
  5. Templates are workspace content; they export with exam packages as copies (ARE-629 pattern).
- **Data:** Template rows per workspace.
- **API and events:** Workspace routes; exam routes.
- **UI:** Template editor with preview.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-621, ARE-624, CNT-001.
- **Acceptance:**
  - [ ] Sample-data preview (UI test).
  - [ ] Version recording (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Templates support full RTL layout per ARE-037.

### ARE-721 Certificate issuance rules

- **Parent / sub-features:** ARE-720.
- **What it does:** certificates issue per exam policy: on passing a band, on completion, or manually by the teacher; issuance logs per learner.
- **Rules and edge cases:**
  1. The issuance rule states on the exam before learners start.
  2. Automatic issuance triggers on grade publication (ARE-174), logged with the trigger.
  3. Manual issuance lists eligible learners with their qualifying state.
  4. Reissued certificates (after regrade, ARE-618) mark as reissued with the original date kept.
  5. The learner sees issued certificates in their results with download and share actions.
- **Data:** Issuance rows.
- **API and events:** Exam routes.
- **UI:** Issuance surfaces.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-174, ARE-618, ARE-720.
- **Acceptance:**
  - [ ] Trigger logging (handler test).
  - [ ] Reissue marking (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-722 Certificate verification codes

- **Parent / sub-features:** ARE-720.
- **What it does:** issued certificates carry a verification code; a public verification view confirms code, exam title and issue date, nothing more.
- **Rules and edge cases:**
  1. The code is an opaque token generated at issuance; it encodes no personal data, stated.
  2. The verification view renders minimal facts (exam title, issue date, valid or revoked), never scores or names without the learner's sharing choice, documented.
  3. Revocation (workspace action, logged) marks the code invalid with a neutral reason category.
  4. The view is rate-limited per platform rules; no enumeration of codes, stated.
  5. The verification view renders in both locales.
- **Data:** Code rows with state.
- **API and events:** Exam routes.
- **UI:** Verification view.
- **Repo placement:** Public surfaces; results.
- **Dependencies:** ARE-720, ARE-721, VRF-001.
- **Acceptance:**
  - [ ] Minimal disclosure (handler test).
  - [ ] Revocation behavior (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-723 Certificate print and export quality

- **Parent / sub-features:** ARE-720.
- **What it does:** certificates export as print-ready documents with embedded fonts for Arabic text and verified layout in both directions.
- **Rules and edge cases:**
  1. The export embeds the fonts needed for the certificate's languages, documented.
  2. Layout validates visually per direction (LTR and RTL fixtures) before release, a documented manual check.
  3. The document carries the template version and issue date in metadata.
  4. Print sizing follows the workspace's chosen page size with safe margins, documented.
  5. The export action states the document is a representation; verification runs through the code (ARE-722).
- **Data:** Export documents.
- **API and events:** Export paths.
- **UI:** Export action; preview.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-476, ARE-720, ARE-722.
- **Acceptance:**
  - [ ] Font embedding (file inspection).
  - [ ] RTL layout (visual check).
- **Test plan:** File inspection; visual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic certificates render with correct shaping and embedded Arabic font.

### ARE-724 Certificate honesty requirements

- **Parent / sub-features:** ARE-720.
- **What it does:** certificate text must not claim accreditation; the editor states the rule and flags accreditation-sounding phrases as authoring guidance.
- **Rules and edge cases:**
  1. The guidance lists example phrases to avoid (accredited, official, certified-by) as a lint-style hint, never a block.
  2. The template's fixed footer carries a plain description of what the certificate is (a workspace-issued record), localized.
  3. The docs state the app makes no claim about external recognition.
  4. Workspace-authored text is workspace responsibility (LGL note), stated in the editor.
  5. The honesty copy exists in both locales with identical meaning.
- **Data:** None beyond template rows.
- **API and events:** Workspace routes.
- **UI:** Editor guidance.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-720, LGL-002.
- **Acceptance:**
  - [ ] Footer presence (UI test).
  - [ ] Guidance not block (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic footer and guidance are native copy.

### ARE-725 Learner certificate wallet

- **Parent / sub-features:** ARE-720.
- **What it does:** learners keep their certificates in a wallet surface: list, download, share link per certificate, with revocation state visible.
- **Rules and edge cases:**
  1. The wallet lists certificates with exam, date and state (valid, reissued, revoked).
  2. Share links render the verification view (ARE-722) with the learner's chosen display name.
  3. Revoked certificates show the neutral state and stay listed for the learner's records, documented.
  4. The wallet exports with the learner's own export (ARE-476).
  5. The wallet never shows other learners' certificates, obviously, tested.
- **Data:** Certificate rows per learner.
- **API and events:** Exam routes; share routes.
- **UI:** Wallet surface.
- **Repo placement:** Results.
- **Dependencies:** ARE-476, ARE-720, ARE-722.
- **Acceptance:**
  - [ ] Per-learner scoping (handler test).
  - [ ] Revoked display (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
