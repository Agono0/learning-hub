# 08.22 Ambient focus: a screen other people can see

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/shared-display.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab; the Baseline lines below were re-read at commit de1e4122. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/app/journal/page.tsx` and the scene model in AMB-1200. Everything below is our design unless a Sources line says otherwise.

### AMB-2200 Shared space mode

- **Parent / sub-features:** child of AMB-010, children AMB-2200.1 (mode), AMB-2200.2 (what changes), AMB-2200.3 (exit)
- **What it does:** A shared space mode reduces the ambient screen to what is safe for a colleague, a classmate or a family member to see, with task titles and notes hidden.
- **Rules and edge cases:**
  - 1. In shared space mode the screen shows the timer, the soundscape name and a neutral background, and hides the task title, the plan block, the note and the streak.
  - 2. The mode is turned on per scene and remembered per device, because the same user has a private desk and a shared one.
  - 3. Turning it on shows a one line confirmation of what will be hidden before applying.
  - 4. Any input reveals nothing extra; there is no hover to reveal the task title.
  - 5. Leaving shared space mode restores the previous scene settings exactly.
  - 6. The mode never changes what is recorded, only what is displayed.
  - 7. A shared scene can be the default for a specific device.
- **Data:** scene `sharedDisplay` flag.
- **API and events:** none.
- **UI:** a toggle in scene settings with the hidden list shown.
- **Repo placement:** ambient screen component, scene module.
- **Dependencies:** AMB-010, AMB-1200.
- **Acceptance:**
  - [ ] Task, plan, note and streak hidden.
  - [ ] No hover reveal.
  - [ ] Restores exactly on exit.
  - [ ] Recording unchanged.
- **Test plan:** UI (toggle, check every element), manual script (exit and compare).
- **Sources:** our design.
- **Baseline:** `[~]` The rules are built in `packages/core/src/focus/shared-display.ts` (`surfaceVisibility`, `noteFieldRendered`) and tested in `packages/core/tests/shared-display.test.ts`. The focus screen reads the stored flags `focus.shared.enabled` and `focus.shared.hide-title` (`apps/web/app/focus/page.tsx`) and hides titles through them, but that screen renders no plan block, no note and no streak, so rules 1 and 2 have nothing to hide there yet, and the page has no toggle or confirmation for the mode (rule 3).
- **Arabic and RTL:** The confirmation is translated; the reduced screen mirrors.

### AMB-2201 Hiding the task title

- **Parent / sub-features:** child of AMB-2200, children AMB-2201.1 (rule), AMB-2201.2 (alternative), AMB-2201.3 (leaks)
- **What it does:** Task titles can be hidden while keeping the rest of the screen, for users who want the timer visible but not what they are working on.
- **Rules and edge cases:**
  - 1. The setting is independent of shared space mode and can be on in private mode too.
  - 2. When hidden, the task area shows a neutral label such as "in progress" instead of an empty gap.
  - 3. The hidden title never appears in the window title, the tray label (AMB-1000) or a notification while the setting is on.
  - 4. The wrap up at the end still shows the title in private mode, and respects the setting in shared mode.
  - 5. The title is never sent to the ambient screen's document title or metadata.
  - 6. Screen readers do not read the hidden title while the setting is on.
  - 7. Turning the setting off restores the title immediately.
- **Data:** scene or device flag `hideTaskTitle`.
- **API and events:** none.
- **UI:** a toggle with a preview.
- **Repo placement:** ambient screen, shell integration.
- **Dependencies:** AMB-2200, AMB-1000.
- **Acceptance:**
  - [ ] Neutral label shown.
  - [ ] No leak in window title, tray or notifications.
  - [ ] Screen reader silent on the title.
  - [ ] Wrap up respects the setting.
- **Test plan:** manual script (check every surface that could show the title), a11y (screen reader).
- **Sources:** our design.
- **Baseline:** `[~]` `titleFor` in `packages/core/src/focus/shared-display.ts` decides the title for the screen, the window title, the tray, a notification, the lock screen, a screen reader and the wrap up, with the neutral label as the catalog key `focus.shared.titleHidden`. The focus screen calls it for the screen place and passes `hiddenLabel` to `SessionHistoryRows` (`apps/web/app/focus/page.tsx`). No caller for the window title, tray, notification or screen-reader places exists in the repo yet.
- **Arabic and RTL:** The neutral label is translated; the layout does not shift when the title is hidden.

### AMB-2202 Notes and journal on a shared screen

- **Parent / sub-features:** child of AMB-2200, children AMB-2202.1 (notes), AMB-2202.2 (journal), AMB-2202.3 (quick exit)
- **What it does:** Session notes and journal content never appear on the ambient screen in shared mode, and a quick exit clears anything sensitive already on screen.
- **Rules and edge cases:**
  - 1. In shared mode the note field is not rendered at all, not just disabled.
  - 2. Journal content is never a content source for the ambient screen in any mode; this is a rule, not a setting.
  - 3. A quick exit action (a single key or the exit control) hides all content within one frame and shows a neutral screen.
  - 4. Quick exit does not end the session; the timer keeps running behind the neutral screen.
  - 5. The neutral screen shows only a background and a small "session running" indicator.
  - 6. Returning from quick exit requires a deliberate action and restores the previous screen.
  - 7. Quick exit works in every mode, not only shared mode.
- **Data:** quick exit state per session.
- **API and events:** none.
- **UI:** a quick exit shortcut and a neutral screen.
- **Repo placement:** ambient screen component.
- **Dependencies:** AMB-2200, AMB-1601.
- **Acceptance:**
  - [ ] Note field not rendered in shared mode.
  - [ ] Journal never a source.
  - [ ] Quick exit within one frame.
  - [ ] Session keeps running.
- **Test plan:** UI (quick exit, return), manual script (check the note field is absent from the DOM in shared mode).
- **Sources:** our design.
- **Baseline:** `[~]` Quick exit is built and wired: `quickExit`, `returnFromQuickExit` and `QUICK_EXIT_SCREEN` in `packages/core/src/focus/shared-display.ts`, triggered on the focus screen by Ctrl+Shift+X with a return button (`apps/web/app/focus/page.tsx`), and `quickExitAffectsSession()` returns false. The journal is hidden in every mode by `surfaceVisibility`. Nothing measures the one-frame budget (rule 3).
- **Arabic and RTL:** The neutral screen is text free apart from the indicator, which is translated.

### AMB-2203 Room and class display

- **Parent / sub-features:** child of AMB-2200, children AMB-2203.1 (host), AMB-2203.2 (participants), AMB-2203.3 (limits)
- **What it does:** When a session is shown on a room or class display, the display shows only aggregate state, never a participant's task titles or notes.
- **Rules and edge cases:**
  - 1. A room display shows the session length, the participant count and the room scene, and nothing per person.
  - 2. Participant names appear only if each participant turned on "show me on the room display".
  - 3. No participant's task title, note or stats ever appear on the room display, whatever their settings.
  - 4. The host cannot turn on name display for others; it is per person and default off.
  - 5. A participant who leaves disappears from the display within 5 seconds.
  - 6. The display never shows a leaderboard or a ranking of time.
  - 7. The display works without any account sign in on the display device, using a room code that expires when the room ends.
- **Data:** room display state; per member `showOnDisplay`.
- **API and events:** room events unchanged.
- **UI:** a display view with a room code entry.
- **Repo placement:** room client, worker room state.
- **Dependencies:** AMB-2200, AMB-1204.
- **Acceptance:**
  - [ ] No per person content on the display.
  - [ ] Names only by opt in.
  - [ ] No leaderboard.
  - [ ] Room code expires.
- **Test plan:** handler (display payload contents), UI (opt in names), manual script (join and leave).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/worker/src/study-room.ts` has room state and there is still no display view. The display model exists as a rule: `roomDisplayModel` in `packages/core/src/focus/shared-display.ts` carries the length, the count, the scene name and only opted-in names, with no ranking and nothing per person beyond a name.
- **Arabic and RTL:** The display mirrors; names keep their own direction.

### AMB-2204 Notifications that do not leak

- **Parent / sub-features:** child of AMB-2201, children AMB-2204.1 (content), AMB-2204.2 (lock screen), AMB-2204.3 (settings)
- **What it does:** Session notifications never include the task title or note, and the lock screen surface follows the same rule unless the user opts in.
- **Rules and edge cases:**
  - 1. Notifications state the session state and the time remaining, never the task title.
  - 2. The lock screen surface hides the title by default (AMB-1002) and follows the same setting as the ambient screen.
  - 3. An opt in to show the title on the lock screen is separate from showing it on the ambient screen, so a user can choose one without the other.
  - 4. Notifications never include note text or plan content.
  - 5. A notification that arrives while shared space mode is on carries no content beyond "session running".
  - 6. Notification text is the same in every mode; only the presence of content varies.
  - 7. The settings screen lists exactly which surfaces can show the title, so nothing is implicit.
- **Data:** per surface title visibility settings.
- **API and events:** none.
- **UI:** a settings list of surfaces with toggles.
- **Repo placement:** notification module, settings screen.
- **Dependencies:** AMB-2201, AMB-1002.
- **Acceptance:**
  - [ ] No title in notifications by default.
  - [ ] Separate opt ins per surface.
  - [ ] No note or plan content ever.
  - [ ] Surfaces listed in settings.
- **Test plan:** manual script (check a notification and the lock screen in each setting combination).
- **Sources:** our design.
- **Baseline:** `[ ]` No notification is built from these rules anywhere in the repo: `notificationBody` and the notification and lock-screen places of `titleFor` (`packages/core/src/focus/shared-display.ts`) have no caller outside their test. There is also no settings surface listing the places.
- **Arabic and RTL:** Notification text is translated; the settings list mirrors.

### AMB-2205 Reviewing what a shared screen shows

- **Parent / sub-features:** child of AMB-2200, children AMB-2205.1 (preview), AMB-2205.2 (checklist), AMB-2205.3 (audit)
- **What it does:** Before using a scene on a shared display, the user can preview exactly what others would see, with a checklist of the sensitive items.
- **Rules and edge cases:**
  - 1. The preview renders the shared view with the current session and plan, marked as a preview.
  - 2. The checklist lists task title, plan block, note, streak, journal, participant names and account name, each with shown or hidden.
  - 3. A preview can be run without a session, using sample content, so a user can set up before starting.
  - 4. The checklist is shown once per scene when shared mode is turned on, and available afterwards from settings.
  - 5. Any item that would be shown and is marked sensitive by the user's own choice gets a warning.
  - 6. The audit is a local check; nothing is uploaded.
  - 7. The preview never shows content the user themselves could not see.
- **Data:** none new.
- **API and events:** none.
- **UI:** a preview with the checklist beside it.
- **Repo placement:** ambient screen settings.
- **Dependencies:** AMB-2200, AMB-2201.
- **Acceptance:**
  - [ ] Preview matches the real shared view.
  - [ ] Seven checklist items.
  - [ ] Works without a session.
  - [ ] Local only.
- **Test plan:** UI (preview versus actual), visual (checklist states).
- **Sources:** our design.
- **Baseline:** `[ ]` No preview or checklist screen. The checklist exists as a rule: `privacyChecklist` and `PREVIEW_SAMPLE` in `packages/core/src/focus/shared-display.ts` cover all seven surfaces, warn on a shown item the user marked sensitive, and need no session; nothing renders them.
- **Arabic and RTL:** The checklist is translated; the preview mirrors.
