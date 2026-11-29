# 24.95 Exam question media handling depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-678+). Anchors: media.ts, exam editor ARE-419, accessibility ARE-242, offline ARE-141.

### ARE-678 Media types in exam questions

- **Parent / sub-features:** ARE-419.
- **What it does:** exam questions support documented media types (images, audio, diagrams); each type lists its constraints and accessibility requirements.
- **Rules and edge cases:**
  1. Allowed types and size limits state in the editor; the media pipeline is media.ts.
  2. Every image and diagram requires alt text at authoring; the editor blocks publish without it.
  3. Audio questions require a transcript at authoring, same enforcement.
  4. Media stores with the exam version (ARE-378); edits create new versions.
  5. The docs state media is author-provided content; licensing is the author's responsibility (LGL note).
- **Data:** Media refs per question version.
- **API and events:** Exam routes; media handling.
- **UI:** Editor media controls.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-242, ARE-378, ARE-419, MED-001.
- **Acceptance:**
  - [ ] Alt-text enforcement (handler test).
  - [ ] Transcript enforcement (handler test).
- **Test plan:** Handler.
- **Sources:** media.ts anchor; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alt text and transcripts author in the question's language (ARE-480).

### ARE-679 Media delivery and offline caching

- **Parent / sub-features:** ARE-678.
- **What it does:** exam media downloads with the exam package for offline attempts (ARE-141); the player states download state before start.
- **Rules and edge cases:**
  1. The pre-start screen shows media download state; incomplete downloads block offline start with a plain message.
  2. Media caches per device with the exam package; cache clears per the app's storage rules (OFF block).
  3. Streaming fallback for large audio states its data use before playing, where the learner is online.
  4. The player never buffers mid-question in a way that consumes attempt time unfairly; timing rules state media loading is excluded where detectable, documented.
  5. Cache integrity validates at exam open; corrupt media re-downloads with a notice.
- **Data:** Cached media per exam package.
- **API and events:** Exam routes; media handling.
- **UI:** Pre-start download state.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-141, ARE-678, OFF-001.
- **Acceptance:**
  - [ ] Offline gating (handler test).
  - [ ] Integrity validation (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-680 Audio playback controls in exams

- **Parent / sub-features:** ARE-678.
- **What it does:** audio questions offer playback controls per exam policy (replay limits or unlimited); the policy states on the question.
- **Rules and edge cases:**
  1. Replay limits are per exam, set at authoring; remaining plays show on the control.
  2. Playback position never affects timers beyond the exam's stated policy.
  3. Controls are keyboard and screen-reader operable (ACC rules).
  4. Playback speed controls exist where the exam allows, marked.
  5. The policy records with the attempt for review (ARE-468).
- **Data:** Playback counters per attempt.
- **API and events:** Exam routes.
- **UI:** Audio controls.
- **Repo placement:** Exam player.
- **Dependencies:** ACC-002, ARE-468, ARE-679.
- **Acceptance:**
  - [ ] Replay-limit enforcement (unit test).
  - [ ] Accessible controls (manual scripted pass).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Control labels localize.

### ARE-681 Image zoom and inspection

- **Parent / sub-features:** ARE-678.
- **What it does:** image and diagram questions support zoom and pan within the player; zoom state is per question and resets on navigation unless the exam allows persistence.
- **Rules and edge cases:**
  1. Zoom controls meet touch and keyboard rules (ACC, KBD blocks).
  2. The player renders images at their authored resolution; upscaling marks visually (a quality note) to avoid pretending detail exists.
  3. Zoom never crops required context; a fit-view action is one tap, documented.
  4. The zoom preference per exam (persist or reset) is an authoring choice, stated on the exam.
  5. Screen-reader users get the alt text plus a described-data fallback where the author provided one (long description field).
- **Data:** Per-question zoom state.
- **API and events:** Exam routes.
- **UI:** Image viewer.
- **Repo placement:** Exam player.
- **Dependencies:** ACC-002, ARE-678, KBD-004.
- **Acceptance:**
  - [ ] Fit-view action (UI test).
  - [ ] Long-description exposure (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** Our design; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-682 Media in printed exam packages

- **Parent / sub-features:** ARE-678.
- **What it does:** print packages (69-file) render question media in grayscale-safe form; the print preview flags media that loses meaning in print.
- **Rules and edge cases:**
  1. The flag list renders per question with the reason (color-dependent, animation, audio).
  2. Audio questions print their transcript where the exam policy allows; otherwise they print an instruction placeholder, documented.
  3. The teacher confirms the print package with the flag list acknowledged (DLG pattern).
  4. Grayscale conversion validates contrast per design-tokens rules.
  5. The print package states its media substitutions on its cover notes.
- **Data:** Print rendering flags.
- **API and events:** Exam routes.
- **UI:** Print preview.
- **Repo placement:** Exam management; print surfaces.
- **Dependencies:** ARE-678, DLG-002, PLT-002.
- **Acceptance:**
  - [ ] Flag accuracy (unit test).
  - [ ] Acknowledgment step (UI test).
- **Test plan:** Unit; UI.
- **Sources:** design-tokens.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic print layout follows ARE-037.

### ARE-683 Media provenance and takedown

- **Parent / sub-features:** ARE-678.
- **What it does:** workspace admins can flag media for takedown (rights concerns); flagged media is replaced with a placeholder across future sessions, historical attempts keep their records.
- **Rules and edge cases:**
  1. The flag records with reason category and actor (ARE-170).
  2. Future sessions render the placeholder with a neutral note; grading keys tied to the media flag for teacher review.
  3. Historical attempt bundles keep references to the original media state, marked superseded (ARE-621 pattern).
  4. The author gets a notice with the reason category.
  5. The docs state takedown is a workspace-governance action with an audit trail.
- **Data:** Takedown flags.
- **API and events:** Workspace routes; exam routes.
- **UI:** Takedown flow.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-170, ARE-621, ARE-678.
- **Acceptance:**
  - [ ] Placeholder rendering (UI test).
  - [ ] Historical preservation (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
