# 08.38 Ambient focus: browser tab, installed app and phone shell

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/shells-parity-statement.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/lib/audio-engine.ts` and `apps/web/src/lib/shortcut-overrides.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-3600 One session, three shells

- **Parent / sub-features:** child of AMB-1000, children AMB-3600.1 (shells), AMB-3600.2 (parity), AMB-3600.3 (limits)
- **What it does:** States what a session does in a browser tab, in the installed app and on a phone shell, so a user is not surprised when a feature differs.
- **Rules and edge cases:**
  - 1. The shells are: a browser tab, the installed desktop app, and the phone shell with its home screen widget.
  - 2. A session runs in all three with the same timer, the same scene, the same sound and the same records.
  - 3. The differences are limited to: background behaviour, window controls, widget surfaces and keyboard shortcuts.
  - 4. A comparison table of the differences appears in the app's help, in one screen, not scattered.
  - 5. No shell has a feature that changes what a session records, so a record never depends on where it ran.
  - 6. A shell that cannot do something says so where the user would look for it, rather than hiding the control.
  - 7. A test asserts the session record schema has no shell specific field beyond a shell label.
- **Data:** shell label on the session record.
- **API and events:** none.
- **UI:** a differences table in help.
- **Repo placement:** app shell, help.
- **Dependencies:** AMB-1000.
- **Acceptance:**
  - [ ] Three shells named.
  - [ ] Same timer, scene, sound and records everywhere.
  - [ ] Differences limited to four areas.
  - [ ] Record schema has only a shell label.
- **Test plan:** manual script (run a session in each shell), unit (schema test).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shells/shells.ts` holds the three shells, the four places they may differ, the session fields identical everywhere, the record carrying only a shell label, a missing capability stated where the user would look, and the one screen differences table; the help table itself is not built.
- **Arabic and RTL:** The help table is translated and mirrors; shell names are not translated.

### AMB-3601 A session in a background tab

- **Parent / sub-features:** child of AMB-3600, children AMB-3601.1 (throttling), AMB-3601.2 (audio), AMB-3601.3 (limits)
- **What it does:** Keeps a session accurate when the browser throttles a background tab, which is the most common way a session goes wrong.
- **Rules and edge cases:**
  - 1. The timer uses a monotonic clock and is recomputed from timestamps, so throttled callbacks cannot lose or gain time.
  - 2. Audio continues while the tab is backgrounded if the browser allows it, and the app never claims it will.
  - 3. If the browser suspends audio, the app marks the session as audio paused and says so when the user returns.
  - 4. Scene animation stops in a background tab and resumes on return, without a catch up burst.
  - 5. A break due while backgrounded is recorded at its scheduled time, not at the moment of return.
  - 6. A session end while backgrounded is recorded at its scheduled time and one in app notice waits on return (AMB-3202).
  - 7. The app never asks the user to keep the tab focused, and never warns about throttling in advance.
- **Data:** monotonic timestamps, audio state.
- **API and events:** none.
- **UI:** a line on return when audio was suspended.
- **Repo placement:** focus page, session state.
- **Dependencies:** AMB-3600, AMB-3003.
- **Acceptance:**
  - [ ] Timer recomputed from timestamps.
  - [ ] Audio suspension stated on return.
  - [ ] Breaks and ends recorded at scheduled time.
  - [ ] No advance warning about throttling.
- **Test plan:** manual script (background the tab for 10 minutes), unit (timestamp recomputation).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shells/background-tab.ts` holds the timer recomputed from timestamps, no claim that background audio continues, the audio paused mark with a line on return, animation resuming with no catch up frames, a due break or end recorded at its scheduled time, and no nagging about focus or throttling; the tab wiring is not built.
- **Arabic and RTL:** The return line is translated; times locale formatted.

### AMB-3602 Shortcuts that differ per shell

- **Parent / sub-features:** child of AMB-3600, children AMB-3602.1 (map), AMB-3602.2 (conflict), AMB-3602.3 (limits)
- **What it does:** Keeps one shortcut map with the shell differences named, so a shortcut that works on a laptop is not assumed to work in a browser tab.
- **Rules and edge cases:**
  - 1. The shortcut map is stored in one place with a shell column: tab, desktop app, phone.
  - 2. A shortcut that the shell cannot receive is not shown in that shell's help at all.
  - 3. Where a browser reserves a key combination, the app uses a documented alternative and the map says which.
  - 4. A user can remap any shortcut, and a remap that conflicts with another shortcut is refused with the conflict named.
  - 5. Remaps are per device and stored locally (following the existing shortcut override behaviour).
  - 6. On a phone shell, shortcuts are replaced by the same actions in menus, and the help lists the menu path instead.
  - 7. A test asserts every shortcut in the map exists in at least one shell and that no shell shows a shortcut it cannot receive.
- **Data:** shortcut map with shell column, local remaps.
- **API and events:** none.
- **UI:** a shortcut help list per shell and a remap screen.
- **Repo placement:** `apps/web/src/lib/shortcut-overrides.ts`, help.
- **Dependencies:** AMB-3600.
- **Acceptance:**
  - [ ] One map with a shell column.
  - [ ] Browser reserved keys have documented alternatives.
  - [ ] Conflicts refused with the name.
  - [ ] Phone shows menu paths instead.
- **Test plan:** unit (map completeness test), manual script (remap conflict).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shells/shortcuts.ts` holds the one map with a shell column, entries filtered to what a shell can receive, a documented alternative where the browser reserves a combination, a conflicting remap refused with the conflict named, remaps local to the device, the phone menu path, and the consistency check; the shortcut help is not built.
- **Arabic and RTL:** Key names stay Latin; the help list is translated and mirrors.

### AMB-3603 Audio differences between shells

- **Parent / sub-features:** child of AMB-3600, children AMB-3603.1 (limits), AMB-3603.2 (recovery), AMB-3603.3 (limits)
- **What it does:** States what audio each shell can actually do, so a user does not expect background playback from a surface that cannot provide it.
- **Rules and edge cases:**
  - 1. The installed app can play in the background; a browser tab depends on the browser's own policy; the phone shell depends on the platform's background audio permission.
  - 2. The help states each case in one line, per shell, without promising behaviour the platform controls.
  - 3. A shell that cannot continue in the background pauses the session instead of playing silence while the timer runs.
  - 4. When audio stops for a platform reason, the app says so once on return and offers to resume.
  - 5. The app never asks for a permission it cannot explain in one sentence, and never asks again after a refusal.
  - 6. Audio quality is the same in every shell; no shell degrades the mix.
  - 7. A test asserts the audio path has no shell specific gain change.
- **Data:** audio capability per shell.
- **API and events:** none.
- **UI:** per shell help lines and a resume offer.
- **Repo placement:** audio engine, app shell.
- **Dependencies:** AMB-3600, AMB-2000.
- **Acceptance:**
  - [ ] Three cases stated per shell.
  - [ ] Pause rather than silent running.
  - [ ] No repeated permission ask after refusal.
  - [ ] Same mix in every shell.
- **Test plan:** manual script per shell, review (permission flow), unit (gain parity test).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shells/shell-audio.ts` holds the one line per shell about background audio with no promise beyond the platform, a pause rather than silence when a shell cannot continue, one line and a resume offer on return, a permission asked once at most in one sentence, and no shell specific gain; the help lines are not built.
- **Arabic and RTL:** The help lines are translated; permission text uses the platform's own wording where required.

### AMB-3604 Window and screen behaviour per shell

- **Parent / sub-features:** child of AMB-3600, children AMB-3604.1 (window), AMB-3604.2 (screen), AMB-3604.3 (limits)
- **What it does:** Sets how the ambient surface behaves as a window, a full screen or a widget, without changing the session.
- **Rules and edge cases:**
  - 1. Full screen hides all chrome and can be left with escape or a corner control that appears on pointer movement.
  - 2. A minimised desktop app keeps the session running and the tray shows remaining time as text.
  - 3. A browser tab in full screen follows the browser's own escape behaviour and the app says so in help.
  - 4. A phone home screen widget shows remaining time as text and never animates.
  - 5. A widget never starts, ends or changes a session; it is a display surface only.
  - 6. Entering or leaving full screen never pauses the session and never changes scene brightness beyond the scene's own rules.
  - 7. A test asserts the widget surface has no session control calls.
- **Data:** surface state per shell.
- **API and events:** none.
- **UI:** full screen control, tray text, widget.
- **Repo placement:** app shell, focus page.
- **Dependencies:** AMB-3600, AMB-1000.
- **Acceptance:**
  - [ ] Escape or corner control leaves full screen.
  - [ ] Tray shows remaining time as text.
  - [ ] Widget is display only and never animates.
  - [ ] No session change from surface actions.
- **Test plan:** manual script per shell, unit (widget control test).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shells/window-behaviour.ts` holds full screen hiding chrome and leaving with escape or a corner control, a minimised desktop session running with a tray text, the browser owning escape in a tab, a widget showing text with no animation and no controls, no pause or brightness change on a full screen change, and no control calls on the widget surface; the shell surfaces are not built.
- **Arabic and RTL:** Remaining time uses locale digits; widget text follows the workspace language.

### AMB-3605 When a shell cannot do something

- **Parent / sub-features:** child of AMB-3600, children AMB-3605.1 (state), AMB-3605.2 (wording), AMB-3605.3 (limits)
- **What it does:** Decides what the app shows when a feature is unavailable in the current shell, so a missing control is explained rather than absent.
- **Rules and edge cases:**
  - 1. An unavailable feature shows its control in a disabled state with one line naming the shell that has it, or is absent with a help line, and the choice is made per feature in one table.
  - 2. The wording never says the feature is coming soon or planned.
  - 3. A feature unavailable in a shell never appears in the shortcut map for that shell (AMB-3602 rule 2).
  - 4. The help line names the shells that do have the feature, so a user can act.
  - 5. Nothing about a missing feature blocks the rest of the session.
  - 6. The per feature table lives in one file so a reviewer can see every decision at once.
  - 7. A test asserts each unavailable feature has an entry in that table.
- **Data:** per feature availability table.
- **API and events:** none.
- **UI:** disabled controls with one line, or a help line.
- **Repo placement:** app shell, help.
- **Dependencies:** AMB-3600.
- **Acceptance:**
  - [ ] Decision recorded per feature in one table.
  - [ ] No coming soon wording.
  - [ ] Help names the shells that have it.
  - [ ] Never blocks the session.
- **Test plan:** unit (table completeness), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shells/unavailable.ts` holds the per feature table of disabled or absent with the shells named, the help line naming the shells that have the feature, the prohibited coming soon wording, nothing blocked in the session, no shortcut entry for a shell that lacks the feature, and the table coverage check; the disabled controls are not built.
- **Arabic and RTL:** The line is translated; shell names are not translated.

### AMB-3606 What parity does not mean

- **Parent / sub-features:** child of AMB-3600, children AMB-3606.1 (no pixel parity), AMB-3606.2 (wording), AMB-3606.3 (review)
- **What it does:** States that the shells share a session and a record, not an identical screen, so nobody expects the phone to look like the desktop.
- **Rules and edge cases:**
  - 1. The help says each shell is laid out for its screen, and that the session and the record are the same.
  - 2. No copy claims the shells are identical, feature complete or fully in sync.
  - 3. The differences table is described as a list of differences, not as a roadmap.
  - 4. No shell is described as the full version or the real app.
  - 5. The statement appears once in the help, above the differences table.
  - 6. Wording is checked by the prohibited terms test used for the other statements in this folder.
  - 7. A test asserts no help text contains the phrases full version, feature complete or coming soon.
- **Data:** help text.
- **API and events:** none.
- **UI:** one line above the differences table.
- **Repo placement:** help, strings.
- **Dependencies:** AMB-3600.
- **Acceptance:**
  - [ ] Session and record parity stated, layout difference stated.
  - [ ] No identical or fully in sync claim.
  - [ ] No full version wording.
  - [ ] Phrase test enforces it.
- **Test plan:** copy review, unit (phrase test).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/shells/parity-statement.ts` holds the statement that each shell is laid out for its screen while the session and record are the same, the prohibited phrases with their wording check, the single placement above the differences table, and the description of the table as a list of differences; the help screen is not built.
- **Arabic and RTL:** The line is translated with the same limits.
