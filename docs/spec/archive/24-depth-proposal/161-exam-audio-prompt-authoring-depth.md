# 24.161 Exam question audio prompt authoring depth (detailed entries)

Header: repo checked at commit b0b8e40. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1074+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1074 Audio prompt model

- **Parent / sub-features:** Exam rules: Audio prompt.
- **What it does:** a question with an audio clip the learner can play.
- **Rules and edge cases:**
  1. One clip per question, within a size and length cap, tested.
  2. Play count is limited or unlimited by the author, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the clip and play limit, tested.
  5. A text alternative is required (ARE-326), tested.
- **Data:** Clip and limit config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Audio prompt model behavior (unit tests).
  - [ ] Audio prompt model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1075 Audio playback rules

- **Parent / sub-features:** Exam rules: Audio prompt.
- **What it does:** playback follows clear rules.
- **Rules and edge cases:**
  1. The remaining plays show before each play, tested.
  2. Pause is allowed unless the author blocks it, tested.
  3. The clip never autoplays, tested.
  4. Play counts are stored with the attempt, tested.
  5. A failed load does not use a play, tested.
- **Data:** Play counts.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Audio playback rules behavior (unit tests).
  - [ ] Audio playback rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1076 Audio and accessibility

- **Parent / sub-features:** Exam rules: Audio prompt.
- **What it does:** the clip works for every learner.
- **Rules and edge cases:**
  1. A transcript option is available if the author allows, tested.
  2. Captions are shown for video clips, tested.
  3. Controls work by keyboard, tested.
  4. Time extensions apply as in other types, tested.
  5. A paper alternative can be offered by the teacher, tested.
- **Data:** Transcript flag.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Audio and accessibility behavior (unit tests).
  - [ ] Audio and accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1077 Audio review

- **Parent / sub-features:** Exam rules: Audio prompt.
- **What it does:** review shows the clip after release.
- **Rules and edge cases:**
  1. The clip is replayable in review (ARE-744) if the teacher allows, tested.
  2. Play limits do not apply in review, tested.
  3. Transcripts show only if released, tested.
  4. Review respects role limits, tested.
  5. No clip downloads in review, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Audio review behavior (unit tests).
  - [ ] Audio review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1078 Audio clip handling

- **Parent / sub-features:** Exam rules: Audio prompt.
- **What it does:** clips are checked and stored safely.
- **Rules and edge cases:**
  1. Type is checked by content, tested.
  2. Long clips are refused with a message, tested.
  3. Clips follow the media retention rule, tested.
  4. Duplication (ARE-379) copies the clip, tested.
  5. No clip is shared across workspaces (ARE-585), tested.
- **Data:** Clip records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Audio clip handling behavior (unit tests).
  - [ ] Audio clip handling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1079 Audio prompt import and export

- **Parent / sub-features:** Exam rules: Audio prompt.
- **What it does:** audio questions travel through import and export.
- **Rules and edge cases:**
  1. Clip references export with limits, tested.
  2. Import checks clip and limit fields, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Audio prompt import and export behavior (unit tests).
  - [ ] Audio prompt import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
