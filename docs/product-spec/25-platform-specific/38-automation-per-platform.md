# 25. Platform-specific: automation surfaces

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per automation surface. The CLI (PLAT-104) is the primary automation surface; these entries cover platform-native automation.

### PLAT-420 iOS Shortcuts integration

- **Parent / sub-features:** PLAT-020, PLAT-104.
- **What it does:** Exposing app actions to Apple Shortcuts.
- **Rules and edge cases:**
  1. v1 proposal: three intents only: add item, due today, search; each mirrors a CLI command (PLAT-104) so automation behaves identically across surfaces (proposal set).
  2. Intents never return content in their confirmation beyond counts; full results open in the app (new rule).
  3. Intents run with the app lock state honored: a locked app (PLAT-221) refuses intent writes and opens to unlock (new rule).
  4. Every intent logs to diagnostics like any write (LSYN-039 pattern).
- **Data:** None new.
- **API and events:** Intent handlers.
- **UI:** Shortcuts app surface.
- **Repo placement:** `apps/ios` intents (`unknown`: confirm module path).
- **Dependencies:** PLAT-104, PLAT-221.
- **Acceptance:**
  - [ ] Locked app refuses intent writes.
  - [ ] Intent and CLI behavior match.
- **Test plan:** Intent walkthroughs.
- **Sources:** iOS intents conventions; set is our proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Intent phrases localized.

### PLAT-421 Android automation intents

- **Parent / sub-features:** PLAT-001, PLAT-104.
- **What it does:** Exposing app actions to Android automation (intents, app actions).
- **Rules and edge cases:**
  1. v1 proposal: the same three actions as PLAT-420, exposed as documented intent actions for automation apps (proposal set).
  2. Exported intent receivers are minimal: each action validates its extras as untrusted input (aligns with PLAT-261 rule 2).
  3. The same lock rule applies: locked app refuses writes (aligns with PLAT-420 rule 3).
  4. No broadcast receivers ship for automation in v1; only explicit intent actions (scope rule).
- **Data:** None new.
- **API and events:** Intent actions.
- **UI:** None new.
- **Repo placement:** `apps/android` (`unknown`: confirm module path).
- **Dependencies:** PLAT-104, PLAT-221, PLAT-261.
- **Acceptance:**
  - [ ] Receivers validate extras.
  - [ ] No broadcast receivers ship.
- **Test plan:** Intent fuzz tests.
- **Sources:** Android intent conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-422 Desktop automation surface

- **Parent / sub-features:** PLAT-104, PLAT-201.
- **What it does:** Scripting the desktop app.
- **Rules and edge cases:**
  1. The CLI (PLAT-104) is the documented automation surface on desktop; AppleScript, COM and similar native bridges are out of scope for v1 (scope rule).
  2. The URL scheme (PLAT-201) handles open-and-navigate automation; it never accepts write actions (aligns with PLAT-201 rule 2).
  3. The MCP server (PLAT-106) covers agent-driven automation; desktop automation questions point to CLI or MCP, never to UI scripting (new rule).
  4. Automation requests arriving while the app is locked fail closed per PLAT-201 rule 2 and PLAT-220; they never queue past a lock (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/cli` (existing), `apps/mcp` (existing).
- **Dependencies:** PLAT-104, PLAT-106, PLAT-201.
- **Acceptance:**
  - [ ] No native scripting bridge ships in v1.
- **Test plan:** Code audit.
- **Sources:** Our scope decision.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
