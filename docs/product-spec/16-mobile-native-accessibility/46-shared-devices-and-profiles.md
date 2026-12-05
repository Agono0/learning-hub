# 16.46 Shared devices and profiles

**Status:** reachable - `packages/core/src/i18n/catalogs/lanes/a16-shared-device.ts` exists and the import graph reaches it; `packages/core/tests/guest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover profiles on one device, guest mode, public computers, wipe, managed settings and session security. Core privacy is 16.28.

### PRO-001 Profiles on a shared device

- **Parent / sub-features:** PRO-000 shared devices. Children PRO-002 to PRO-008.
- **What it does:** Several people can use one device with separate local data, each behind their own sign in.
- **Rules and edge cases:**
  1. One active profile at a time.
  2. Switching profiles locks the previous one.
  3. Local data is separated by profile id.
  4. Profile switch is a clear action with a name.
  5. Sign out clears the profile cache by choice.
  6. No data crosses profiles.
- **Data:** local store keyed by profile.
- **API and events:** none.
- **UI:** a profile switcher.
- **Repo placement:** `packages/core/src/privacy/profiles.ts` (new), tests `packages/core/tests/profiles.test.ts` (new)
- **Dependencies:** LKS-005, ONM-007
- **Acceptance:**
  - [ ] Separate data.
  - [ ] Previous locks.
  - [ ] Clear cache option.
  - [ ] No crossing.
- **Test plan:** unit with two profiles.
- **Sources:** our design
- **Baseline:** `[~]` the profile rules are now owned by `packages/core/src/privacy/profiles.ts` (verified by running, 7 cases in `packages/core/tests/profiles.test.ts`): `switchProfile` keeps one profile active and locks the one it leaves, `unlockProfile` opens a locked profile after its own sign in, `storageKeyFor` keys every local entry by profile and `crossesProfiles` refuses a key from another profile, and `clearsCacheOnSignOut` clears only when the reader chose it. Still open: no profile switcher screen and no local store keyed this way yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRO-002 Guest mode

- **Parent / sub-features:** PRO-001.
- **What it does:** A guest mode reads shared documents without storing data on the device afterwards.
- **Rules and edge cases:**
  1. No sign in needed for a shared link.
  2. Nothing is cached on exit.
  3. Guest cannot capture.
  4. Banner says guest mode.
  5. Guest sessions expire at 2 hours (proposal).
  6. Links need to allow guests.
- **Data:** none.
- **API and events:** none.
- **UI:** a guest banner.
- **Repo placement:** `packages/core/src/privacy/guest.ts` (new), tests `packages/core/tests/guest.test.ts` (new)
- **Dependencies:** CLN-001
- **Acceptance:**
  - [ ] No data left.
  - [ ] Banner.
  - [ ] No capture.
  - [ ] Expiry.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[~]` the session rules are now owned by `packages/core/src/privacy/guest.ts` (verified by running, 5 cases in `packages/core/tests/guest.test.ts`): `canStartGuest` needs the link to allow guests, `guestExpired` ends the session at `GUEST_SESSION_MS` (two hours), `guestCanCapture` is false and `guestClearsOnExit` is true, and `guestBanner` is the line that says it, in `packages/core/src/i18n/catalogs/lanes/a16-shared-device.ts` in English and Arabic. Still open: no guest route and no banner on a screen.
- **Arabic and RTL:** no direction-specific behavior.

### PRO-003 Public computer safety

- **Parent / sub-features:** PRO-001.
- **What it does:** A sign in on a public computer option avoids storing sessions and clears data on sign out.
- **Rules and edge cases:**
  1. Option on the sign in page.
  2. Session is not persisted.
  3. Local caches cleared on sign out.
  4. Idle timeout 15 minutes (proposal).
  5. Warning if offline data would be kept.
  6. Downloads warn about local files.
- **Data:** session flag.
- **API and events:** none.
- **UI:** a checkbox.
- **Repo placement:** `packages/core/src/privacy/public-computer.ts` (new), tests `packages/core/tests/public-computer.test.ts` (new)
- **Dependencies:** LKS-005
- **Acceptance:**
  - [ ] Option.
  - [ ] Not persisted.
  - [ ] Caches cleared.
  - [ ] Idle timeout.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRO-004 Device handoff and wipe

- **Parent / sub-features:** PRO-001.
- **What it does:** Signing out can wipe local data on request, and a remote sign out clears the cache on next open.
- **Rules and edge cases:**
  1. Local wipe option.
  2. Remote sign out marks the device.
  3. Next open clears the marked device.
  4. Unsynced changes are listed first.
  5. Export offered before wipe.
  6. Receipt shows what was cleared.
- **Data:** device flags.
- **API and events:** event `device.wiped`.
- **UI:** a wipe dialog.
- **Repo placement:** `packages/core/src/privacy/wipe.ts` (new), tests `packages/core/tests/wipe.test.ts` (new)
- **Dependencies:** LKS-005, HLT-007
- **Acceptance:**
  - [ ] Wipe option.
  - [ ] Remote mark.
  - [ ] Unsynced listed.
  - [ ] Receipt.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRO-005 Family and school device settings

- **Parent / sub-features:** PRO-001.
- **What it does:** Shared school or family devices can lock certain settings by an owner, with a visible note.
- **Rules and edge cases:**
  1. Owner sets locks per setting.
  2. Locked settings show who locked them.
  3. Learners see why.
  4. No hidden restrictions.
  5. Locks apply per profile.
  6. Owner role from permissions code.
- **Data:** settings locks.
- **API and events:** none.
- **UI:** lock notes.
- **Repo placement:** `packages/core/src/privacy/managed.ts` (new), tests `packages/core/tests/managed.test.ts` (new)
- **Dependencies:** STL-002
- **Acceptance:**
  - [ ] Locks per setting.
  - [ ] Visible note.
  - [ ] No hidden limits.
  - [ ] Per profile.
- **Test plan:** unit.
- **Sources:** `packages/core/src/permissions/index.ts` (verified exists).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRO-006 Privacy of notifications on shared devices

- **Parent / sub-features:** PRO-001.
- **What it does:** Notifications on shared devices show no titles by default.
- **Rules and edge cases:**
  1. Default text is generic.
  2. Option to show titles per profile.
  3. Locked screen follows the OS.
  4. Quiet hours per profile.
  5. Test with two profiles.
  6. Settings explain the risk.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a notification privacy setting.
- **Repo placement:** `packages/core/src/privacy/notify-shared.ts` (new), tests `packages/core/tests/notify-shared.test.ts` (new)
- **Dependencies:** SYS-006
- **Acceptance:**
  - [ ] Generic default.
  - [ ] Per profile option.
  - [ ] Explained.
  - [ ] Two profile test.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[~]` the rules are now owned by `packages/core/src/privacy/notify-shared.ts` (verified by running, 6 cases in `packages/core/tests/notify-shared.test.ts`): `DEFAULT_NOTIFICATION_PRIVACY` shows generic text, `notificationText` shows the title only when the profile asked for it, `privacyForProfile` keeps the choice per profile and defaults one that never chose, `inQuietHours` handles a period that runs past midnight, `FOLLOWS_OS_LOCK_SCREEN` leaves the locked screen to the operating system, and `titlesRiskNote` is the sentence that explains the risk. Still open: no notification is sent through it, and the setting screen is not built.
- **Arabic and RTL:** no direction-specific behavior.

### PRO-007 Session security basics

- **Parent / sub-features:** PRO-001.
- **What it does:** Sessions use short lived tokens with refresh, and sensitive actions need a recent sign in.
- **Rules and edge cases:**
  1. Access token lifetime is short (value open).
  2. Refresh needs the device.
  3. Sensitive actions: delete account, export all, share to public link.
  4. Recent sign in window 10 minutes (proposal).
  5. Failure prompts sign in.
  6. No tokens in URLs.
- **Data:** token tables.
- **API and events:** none.
- **UI:** a re sign in prompt.
- **Repo placement:** `packages/core/src/privacy/sessions-sec.ts` (new), tests `packages/core/tests/sessions-sec.test.ts` (new)
- **Dependencies:** LKS-005, CLN-006
- **Acceptance:**
  - [ ] Short tokens.
  - [ ] Sensitive actions gated.
  - [ ] No tokens in URLs.
  - [ ] Prompt.
- **Test plan:** unit.
- **Sources:** token values undecided (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRO-008 Shared device test cases

- **Parent / sub-features:** PRO-001.
- **What it does:** A test list covers profile switching, wipe and guest cases.
- **Rules and edge cases:**
  1. Cases listed with expected results.
  2. Two device fixture.
  3. Runs manually per release.
  4. Failures recorded.
  5. No data leaks across profiles.
  6. Stored in the release record.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/privacy/shared-tests.ts` (new), tests `packages/core/tests/shared-tests.test.ts` (new)
- **Dependencies:** PRO-001
- **Acceptance:**
  - [ ] Cases listed.
  - [ ] Fixture.
  - [ ] Failures recorded.
  - [ ] No leaks.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
