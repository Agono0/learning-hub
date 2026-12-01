# 08.23 Ambient focus: offline and reconnecting

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/lib/audio-engine.ts`, the offline rules in `06-offline-performance-accessibility.md` (AMB-600) and the session recovery paths in AMB-1604. Everything below is our design unless a Sources line says otherwise.

### AMB-2300 A session never needs the network

- **Parent / sub-features:** child of AMB-600, children AMB-2300.1 (local first), AMB-2300.2 (queued writes), AMB-2300.3 (limits)
- **What it does:** A whole session can be started, run and ended with no connection, and everything it produces is queued and synced later.
- **Rules and edge cases:**
  - 1. Starting, pausing, extending, ending and noting all work offline, using local state and the local session record.
  - 2. Session records, notes and plan write backs are queued with idempotency keys and flushed on reconnect in order.
  - 3. The screen shows a small offline chip that does not interrupt the session and does not appear in shared space mode.
  - 4. No feature on the session path shows a network error; the worst case is a queued state.
  - 5. Soundscapes are local (generated or bundled), so audio works offline without a fetch.
  - 6. A session that starts offline and ends online syncs once, with no duplicate record.
  - 7. The offline queue is capped at 200 items; beyond that the oldest completed items are dropped with a local note, never the session records.
- **Data:** local session store, offline queue.
- **API and events:** events `session.synced`.
- **UI:** an offline chip and a queued state in the wrap up.
- **Repo placement:** session store, offline queue module.
- **Dependencies:** AMB-600, AMB-1600.
- **Acceptance:**
  - [ ] Full session works offline.
  - [ ] Queued writes are idempotent and ordered.
  - [ ] No network error on the session path.
  - [ ] Queue cap never drops session records.
- **Test plan:** manual script (a full session in airplane mode), handler (flush order, duplicates), unit (queue cap).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/offline/session-offline.ts` holds the five session steps that work from local state, the idempotency-keyed queue with its 200 item cap that never drops a session record, the queued state instead of an error, the chip kept out of shared space mode, local sound and a single sync for a session that spanned the reconnect; the queue storage is not built.
- **Arabic and RTL:** The chip is translated and mirrors; nothing else on the path needs text.

### AMB-2301 Reconnect behavior

- **Parent / sub-features:** child of AMB-2300, children AMB-2301.1 (detect), AMB-2301.2 (flush), AMB-2301.3 (quiet)
- **What it does:** When the connection returns, the app flushes queued work quietly and tells the user once, without interrupting a running session.
- **Rules and edge cases:**
  - 1. Reconnect is detected by a successful request, not only by the browser's online flag.
  - 2. Flush runs oldest first, one item at a time, with a 200 ms gap.
  - 3. During a session the flush happens in the background and only the chip changes; no toast appears.
  - 4. After a session, one short line says how many items synced, once.
  - 5. A flush failure keeps the item queued and marks it as needing attention after three failures, without retrying forever.
  - 6. A conflict between a queued plan write back and a remote edit is resolved by adding the minutes and keeping the remote edit, with a note in the block history (AMB-1804).
  - 7. Flushing never reorders or rewrites session records already synced.
- **Data:** queue state, retry counts.
- **API and events:** events `offline.queue.flushed` with counts.
- **UI:** a chip state change and one summary line.
- **Repo placement:** offline queue module.
- **Dependencies:** AMB-2300.
- **Acceptance:**
  - [ ] Detection uses a real request.
  - [ ] No interruption during a session.
  - [ ] Three failure limit.
  - [ ] Conflict rule as stated.
- **Test plan:** handler (flush with a conflict and a failure), manual script (reconnect during a session).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/offline/reconnect.ts` holds reconnect detected by a successful request, oldest first flushing with a 200 ms gap, silence during a session and one line after it, the item kept on failure and flagged at the third, the plan conflict that adds the minutes and keeps the remote edit, and the rule that synced records are never rewritten; the flush loop is not built.
- **Arabic and RTL:** The summary line is translated; counts use locale digits.

### AMB-2302 Offline scenes and plan data

- **Parent / sub-features:** child of AMB-2300, children AMB-2302.1 (scenes), AMB-2302.2 (plan), AMB-2302.3 (staleness)
- **What it does:** Scenes and the day plan are cached so the ambient screen is fully usable offline, with visible ages when the data is old.
- **Rules and edge cases:**
  - 1. All scenes are cached locally, including their background images if under the cache budget.
  - 2. The day plan is cached for today and tomorrow, with the fetch time.
  - 3. Plan data older than 12 hours is shown with a small age note and is not used for suggestions (AMB-1803).
  - 4. A scene that references an image not in the cache falls back to the gradient and says so once.
  - 5. Editing a scene offline is allowed and syncs later, with the same conflict rule as layouts (DSG-1104).
  - 6. The cache is per device and never larger than 24 MB.
  - 7. Nothing about the plan is written offline except the session write back, which is queued.
- **Data:** scene cache, plan cache.
- **API and events:** none.
- **UI:** an age note on stale plan data.
- **Repo placement:** ambient scene module, plan cache.
- **Dependencies:** AMB-2300, AMB-1800.
- **Acceptance:**
  - [ ] All scenes cached.
  - [ ] 12 hour staleness rule.
  - [ ] Missing image falls back with a notice.
  - [ ] 24 MB cap.
- **Test plan:** unit (cache budget), manual script (open offline after a day).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/offline/cache.ts` holds the two cached plan days with their fetch time, the twelve hour staleness that keeps the age note and drops suggestions, the gradient fallback said once, the 24 MB budget, the queued scene edit and the rule that no other plan write happens offline; the cache itself is not built.
- **Arabic and RTL:** Age notes are translated; the fallback gradient uses the theme's tokens.

### AMB-2303 Offline rooms

- **Parent / sub-features:** child of AMB-2300, children AMB-2303.1 (leave), AMB-2303.2 (state), AMB-2303.3 (return)
- **What it does:** Losing the connection during a room session leaves the user's own session running and shows the room as disconnected, without pretending to be present.
- **Rules and edge cases:**
  - 1. After 10 seconds without a heartbeat the room is shown as disconnected with a plain message.
  - 2. The user's own session keeps running with their own scene and audio, because room audio cannot continue without the connection.
  - 3. Room audio falls back to the user's own last soundscape at the previous gain, with a fade.
  - 4. On reconnect the app asks once whether to rejoin the room, defaulting to rejoin if the room still exists.
  - 5. Rejoining does not reset the user's session or its elapsed time.
  - 6. A room that ended while the user was offline says so, and the user's session continues alone.
  - 7. The display of other participants is cleared on disconnect rather than showing stale names.
- **Data:** room connection state.
- **API and events:** room events unchanged.
- **UI:** a disconnected state with rejoin and stay alone.
- **Repo placement:** room client, session store.
- **Dependencies:** AMB-2300, AMB-1204.
- **Acceptance:**
  - [ ] 10 second detection.
  - [ ] Own session unaffected.
  - [ ] No stale participant list.
  - [ ] Rejoin keeps elapsed time.
- **Test plan:** manual script (drop the connection during a room), handler (rejoin a room that ended).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/offline/room-offline.ts` holds the ten second heartbeat timeout with a plain message, the own session that keeps running, the fallback to the last own soundscape at its gain, the single rejoin question defaulting to rejoin, elapsed time kept through a rejoin, the room ended offline note and the cleared participant list; the room client is not wired.
- **Arabic and RTL:** Messages are translated; the participant list mirrors.

### AMB-2304 What offline mode cannot do

- **Parent / sub-features:** child of AMB-2300, children AMB-2304.1 (limits), AMB-2304.2 (messages), AMB-2304.3 (expectations)
- **What it does:** States what does not work offline so the app never pretends, and every disabled action gives a reason instead of failing.
- **Rules and edge cases:**
  - 1. Not available offline: joining a room, handoff to another device (AMB-1406), scene import from a link, and theme changes that need a package fetch.
  - 2. Each of those actions is disabled offline with a one line reason, not hidden.
  - 3. No action attempts the network and fails after a click when the app already knows it is offline.
  - 4. The offline state is stated once per screen, not repeated per control.
  - 5. A disabled action becomes enabled automatically on reconnect without a reload.
  - 6. The app never claims a queued action is complete; queued is a distinct state from done.
  - 7. The list of unavailable actions is shown in the offline help text so a user can plan around it.
- **Data:** none new.
- **API and events:** none.
- **UI:** disabled actions with reasons and a help entry.
- **Repo placement:** ambient screen, help content.
- **Dependencies:** AMB-2300, AMB-1406.
- **Acceptance:**
  - [ ] Four actions listed as unavailable.
  - [ ] Disabled with reasons.
  - [ ] Enabled on reconnect automatically.
  - [ ] Queued never presented as done.
- **Test plan:** UI (each disabled action offline), manual script (reconnect and check enabling).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/offline/limits.ts` holds the four actions that need the network, each disabled with one line and never hidden, no attempt while offline, one statement per screen, automatic re-enable on reconnect, queued kept distinct from done and the help text that lists what is unavailable; the controls are not built.
- **Arabic and RTL:** Reasons and help text are translated; the help entry mirrors.

### AMB-2305 Time and clock problems offline

- **Parent / sub-features:** child of AMB-2300, children AMB-2305.1 (clock), AMB-2305.2 (timezone), AMB-2305.3 (honesty)
- **What it does:** Offline, the app relies on the device clock and says so when the clock looks wrong, rather than silently recording bad times.
- **Rules and edge cases:**
  - 1. Session timing uses a monotonic timer where available, so a clock change does not alter an elapsed time.
  - 2. If only the wall clock is available, a backwards jump is detected and the elapsed time is kept from the monotonic estimate.
  - 3. A time zone change while offline is recorded with the session, and the day boundary rule (AMB-1704) applies.
  - 4. A device clock more than 5 minutes off is detected on reconnect and the affected session is flagged as approximate in the record, not corrected.
  - 5. The app never rewrites recorded times to match the server.
  - 6. The flag is visible in the session record and in the stats breakdown, as a count, not a warning banner.
  - 7. No session is discarded because of a clock problem.
- **Data:** session times with a `clockApproximate` flag.
- **API and events:** none.
- **UI:** a small flag on affected sessions in the record list.
- **Repo placement:** session store, sync module.
- **Dependencies:** AMB-2300, AMB-1704.
- **Acceptance:**
  - [ ] Monotonic timing used where available.
  - [ ] Never rewrites times.
  - [ ] Approximate flag visible.
  - [ ] Nothing discarded.
- **Test plan:** unit (clock jump handling), manual script (change the device clock offline).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/offline/clock-problem.ts` holds the monotonic elapsed time, the estimate kept through a backwards jump, the five minute skew that flags a session approximate without correcting it, no rewrite of recorded times, no discarded session, the approximate count and the recorded zone change; the reconnect check is not wired.
- **Arabic and RTL:** Flags are translated; times use locale formats.

### AMB-2306 Offline banner and status honesty

- **Parent / sub-features:** child of AMB-2301, children AMB-2306.1 (status), AMB-2306.2 (wording), AMB-2306.3 (no nagging)
- **What it does:** The app states its connection status in plain words, once per screen, and never nags about being offline.
- **Rules and edge cases:**
  - 1. Status values: online, offline, reconnecting, and syncing with a count of pending items.
  - 2. The status line appears once per screen in a fixed position and is at most one line.
  - 3. Wording is plain: "offline, changes will sync" rather than "network error" or "connection lost".
  - 4. There is no toast on going offline during a session, no sound and no modal.
  - 5. A reconnect shows one line for 5 seconds, then the line disappears.
  - 6. The status line is hidden in shared space mode, where it would be noise for others.
  - 7. Nothing about connection status is ever sent to a server.
- **Data:** connection state.
- **API and events:** none.
- **UI:** a single status line.
- **Repo placement:** ambient screen, session store.
- **Dependencies:** AMB-2301, AMB-2200.
- **Acceptance:**
  - [ ] Four status values.
  - [ ] One line, plain words.
  - [ ] No modal, sound or toast on going offline.
  - [ ] Hidden in shared mode.
- **Test plan:** UI (each status), copy review, manual script (go offline mid session).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/offline/status-line.ts` holds the four states with their plain wording, the pending count, one line per screen hidden in shared space mode, no toast, sound or modal on a drop, the five second reconnect line and the rule that status never leaves the device; the status component is not built.
- **Arabic and RTL:** Wording is translated with the same plainness; the line mirrors.
