# 24.56 Exam question media depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-444+). Anchors: content authoring ARE-134, offline packs ARE-055, media settings MED block, audio module (verified `audio/`).

### ARE-444 Audio in exam questions

- **Parent / sub-features:** ARE-134.
- **What it does:** questions embed audio (listening comprehension); playback controls are standardized across every exam.
- **Rules and edge cases:**
  1. The player offers play, pause and a replay counter; exam settings cap replays per question.
  2. The replay cap shows beside the player before first play, never as a surprise.
  3. Audio preloads with the exam pack (ARE-055) so playback never depends on signal mid-exam.
  4. Playback state survives interruption per session recovery rules (ARE-141).
  5. Autoplay is always off; every play is a deliberate tap.
- **Data:** Audio refs on question rows; replay counters per attempt.
- **API and events:** Exam routes; audio module.
- **UI:** Question audio player.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ARE-055, ARE-134, ARE-141, MED-001.
- **Acceptance:**
  - [ ] Replay cap enforced (handler test).
  - [ ] Offline playback from pack (integration test).
- **Test plan:** Handler; integration.
- **Sources:** Repo code (audio verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Player labels are catalog entries; audio content is author-supplied.

### ARE-445 Images and diagrams in questions

- **Parent / sub-features:** ARE-134.
- **What it does:** questions embed images and diagrams with pinch zoom and a fullscreen view; alt text is required at authoring.
- **Rules and edge cases:**
  1. The editor blocks publish when an image lacks alt text (ARE-341 checks).
  2. Zoom and fullscreen never leave the exam surface or break the timer.
  3. Images ship in the exam pack at capped resolution; originals stay on the teacher side.
  4. RTL layout keeps image position relative to its question, never mirrored by direction alone.
  5. Low-bandwidth devices get the pack's compressed variants (OFF-001 rules).
- **Data:** Media refs with alt text on question rows.
- **API and events:** Exam routes; media pipeline.
- **UI:** Image viewer in questions.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ARE-134, ARE-341, MED-003, OFF-001.
- **Acceptance:**
  - [ ] Publish blocked without alt (handler test).
  - [ ] Compressed variant served (integration test).
- **Test plan:** Handler; integration.
- **Sources:** Repo code (media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alt text localizes like question text.

### ARE-446 Media answer capture

- **Parent / sub-features:** ARE-134.
- **What it does:** answers can be recorded audio (oral exams, ARE-094) or photographed work (practical steps), captured in the exam surface.
- **Rules and edge cases:**
  1. Capture announces its size limit before starting and warns at 80 percent.
  2. Recording shows elapsed time against the answer's cap where the exam sets one.
  3. Captures queue for upload when offline (QUE block rules) and show pending state honestly.
  4. The learner reviews and re-records before final submit while the exam allows.
  5. Captures attach to the attempt row and sync like any answer artifact.
- **Data:** Media answer artifacts per attempt.
- **API and events:** Exam routes; sync engine.
- **UI:** Capture controls.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-094, ARE-134, QUE-001.
- **Acceptance:**
  - [ ] Offline capture queues (integration test).
  - [ ] Re-record replaces cleanly (unit test).
- **Test plan:** Integration; unit.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-447 Media bandwidth policy

- **Parent / sub-features:** ARE-055.
- **What it does:** exam packs budget media size per exam; the editor reports pack size live as media is added.
- **Rules and edge cases:**
  1. The editor shows running pack size against the configured budget (default 100 MB `proposal`).
  2. Over-budget media lists with per-item savings estimates (compress, trim, downsample).
  3. The learner's download screen (ARE-056) shows the same size before fetching.
  4. Teachers never upload media the app cannot pack; validation happens at upload.
  5. The budget is workspace-configurable, stated on the pack screen.
- **Data:** Pack size accounting per exam.
- **API and events:** Exam routes; media pipeline.
- **UI:** Pack size meter.
- **Repo placement:** Exam editor; exam library.
- **Dependencies:** ARE-055, ARE-056, ARE-444, ARE-445.
- **Acceptance:**
  - [ ] Budget meter accurate (unit test).
  - [ ] Upload validation (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-448 Media licensing honesty

- **Parent / sub-features:** ARE-134.
- **What it does:** teachers confirm per media item that they may use it; the app records the confirmation, not the license.
- **Rules and edge cases:**
  1. The confirmation states plainly that the app does not verify licenses.
  2. Shared exams (ARE-340) carry the confirmation flags; importing teachers see them.
  3. Stripping a confirmation on re-share is impossible; the flag is part of the item.
  4. The flag displays in the editor beside each media item.
  5. The app never sources media itself; all media is teacher-supplied.
- **Data:** Confirmation flags on media rows.
- **API and events:** Exam routes.
- **UI:** Media confirm control.
- **Repo placement:** Exam editor; sharing.
- **Dependencies:** ARE-134, ARE-340, ARE-444.
- **Acceptance:**
  - [ ] Flag survives share (integration test).
  - [ ] Editor shows flags (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-449 Media accessibility equivalents

- **Parent / sub-features:** ARE-242.
- **What it does:** every media question declares its accessible equivalent: transcript for audio, description for images, per accessibility settings.
- **Rules and edge cases:**
  1. The equivalents publish alongside media and surface automatically for learners with related settings on.
  2. Learners without those settings can still open equivalents; they are never hidden.
  3. The editor's publish checks (ARE-341) treat a missing equivalent like missing alt text.
  4. Transcripts render RTL-aware and support the speech module's read-aloud (verified speech module).
  5. Equivalent content counts toward pack size reporting (ARE-447).
- **Data:** Equivalent content rows per question.
- **API and events:** Exam routes; speech module.
- **UI:** Equivalents viewer.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ARE-242, ARE-341, ARE-444, ARE-445.
- **Acceptance:**
  - [ ] Equivalents surface by setting (UI test).
  - [ ] Publish check covers equivalents (handler test).
- **Test plan:** UI; handler.
- **Sources:** Repo code (speech verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Equivalents localize like question text.
