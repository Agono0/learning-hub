# 08.36 Ambient focus: focusing alongside one other person

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-pairing-claims.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `apps/web/app/focus/page.tsx` and `apps/worker/src/study-room.ts`. Everything below is our design unless a Sources line says otherwise. This is the two person case, not a room; the room rules stay in the room entries.

### AMB-3400 A pairing for two people

- **Parent / sub-features:** child of AMB-800, children AMB-3400.1 (invite), AMB-3400.2 (state), AMB-3400.3 (limits)
- **What it does:** Lets two people run a session side by side, sharing only that a session is running and when it ends.
- **Rules and edge cases:**
  - 1. A pairing is created by one person sending an invite, and it exists only while both are in a session.
  - 2. Both people must confirm on their own device before the pairing starts (AMB-2703 rule 5).
  - 3. The shared state is: session running, session ended, and the planned end time. Nothing else.
  - 4. A pairing holds at most two people; a third invite is refused with the reason.
  - 5. Ending a session ends the pairing for both, and the other person is told once that it ended.
  - 6. A pairing never creates a room, a channel or a group, and leaves no record beyond each person's own session record.
  - 7. Either person can leave the pairing at any time, and leaving is one action with no confirmation.
- **Data:** pairing record with two members and shared state.
- **API and events:** pairing started, ended.
- **UI:** a pairing panel showing the other person and the shared end time.
- **Repo placement:** focus page, pairing service.
- **Dependencies:** AMB-800, AMB-2703.
- **Acceptance:**
  - [ ] Two people maximum.
  - [ ] Both confirm on their own device.
  - [ ] Only running state and end time shared.
  - [ ] No room or group created.
- **Test plan:** manual script (two devices), payload inspection (only shared fields), unit (third invite refused).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/partner/pairing.ts` holds the invite that creates a two person pairing, the confirmation on each device before it starts, the shared state of running, ended and the planned end, the refusal of a third person with its reason, the end that tells the other person once, no room, channel or shared record, and leaving in one action; `apps/worker/src/study-room.ts` still holds rooms; the pairing panel is not built.
- **Arabic and RTL:** The panel is translated and mirrored; names keep their own direction.

### AMB-3401 What each person keeps private

- **Parent / sub-features:** child of AMB-3400, children AMB-3401.1 (private), AMB-3401.2 (no leak), AMB-3401.3 (limits)
- **What it does:** Names exactly what a pairing never shares, so a co focus session cannot become surveillance.
- **Rules and edge cases:**
  - 1. A pairing never shares scene, soundscape, volume, break settings, notes, reflections or the session subject.
  - 2. It never shares whether a person paused, took a break, muted or looked away.
  - 3. It never shares a person's time zone, local time or device.
  - 4. The other person sees only running or ended, and the planned end time.
  - 5. A person's session record is never readable by the other person.
  - 6. Nothing about a pairing appears in a third person's view, and there is no directory of pairings.
  - 7. A test asserts the pairing payload contains only the three shared fields.
- **Data:** none beyond the shared fields.
- **API and events:** none.
- **UI:** a one line note in the pairing panel listing what is not shared.
- **Repo placement:** pairing service.
- **Dependencies:** AMB-3400.
- **Acceptance:**
  - [ ] Subject, notes and settings never shared.
  - [ ] No pause or break visibility.
  - [ ] No time zone or device.
  - [ ] Payload test enforces three fields.
- **Test plan:** unit (payload test), review (no other read path), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/partner/privacy.ts` holds the three field payload, the list of what never crosses (scene, sound, volume, breaks, notes, reflections, subject, pause, break, mute, looking away), the time zone, local time and device that stay private, the running or ended state as all the other person sees, no record access and no directory; the transport is not built.
- **Arabic and RTL:** The note is translated; no field names are exposed that would reveal more.

### AMB-3402 Starting together and starting late

- **Parent / sub-features:** child of AMB-3400, children AMB-3402.1 (sync), AMB-3402.2 (late), AMB-3402.3 (limits)
- **What it does:** Handles the ordinary case where two people cannot press start at the same second, without either losing time or being pushed.
- **Rules and edge cases:**
  - 1. A pairing start is synchronised to the second when both are ready, with a 3 second count rendered per device in its own language.
  - 2. A person who joins late starts their own session at their own moment, and the shared end time is not changed for them.
  - 3. The shared end time belongs to the earlier starter and is shown as the pairing's planned end.
  - 4. A person whose session ends earlier than the shared end time shows as ended, and the other person is told once.
  - 5. Neither person's session length is changed by the pairing, ever.
  - 6. A pairing with a person who never confirms expires after 5 minutes and is not retried automatically.
  - 7. A person can start a pairing session with a countdown of their own (AMB-2701) and the sync still lands on the shared second.
- **Data:** start times, planned end, confirmation state.
- **API and events:** pairing started.
- **UI:** a ready state, a shared count and a planned end line.
- **Repo placement:** pairing service, focus page.
- **Dependencies:** AMB-3400, AMB-2701.
- **Acceptance:**
  - [ ] Sync to the second.
  - [ ] Late starter keeps their own start.
  - [ ] Session lengths never changed by pairing.
  - [ ] Unconfirmed pairing expires in 5 minutes.
- **Test plan:** manual script (late join), unit (expiry), review (no length mutation).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/partner/timing.ts` holds the three second shared count, the late joiner's own moment, the shared end from the earlier starter, the ended state at the shared end with one notice, the rule that no length changes, the five minute invite expiry and a person's own countdown landing on the shared second; the sync is not built.
- **Arabic and RTL:** The count is rendered per device in its language; the end time uses locale format.

### AMB-3403 When one person ends early

- **Parent / sub-features:** child of AMB-3400, children AMB-3403.1 (end), AMB-3403.2 (tone), AMB-3403.3 (limits)
- **What it does:** Keeps an early end quiet and free of judgement, so the pairing never becomes a reason to keep going past what someone wanted.
- **Rules and edge cases:**
  - 1. When one person ends, the other is told once, in one line, that the pairing ended, with no reason.
  - 2. The remaining person's session continues unchanged, including breaks and records.
  - 3. No copy suggests the person who ended early stopped early, gave up or left.
  - 4. No count of how long the other person stayed is shown to either person.
  - 5. The ended pairing leaves no shared record; each person's own session record is unaffected.
  - 6. A person cannot ask the app why the other ended, and the app never offers to.
  - 7. Ending a pairing early is never mentioned in any notification outside the pairing panel.
- **Data:** none beyond the shared state.
- **API and events:** pairing ended.
- **UI:** one line in the pairing panel.
- **Repo placement:** pairing service, focus page.
- **Dependencies:** AMB-3400.
- **Acceptance:**
  - [ ] One line, no reason.
  - [ ] Remaining session unchanged.
  - [ ] No judgement wording.
  - [ ] No duration comparison.
- **Test plan:** manual script (end from one device), copy review, payload inspection.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/partner/early-end.ts` holds the one line notice with no reason, the remaining session untouched, the prohibited blaming copy, no duration shown, no shared record, no question about why and nothing outside the panel; the panel is not built.
- **Arabic and RTL:** The line is translated with the same neutrality; no judgement is added in translation.

### AMB-3404 Pairing with a person who is not in your workspace

- **Parent / sub-features:** child of AMB-3400, children AMB-3404.1 (allowed), AMB-3404.2 (identity), AMB-3404.3 (limits)
- **What it does:** Decides whether a pairing can cross a workspace boundary, and what each person sees of the other if it does.
- **Rules and edge cases:**
  - 1. A pairing is available only between people who can already see each other in a shared workspace; there is no pairing by raw address.
  - 2. The invite names the person as they appear in the workspace, with no additional profile information.
  - 3. A pairing never reveals the other person's workspace name, role or any page.
  - 4. If one person loses access to the shared workspace, the pairing ends at the next session boundary and is not renewed.
  - 5. A pairing cannot be created from a guest link or from a public view.
  - 6. No pairing is possible with a person outside the workspace, and the invite list does not offer one.
  - 7. A test asserts the pairing service resolves members through workspace membership, not through a stored address list.
- **Data:** member reference from workspace membership.
- **API and events:** none.
- **UI:** an invite list of workspace members only.
- **Repo placement:** pairing service.
- **Dependencies:** AMB-3400, DSG-2000.
- **Acceptance:**
  - [ ] Workspace membership required.
  - [ ] No extra profile information.
  - [ ] No pairing from a guest link.
  - [ ] Service resolves through membership.
- **Test plan:** permission test (invite list), unit (membership resolution), integration (lost access).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/partner/membership.ts` holds pairing only inside a shared workspace, no raw address and no guest link, the invite that names the person as the workspace does, nothing revealed about the other workspace, the end at the next session boundary when access is lost and membership resolved through the workspace; the invite list is not built.
- **Arabic and RTL:** Invite list mirrors; names keep their own direction.

### AMB-3405 What a pairing never claims

- **Parent / sub-features:** child of AMB-3400, children AMB-3405.1 (no pressure), AMB-3405.2 (wording), AMB-3405.3 (review)
- **What it does:** Keeps the pairing from becoming an accountability device, with no streaks, no shared goals and no report to the other person.
- **Rules and edge cases:**
  - 1. No copy says a pairing keeps you accountable, helps you stay on task or makes you more likely to finish.
  - 2. There are no shared goals, no joint streak and no weekly summary sent to either person.
  - 3. Neither person can see the other's history of sessions, today or ever.
  - 4. No reminder is sent to one person about the other's session, planned or running.
  - 5. The app never compares the two session lengths anywhere, including in the pairing panel.
  - 6. Wording is checked by the prohibited terms test used for the other statements in this folder.
  - 7. A test asserts the pairing service exposes no history endpoint.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in the pairing panel help.
- **Repo placement:** pairing service, strings file.
- **Dependencies:** AMB-3400.
- **Acceptance:**
  - [ ] No accountability claim.
  - [ ] No shared goals or streaks.
  - [ ] No history visibility.
  - [ ] No history endpoint.
- **Test plan:** copy review, unit (endpoint test), review (no comparison path).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/partner/claims.ts` holds the prohibited accountability copy, no shared goal, joint streak or weekly summary, no history of the other person, no reminder about them, no comparison of lengths and no history endpoint; the panel copy is not written.
- **Arabic and RTL:** The sentence is translated with the same limits; no pressure wording is added.

### AMB-3406 Pairing and a shared device

- **Parent / sub-features:** child of AMB-3400, children AMB-3406.1 (visibility), AMB-3406.2 (sign out), AMB-3406.3 (limits)
- **What it does:** Keeps a pairing off a device other people use, so an invite or a running pairing is not left on a shared screen.
- **Rules and edge cases:**
  - 1. On a device marked shared (AMB-2605), pairing invites and pairing panels are hidden until a person signs in.
  - 2. A pairing never renders the other person's name on a shared display or in a public space mode.
  - 3. Signing out on a shared device ends any pairing running there and leaves no shared state on the device.
  - 4. A person signed out on a shared device cannot start or accept a pairing.
  - 5. A pairing panel on a shared device shows only running or ended, with no name, if it shows anything at all.
  - 6. No pairing invite is delivered as a notification on a shared device (AMB-3201 rules apply).
  - 7. A test asserts the shared device start screen reads no pairing state.
- **Data:** per device pairing visibility.
- **API and events:** none.
- **UI:** none beyond hiding pairing surfaces.
- **Repo placement:** pairing service, device settings.
- **Dependencies:** AMB-3400, AMB-2605.
- **Acceptance:**
  - [ ] Hidden on a shared device until sign in.
  - [ ] No name on a shared display.
  - [ ] Sign out ends the pairing.
  - [ ] No invite notifications on shared devices.
- **Test plan:** manual script (shared device with an active pairing), unit (sign out path).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/partner/shared-device.ts` holds pairing hidden and unstartable before sign in, no name on a shared display or in public space mode, the sign out that ends a running pairing and leaves no state, the panel that shows only the state, no invite notification and a start screen that reads no pairing state; the shared device switch is not wired.
- **Arabic and RTL:** No text is added on shared surfaces; any translated label is used only after sign in.
