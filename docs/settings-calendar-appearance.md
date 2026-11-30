# Calendar, appearance, notification gate and scene sharing (L3 B)

Where each piece lives and the decisions behind it. Spec folders 08 (ambient focus) and 13 (settings and i18n).

## Time preferences (`packages/core/src/time-prefs/`)

- Days are keyed by a named IANA zone (`zone.ts`). Day bounds are built from wall-clock time, so a daylight change never makes a day 23 or 25 hours long in the key space. A skipped hour moves forward; an ambiguous hour picks the first.
- Week start and weekend default from `Intl.Locale#weekInfo`, and can be overridden (`week.ts`).
- Hijri variants use ICU (Umm al-Qura, civil, tabular). `hijriVariantFromLegacy` maps the old two-value setting; the new setting wins when both exist.
- Pauses (`pause.ts`): none in the past, at most 60 days, at most 24, no overlap. Stored in `streak_pauses` (migration 080).
- Feeds (`feeds.ts`): https or webcal only, no private hosts, no credentials in the address; failures back off up to a day. Stored in `calendar_feeds` (migration 081). The full address may hold a token, so views only ever carry `url_display`.
- Both tables are device-local (`sync.ts` SKIP_TABLES). Feeds must not leave the device. Pauses should sync once a merge rule exists; open decision.

## Settings

- 14 definitions in `settings/l3-definitions.ts`, appended to the registry. Rows in the web sections are generated from them.
- `AppearanceApplier` (mounted in AppShell) writes `data-lh-*` attributes and `--lh-*` properties on `<html>`. CSS at the end of `globals.css` reacts to them. A surface opts in to the reading width with `data-lh-editor-surface`; mounting it on the page editor is left to the PageWorkspace owner (shared hotspot).

## Notification gate (`notification-center/gate.ts`)

Order: master, do-not-disturb, channel switch, quiet hours, channel hours, cap. NTF-001 rule 1 lists quiet hours first; the shipped test pins the channel switch first so "you turned this channel off" is the reason when both apply. Kept.

- Channel hours only narrow the day. Time-sensitive skips only the cap, and no channel is flagged by default. Without OS permission an item falls back to in-app and is counted on its own counter. A snooze re-delivery counts once. One cap summary per day. Suppression history keeps 30 days.

## Scene sharing (`ambient/scene-codec.ts`, `import-review.ts`)

Export is a versioned envelope. Images attach only on request (2 MB cap, else a gradient from dominant colors); video is never embedded (poster kept); the share string refuses above 8 KB. Import review lists embeds, volume above the user's cap, motion under reduced motion, links and missing sounds. Nothing plays on import and the user's limits always win.

## Not done yet

Pauses and feeds UI plus their server handlers (the repo is ready); notification history page and snooze UI; ambient shared timer rules (AMB-802/803); study defaults SET-029..038. Spec boxes are not ticked for anything not run in a browser.

## Follow-up 4: snooze, feed refresh, shared timer, study defaults

- **Snooze (NTF-009, migration 079).** `notification_snoozes` holds one row per snoozed item (device only, not synced). `POST /api/notifications/snooze` works out the return time from a preset in the caller's zone (`snoozeUntil`; "tomorrow morning" lands on the end of quiet hours, else 08:00) and refuses time-sensitive channels. `PATCH` marks a snooze returned and `DELETE` cancels one. `SnoozeRunner` (mounted in the app shell) checks once a minute and when the tab becomes visible, marks a due item returned first, then delivers it through the normal local notification path, so it comes back once. The notification center shows 1 hour / 3 hours / tomorrow morning on delivered items and a list of waiting snoozes with cancel.
- **Feed refresh (CAL-006).** `POST /api/calendar-feeds/refresh` fetches one feed through `boundedFetchText`, the same outbound path as calendar import. On a Node server the request uses the connect-time pinned fetch: the host name is resolved by our own lookup, every answer must be public (IPv4 private, loopback, link-local, CGNAT, IPv6 loopback, unique-local, link-local, mapped and NAT64 forms are all refused, and a mixed answer is refused whole), and the socket is opened to that exact validated address, so a rebind between check and connect cannot change the target. Every redirect hop (max 3) is re-checked and pinned the same way. The body is capped at 5 MB while streaming (an oversized feed fails with `too-large`, it is not truncated) and the request has a 15 s deadline. If the pin was never registered the fetch fails closed. The response carries counts and the features not imported, never the address. Failures record a short code and feed the existing backoff. Native (Tauri) worker: the platform HTTP bridge cannot check the address a socket connects to, so refreshing a feed there is deliberately unavailable and fails with `unavailable` (adding, listing and removing feeds still work). Other bounded fetches keep the bridge; the feed events layer is not built, nothing from a feed is stored.
- **Shared timer and presence (AMB-802/803).** `ambient/shared-timer.ts` holds the pure rules: handle choice, 10 s update gap, 60 s drop expiry, host-only or anyone permission for start and pause, pause remainder, automatic end, offset from the shortest round trip, jump above 2 s, personal presence after leaving, 10 minute empty-room close. `SharedTimerChip` renders the room's block on the Online page and lets a person leave or follow the room timer. The worker still uses its own `timer_toggle` and has no host or pause fields yet, so the permission, pause and offset rules are tested in core but not enforced server-side.
- **Study defaults (SET-029, 030, 031, 033, 035, 038).** Eight registry entries plus a section in Settings. Out-of-range stored values fall back to the default (the registry's rule) rather than clamping. SET-032 is `audio.autoplay-cards`, SET-034 stays the existing haptics toggle, SET-036/037 are the calendar date and time format settings. The queue builder, the shortcut layer, telemetry and the backup nudge do not read the new keys yet; `effectiveNewCardLimit`, `queueNotice` and `backupReminderDue` are ready for them.
