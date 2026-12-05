# Shared edits for S6-AL (listed, not made)

Base: origin/feat/section-6-product-areas at fbe5cf7f1 (newer than 2d221a15).

## Lane registry (generated aggregators)

Run `node scripts/gen-lane-catalogs.mjs` once for the new lane pair, which adds to
`packages/core/src/i18n/catalogs/lanes/files.ts`, `en-lanes.ts`, `ar-lanes.ts`:

- `import { en as en_s6al_pause_notes } from './s6al-pause-notes'`
- `import { ar as ar_s6al_pause_notes } from './s6al-pause-notes.ar'`
- `'s6al-pause-notes': { en: en_s6al_pause_notes, ar: ar_s6al_pause_notes },`
  Keys: `s6al.billing.pauseRetention`, `s6al.billing.pauseReminder` (plural, ar has all six categories).

## Baselines

- `scripts/i18n-keys-baseline.json` / `i18n-keys-used-baseline.json`: the two keys above are used by
  `SubscriptionSection.tsx`; add them if the checks list them.
- `scripts/module-callers-baseline.json`: no row added. `pause-subscription.ts` is still read by the billing route
  (`pauseOffer`); `failedResumeEffect` and `resumeReminderDue` have only test readers, as before.

## Wiring backlog rows

- SUB-1 provider pause: `billing/pause.ts` takes `providerMaxPauseDays` and `now`, and `providerProrates`, but the route
  passes none of them because no provider adapter exists (`PROVIDER_SUPPORTS_PAUSE` is a constant). Wire them when the
  provider read exists, and state the proration on the early-resume screen then.
- SUB-1: `resumeReminderDue` and `failedResumeEffect` have no runtime reader (reminder job, failed-resume payment path).
- SET-1/SET-2: ProfilesPanel is covered; the two-device and restore cases in `settings-state-shell.test.tsx` were not opened.
- ONB-1: LMS-080 to 082 are marked not building; nothing to wire.
- Status doc: the "Migration 675 is unused" line was kept (no 675 file exists).
