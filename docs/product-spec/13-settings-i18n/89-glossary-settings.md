# 13.89 Glossary settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GLS-001, GLS-002, GLS-003, GLS-004, GLS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GLS-001 Personal glossary

- **Parent / sub-features:** DIC-001.
- **What it does:** the learner keeps a personal glossary of terms with definitions, per content language.
- **Rules and edge cases:**
  1. Entries carry term, definition, language and optional note; no other required fields.
  2. The glossary searches with the SRH-002 normalizers for Arabic.
  3. Entries link cards and notes (NLK-001 pattern) where relevant.
  4. The glossary exports as CSV and JSON (DTA-002 matrix).
  5. Entries sync per account.
- **Data:** Glossary rows.
- **API and events:** Glossary routes.
- **UI:** Glossary list; editor.
- **Repo placement:** Settings; language; study.
- **Dependencies:** DIC-001, DTA-002, LPK-002, NLK-001, SRH-002.
- **Acceptance:**
  - [ ] Arabic search normalized (unit test).
  - [ ] Export round-trips (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (language verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic terms first-class.

### GLS-002 Glossary quick-add from selection

- **Parent / sub-features:** GLS-001.
- **What it does:** selecting text anywhere in the app offers add-to-glossary with the selection as the term.
- **Rules and edge cases:**
  1. The offer appears in the selection menu, never as a popup over content.
  2. The definition field opens empty or with the dictionary gloss (DIC block) per a toggle.
  3. The source link (which note, card or exam) stores automatically (MMC-003 pattern).
  4. The action works offline.
  5. Duplicate terms offer merge with the existing entry.
- **Data:** As glossary rows.
- **API and events:** Glossary routes; dictionary module.
- **UI:** Selection action.
- **Repo placement:** Global.
- **Dependencies:** DIC-001, GLS-001, MMC-003.
- **Acceptance:**
  - [ ] Source link stored (unit test).
  - [ ] Merge offered on duplicate (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Works in Arabic text.

### GLS-003 Glossary review mode

- **Parent / sub-features:** GLS-001.
- **What it does:** glossary terms convert to review cards in one action per term or per filtered set.
- **Rules and edge cases:**
  1. Conversion maps term to front, definition to back, previewed per card.
  2. Created cards tag automatically with a glossary tag (TAG block).
  3. The conversion respects DEK-001 queue limits.
  4. Terms already converted show their card state.
  5. Bulk conversion reviews item by item (no accept-all, ARE-318 pattern).
- **Data:** Card links on glossary rows.
- **API and events:** Glossary routes; card routes.
- **UI:** Conversion flow.
- **Repo placement:** Glossary; cards.
- **Dependencies:** DEK-001, GLS-001, TAG-001.
- **Acceptance:**
  - [ ] Card state shows on term (unit test).
  - [ ] Bulk reviews individually (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cards render bidi-safe.

### GLS-004 Shared workspace glossaries

- **Parent / sub-features:** GLS-001.
- **What it does:** teachers publish a workspace glossary that members receive read-only through the workspace share (ARE-289 scope).
- **Rules and edge cases:**
  1. The member sees the workspace glossary as a separate section, marked with its source.
  2. Members copy entries to their personal glossary; copies survive leaving (ARE-194 rules).
  3. The teacher's edits propagate to members' read-only copies with a change marker.
  4. The scope statement lists the glossary explicitly.
  5. The glossary never contains member data.
- **Data:** Workspace glossary rows.
- **API and events:** Share routes; glossary routes.
- **UI:** Shared section.
- **Repo placement:** Workspaces; glossary.
- **Dependencies:** ARE-194, ARE-289, ARE-367, GLS-001.
- **Acceptance:**
  - [ ] Copies survive leaving (handler test).
  - [ ] Edits propagate (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (share verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### GLS-005 Glossary term highlighting in content

- **Parent / sub-features:** GLS-001.
- **What it does:** glossary terms underline subtly in notes and card backs where they appear, tappable for the definition.
- **Rules and edge cases:**
  1. Highlighting matches with SRH-002 normalization for Arabic terms.
  2. The underline style distinguishes from links and never uses color alone (CVS-001).
  3. Highlighting toggles globally and per surface (notes, cards, exams review).
  4. Performance: highlighting runs on rendered text only, never blocking scroll.
  5. Exam attempts never show highlights (ARE-396 rules).
- **Data:** Toggle flags in settings store.
- **API and events:** Local rendering.
- **UI:** Highlight display; toggles.
- **Repo placement:** Notes; cards; review.
- **Dependencies:** ARE-396, CVS-001, GLS-001, SRH-002.
- **Acceptance:**
  - [ ] Arabic terms highlight (unit test).
  - [ ] Attempts clean of highlights (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic matching is the core case.
