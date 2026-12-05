# 21.6 Profiles, handles and privacy defaults

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Prefix `SOC`, range 6xx. The repo has no profile table for social surfaces; the room and community schemas carry an alias and a verification flag, and those are the only social identity fields that exist (`packages/core/src/online/index.ts`). Everything else here is new, and every default is chosen to show less, not more.

### SOC-601 Handle and display name

- **Parent / sub-features:** area 21 profiles. Children SOC-602 (visibility), SOC-606 (changes).
- **What it does:** A person has a handle that is unique and used in leagues, rooms and the library, and a display name that can differ and is shown in groups. The real name is never required and never shown by default.
- **Rules and edge cases:**
  - 1. A handle is 3 to 30 characters from letters, digits, underscore and hyphen, compared case-insensitively, so `Ag` and `ag` cannot both exist.
  - 2. The display name is 1 to 50 characters and may contain spaces and Arabic. It is not unique.
  - 3. The handle is the only identity used in a league table, a room roster and a library item, matching the alias field the room schema already has.
  - 4. A handle is never derived from an email address or a phone number.
  - 5. Reserved prefixes are refused: anything starting with a role word, a support word or the app name, so nobody can look official.
  - 6. A new account gets a generated handle it can change once in the first 7 days, after which changes are rate limited (SOC-606).
  - 7. A display name is filtered by the same word list as room messages, and a refused name asks for another without accusing the person.
  - 8. The handle appears in exports and in shared items, so the profile screen says that before the handle is chosen.
- **Data:** `profiles` (`new`): userId, handle, handleLower, displayName, avatarEmoji, createdAt, handleChangedAt. Unique index on `handleLower`.
- **API and events:** `POST /api/profile`, `PATCH /api/profile`. Events: profile.created, handle.changed.
- **UI:** first-run handle step with a live availability check, and a profile edit form.
- **Repo placement:** `packages/core/src/social/profile.ts` (`new`), handler under `apps/web/src/server/handlers/profile` (`new`).
- **Dependencies:** SOC-602, SOC-606, ARB-001.
- **Acceptance:**
  - [ ] Two handles differing only in case cannot both exist.
  - [ ] A reserved prefix is refused with the reason.
  - [ ] No handle is generated from an email or phone.
  - [ ] A refused display name asks for another without a warning tone.
- **Test plan:** db test for the unique lower-case index; handler tests for reserved prefixes and display names; UI test for the availability check.
- **Sources:** our design; the alias field in `studyRoomParticipantSchema` is verified and is the model for handle use.
- **Baseline:** `[~]` an alias exists per room participant and an author string per library item; there is no profile table.
- **Arabic and RTL:** Handles are LTR and render inside a `bdi` so they do not disturb Arabic text. Display names render with `dir=auto`.

### SOC-602 Profile visibility, field by field

- **Parent / sub-features:** SOC-601. Children SOC-603.
- **What it does:** Each profile field has its own visibility: private, visible to groups, or public. The default for every field is private, and the screen shows exactly what a stranger sees.
- **Rules and edge cases:**
  - 1. Fields are handle (always public where the person appears), display name, avatar, short bio, languages, subjects studied, and badges.
  - 2. Defaults are private for bio, subjects studied and badges; groups for display name and avatar; public only for the handle, because it appears in shared tables.
  - 3. A preview shows the profile as a stranger, as a group member and as the owner, side by side.
  - 4. Changing a field to public takes effect on the next request, and the screen states that it cannot be unseen.
  - 5. A private field is absent from the API response, not merely hidden in the client.
  - 6. A person can hide their profile entirely, which still leaves their handle in league tables with no link to a profile page.
  - 7. A minor's profile defaults to the strictest setting and the bio field is not offered (SOC-407).
  - 8. Badges are never public by default, because a badge reveals study behaviour.
- **Data:** `profile_visibility` (`new`): userId, field, level.
- **API and events:** `PATCH /api/profile/visibility`. Events: visibility.changed.
- **UI:** visibility matrix on the profile settings page and a three-way preview.
- **Repo placement:** `packages/core/src/social/visibility.ts` (`new`), handler under `apps/web/src/server/handlers/profile` (`new`).
- **Dependencies:** SOC-601, SOC-407, area 11 privacy.
- **Acceptance:**
  - [ ] A private field is absent from the response, not hidden by CSS.
  - [ ] Every field defaults to private or groups, never public except the handle.
  - [ ] The preview shows the three views.
  - [ ] A minor's profile has no bio field.
- **Test plan:** handler tests asserting absent keys; UI test for the preview; a test that the default matrix matches the stated list.
- **Sources:** our design.
- **Baseline:** `[ ]` no profile and no visibility model.
- **Arabic and RTL:** The matrix mirrors; level names are translated; the preview keeps both directions available so an owner can check their profile in either.

### SOC-603 Who can see your study activity

- **Parent / sub-features:** SOC-602, SOC-108.
- **What it does:** Study activity is private by default. A person can share a weekly total with a group, or a streak with a room, and each share is a separate choice with a stated audience and an expiry.
- **Rules and edge cases:**
  - 1. Nothing about study activity is visible to another person unless shared, including minutes, reviews, cards, decks and grades.
  - 2. Shareable figures are weekly minutes, weekly reviews and current streak. Card content is never shareable.
  - 3. A share names one audience: a group or a room, never everyone.
  - 4. A share expires after the week it was made for, or at a stated date, whichever is first.
  - 5. Revoking a share hides it on the next request.
  - 6. A group goal (SOC-108) counts contributions from members who opted in, and an opted-out member's figures are absent, not zero.
  - 7. A league share is separate and is covered by the league's own scoring, which the person opts into by joining (SOC-201).
  - 8. The screen lists every active share with its audience and expiry, in one place.
- **Data:** `activity_shares` (`new`): id, userId, audienceKind, audienceId, figure, expiresAt, revokedAt.
- **API and events:** `POST /api/activity-shares`, `DELETE /api/activity-shares/:id`. Events: share.created, share.revoked.
- **UI:** a shares panel in profile settings and a compact figure on the group page where a share exists.
- **Repo placement:** `packages/core/src/social/activity-shares.ts` (`new`).
- **Dependencies:** SOC-602, SOC-108, PLN-113.
- **Acceptance:**
  - [ ] No activity figure appears to another person without a share row.
  - [ ] A share names exactly one audience.
  - [ ] A share expires with its week.
  - [ ] An opted-out member's contribution is absent, not zero.
- **Test plan:** handler tests for absent figures and expiry; UI test for the shares list; a query review of the group page.
- **Sources:** our design. The default of private follows the product rule that nothing about study is shared unless chosen.
- **Baseline:** `[ ]` no activity sharing.
- **Arabic and RTL:** Figures use locale digits; the audience name renders with `dir=auto`; the expiry uses the viewer's date format.

### SOC-604 Appearing in rooms, leagues and the library

- **Parent / sub-features:** SOC-602.
- **What it does:** Joining a room, a league or publishing an item is itself a disclosure, so each surface states what becomes visible before the person joins, in one sentence, and the choice is remembered per surface.
- **Rules and edge cases:**
  - 1. Joining a room makes the alias, avatar and presence status visible to that room only.
  - 2. Joining a league makes the handle and points visible in the league table, and the table is visible to every member.
  - 3. Publishing an item makes the author handle and the item visible to anyone who can reach the library.
  - 4. Each surface shows the sentence once before the first join, and never again unless the rules change.
  - 5. Leaving a surface removes the person from it on the next request, and past league points stay in the archived table (SOC-204).
  - 6. A person can join a room as a guest with no alias history, and the room then shows a generated alias.
  - 7. The library never shows a downloader's identity, only counts.
  - 8. A blocked person does not see the other's presence in a shared room (SOC-502).
- **Data:** no new table; uses the existing surfaces.
- **API and events:** none new.
- **UI:** a one-sentence notice on each join action, with a link to the visibility settings.
- **Repo placement:** copy and the join handlers; the room join path is in `apps/web/src/server/handlers/online` (exists).
- **Dependencies:** SOC-301, SOC-201, SOC-306, SOC-602.
- **Acceptance:**
  - [ ] The notice appears before the first join on each surface.
  - [ ] Leaving removes presence on the next request.
  - [ ] A generated alias is shown for a guest with no history.
  - [ ] A blocked person's presence is hidden in a shared room.
- **Test plan:** UI tests for the three notices; handler test for leaving; a check of the blocked path.
- **Sources:** our design.
- **Baseline:** `[ ]` no notices.
- **Arabic and RTL:** The notice is a translated sentence, not assembled fragments; generated aliases use a neutral word list.

### SOC-605 Deleting an account and what remains

- **Parent / sub-features:** area 21 profiles.
- **What it does:** Deleting an account removes the person's content and identity, keeps the minimum needed for other people's records, and says exactly what stays before the delete runs.
- **Rules and edge cases:**
  - 1. The delete screen lists what is removed and what stays, with counts, before the confirmation.
  - 2. Removed: profile, tutor profile, messages, questions and answers, library items, group memberships, shares, blocks.
  - 3. Kept with the identity reduced to a handle: league tables in archived seasons, session records for a tutoring counterpart, and moderation log rows.
  - 4. Kept without any identity: aggregate counts such as a library item download count, and anonymous study statistics already counted in a group goal.
  - 5. A league table row keeps the handle and the points, because removing it would change other people's results. The row is marked as a former member.
  - 6. Deletion is a queued job that completes within 30 days (`proposal`) and the account is unusable immediately.
  - 7. A deleted handle is not reusable for 90 days (`proposal`), so a new account cannot inherit someone's reputation or conflicts.
  - 8. Export before delete is offered in the same flow, and the export is produced by the existing export path.
- **Data:** `account_deletions` (`new`): userId, requestedAt, completedAt, keptCounts JSON.
- **API and events:** `POST /api/account/delete`, `GET /api/account/deletion`. Events: account.deletion-requested, account.deletion-completed.
- **UI:** a two-step delete screen with the two lists and an export action.
- **Repo placement:** `packages/core/src/account/deletion.ts` (`new`), job in `apps/worker/src` (`new`).
- **Dependencies:** SOC-601, SOC-306, SOC-403, area 15 export.
- **Acceptance:**
  - [ ] The delete screen shows both lists with counts.
  - [ ] The account is unusable immediately and the job finishes within the stated window.
  - [ ] A league row survives with the handle and is marked as a former member.
  - [ ] A deleted handle cannot be reused for 90 days.
- **Test plan:** a full delete on a seeded account, then a query per surface confirming the stated outcome; handler test for the handle reservation.
- **Sources:** our design.
- **Baseline:** `[ ]` no deletion flow.
- **Arabic and RTL:** Both lists render with `dir=auto` per item; counts use locale digits.

### SOC-606 Changing a handle, and impersonation

- **Parent / sub-features:** SOC-601, SOC-505.
- **What it does:** A handle can be changed, but not often, and a change is recorded so an old reference still resolves to the same person. A profile that imitates another person can be reported and the handle can be reclaimed.
- **Rules and edge cases:**
  - 1. One free change in the first 7 days, then one change per 90 days (`proposal`).
  - 2. An old handle is kept as an alias for 180 days (`proposal`), so a shared link or an old league table still resolves.
  - 3. The alias is not shown on the profile; it only resolves lookups and links.
  - 4. An impersonation report is a report reason (SOC-501) and a senior moderator can reserve a handle and ask for a change.
  - 5. A reserved handle belongs to the person it protects and cannot be taken by anyone else while reserved.
  - 6. A handle change writes a log row (SOC-506) with the old and new value.
  - 7. A change during a suspension is refused, so a suspended account cannot shed its history.
  - 8. A changed handle keeps every league point, library item and answer. Nothing is transferred because nothing is duplicated.
- **Data:** `handle_history` (`new`): userId, handle, fromAt, toAt. `reserved_handles` (`new`): handle, reservedFor, at.
- **API and events:** `PATCH /api/profile/handle`, `POST /api/moderation/reserve-handle`. Events: handle.changed, handle.reserved.
- **UI:** handle field with the next change date shown, and a resolution note when an old handle is used.
- **Repo placement:** `packages/core/src/social/handles.ts` (`new`), handler under `apps/web/src/server/handlers/profile` (`new`).
- **Dependencies:** SOC-601, SOC-501, SOC-506.
- **Acceptance:**
  - [ ] A second change inside 90 days is refused with the next date.
  - [ ] An old handle resolves for 180 days and then does not.
  - [ ] A suspended account cannot change its handle.
  - [ ] A reserved handle cannot be taken by another person.
- **Test plan:** handler tests at the rate limit and the alias window; a test that a change keeps league points; UI test for the next-date line.
- **Sources:** our design.
- **Baseline:** `[ ]` no handle history.
- **Arabic and RTL:** Old and new handles stay LTR in the log; the resolution note is a translated sentence.
