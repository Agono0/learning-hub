# 13.63 Share sheet settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SHS-001, SHS-002, SHS-003, SHS-004, SHS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SHS-001 Default share format per content type

- **Parent / sub-features:** SET-001.
- **What it does:** the learner sets default share formats: cards as Anki txt or hub JSON (verified exporters), stats as image or CSV, links as URL or deep link.
- **Rules and edge cases:**
  1. The share sheet leads with the default and offers others behind one tap.
  2. Defaults are per content type, not one global default.
  3. The sheet remembers a one-off override for the session only.
  4. Format rows state what each format includes, linked to the DTA-002 matrix.
  5. Defaults sync per account.
- **Data:** Format map in settings store.
- **API and events:** Share routes; export routes.
- **UI:** Share sheet; defaults.
- **Repo placement:** Settings; share.
- **Dependencies:** DTA-002, SET-001.
- **Acceptance:**
  - [ ] Default leads the sheet (UI test).
  - [ ] Override is session-only (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (share, anki-export verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Format descriptions are catalog entries.

### SHS-002 Link privacy defaults

- **Parent / sub-features:** SHS-001.
- **What it does:** new share links default to expiring in 30 days (`proposal`) with view counts off; both are changeable per link.
- **Rules and edge cases:**
  1. The link creation sheet shows expiry and tracking state before creating.
  2. View counts on means the owner sees counts only, never identities; the sheet says so.
  3. Expiring links notify the owner 3 days before expiry (`proposal`) via the product-news-exempt transactional channel.
  4. The WSH workspace share rules keep their own stricter defaults; this entry does not weaken them.
  5. Defaults sync per account.
- **Data:** Link defaults in settings store.
- **API and events:** Share routes.
- **UI:** Link sheet.
- **Repo placement:** Settings; share.
- **Dependencies:** SHS-001, WSH-002.
- **Acceptance:**
  - [ ] Default expiry applied (handler test).
  - [ ] WSH defaults unchanged (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SHS-003 Share preview text

- **Parent / sub-features:** SHS-001.
- **What it does:** the learner edits the text that accompanies shared content before the platform sheet opens.
- **Rules and edge cases:**
  1. The default text is factual (what the content is), never promotional.
  2. Edits are per share; a save-as-default option exists per content type.
  3. Preview text renders bidi-safe in the sheet preview (ARB block).
  4. No hashtags or mentions auto-insert.
  5. The sheet shows exactly what will be sent, truncated as the target app would.
- **Data:** Saved texts per content type.
- **API and events:** Platform share sheet.
- **UI:** Preview editor.
- **Repo placement:** Share flows.
- **Dependencies:** ARB-001, SHS-001.
- **Acceptance:**
  - [ ] Sheet text equals preview text (UI test).
  - [ ] Saved default applies per type (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview handles mixed-script text.

### SHS-004 Share history

- **Parent / sub-features:** SHS-001.
- **What it does:** a local list of recent shares (what, format, when, destination app where known) with per-entry revoke for links.
- **Rules and edge cases:**
  1. History keeps 30 entries (`proposal`) locally; it never syncs.
  2. Link entries show live state and revoke inline (FED-005 pattern for feeds, share routes here).
  3. Destination app names come from the platform sheet result where reported; otherwise unknown is shown honestly.
  4. The list clears with one action and confirms with counts.
  5. The privacy dashboard (PER-006) links this list from its sharing row.
- **Data:** Share event rows on device.
- **API and events:** Share routes.
- **UI:** History list.
- **Repo placement:** Settings; share; privacy.
- **Dependencies:** FED-005, PER-006, SHS-001.
- **Acceptance:**
  - [ ] Revoke works from history (handler test).
  - [ ] History never syncs (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SHS-005 Watermark and attribution on shared images

- **Parent / sub-features:** SHS-001.
- **What it does:** shared stat images carry a small app-name line; the learner toggles it, and no other watermarking exists.
- **Rules and edge cases:**
  1. The line is the app name only, positioned to never cover data.
  2. The toggle states the line helps viewers identify the source honestly.
  3. Result cards (ARE-328) follow their own self-reported note, which is never removable.
  4. The setting syncs per account.
  5. No invisible watermarking or tracking pixels exist anywhere.
- **Data:** Watermark flag in settings store.
- **API and events:** Local render.
- **UI:** Toggle.
- **Repo placement:** Settings; share.
- **Dependencies:** ARE-328, SHS-001.
- **Acceptance:**
  - [ ] Toggle removes the line on renders (unit test).
  - [ ] ARE-328 note always present (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The line renders in the image locale.
