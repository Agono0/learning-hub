# 13.129 App shortcuts and pinning settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: APN-001, APN-002, APN-003, APN-004, APN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### APN-001 Home-screen shortcuts

- **Parent / sub-features:** QCK-001.
- **What it does:** where the platform supports app shortcuts (decks, study now, exam list), the learner configures which appear.
- **Rules and edge cases:**
  1. The available shortcut set lists per platform (DEV-005 matrix).
  2. Each shortcut opens its surface directly with the navigation model (NVG-002) honored.
  3. Shortcuts update when their target renames or deletes; deleted targets remove the shortcut with a notice on next open.
  4. The configuration screen previews each shortcut's label and icon.
  5. Platform limits on shortcut count state in the UI.
- **Data:** Shortcut prefs on device.
- **API and events:** OS shortcut APIs.
- **UI:** Shortcut settings.
- **Repo placement:** Settings; appearance.
- **Dependencies:** DEV-005, NVG-002, QCK-001.
- **Acceptance:**
  - [ ] Target updates propagate (unit test).
  - [ ] Deep-open honors nav model (UI test where supported).
- **Test plan:** Unit; UI.
- **Sources:** OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shortcut labels localize.

### APN-002 In-app pinned surfaces

- **Parent / sub-features:** NVG-001.
- **What it does:** learners pin surfaces (a deck, a stats view, a workspace) to the home area; pins order and rename.
- **Rules and edge cases:**
  1. Pins show with their type icon and accessible names (ACC-002).
  2. Renaming a pin never renames the target, stated.
  3. Deleted targets mark the pin broken with a fix action (remove or retarget).
  4. Pins sync per account; device layout places them per form factor.
  5. Pin count caps at a stated limit (12 `proposal`) with the reason (clutter).
- **Data:** Pin rows.
- **API and events:** Local; sync engine.
- **UI:** Pin management.
- **Repo placement:** Home; settings.
- **Dependencies:** ACC-002, NVG-001, SYN-001.
- **Acceptance:**
  - [ ] Broken pin handling (UI test).
  - [ ] Cap enforced (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### APN-003 Lock-screen and glanceable info

- **Parent / sub-features:** LCK-001.
- **What it does:** the app publishes no lock-screen study info by default (LCK-001); where a platform offers widgets, WGT conventions govern.
- **Rules and edge cases:**
  1. The setting screen states the lock-screen policy and links LCK-001.
  2. Glanceable counts (due cards) appear only inside OS widget surfaces the learner explicitly adds, stated.
  3. Widget content rules follow WGT block; sensitive content (exam names) excludes by default.
  4. The screen lists which surfaces can expose glanceable data.
  5. All glanceable content honors the privacy choices here, per surface.
- **Data:** Glanceable prefs per surface.
- **API and events:** OS widget APIs.
- **UI:** Glanceable settings.
- **Repo placement:** Settings; privacy-adjacent.
- **Dependencies:** LCK-001, WGT-001.
- **Acceptance:**
  - [ ] Default none (unit test).
  - [ ] Exam exclusion default (unit test).
- **Test plan:** Unit.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### APN-004 Share-sheet and receive targets

- **Parent / sub-features:** SHS-001.
- **What it does:** the app registers as a receive target for text and links where platforms allow; received content lands in a staging inbox.
- **Rules and edge cases:**
  1. The staging inbox lists received items with source and date, never auto-importing.
  2. Each item offers import-as (card, note, sentence-mining candidate per verified sentence-mining module) or discard.
  3. The receive registration states per platform (DEV-005).
  4. Discarded items never persist; the inbox holds no trash, stated.
  5. The settings screen links the platform's share settings.
- **Data:** Staging rows.
- **API and events:** OS share APIs.
- **UI:** Staging inbox.
- **Repo placement:** Settings; sharing-adjacent.
- **Dependencies:** DEV-005, SHS-001.
- **Acceptance:**
  - [ ] No auto-import (unit test).
  - [ ] Import-as paths work (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Repo code (sentence-mining verified); OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Received Arabic text handles bidi correctly.

### APN-005 URL and deep-link behavior

- **Parent / sub-features:** APN-001.
- **What it does:** app links open in-app surfaces with the exact target resolution rules documented, including failure handling.
- **Rules and edge cases:**
  1. The link-type table (exam share, channel invite, deck share) lists with each one's landing surface.
  2. Broken or revoked links land on an explanatory screen with next actions, never a blank error.
  3. Links requiring accounts state so before any sign-in prompt.
  4. The resolution never executes actions from links alone; every mutation needs in-app confirmation, stated.
  5. The table versions with link-handling code; drift fails CI.
- **Data:** Link-type registry.
- **API and events:** Routing.
- **UI:** Link landing surfaces.
- **Repo placement:** Global.
- **Dependencies:** APN-001, NVG-002, SHS-001.
- **Acceptance:**
  - [ ] Registry drift check (CI test).
  - [ ] No link-triggered mutation (code review check).
- **Test plan:** CI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
