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
