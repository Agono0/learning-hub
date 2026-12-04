/**
 * Slice S6-AL, section 6: the two lines a paused subscription states (SPA-001 rules 2 and 4), now
 * that `billing/pause.ts` is the one pause decision.
 *
 * Kept in its own lane file so the generated aggregators stay untouched until the section applies
 * them once: `node scripts/gen-lane-catalogs.mjs` picks this file up by name.
 */
export const en: Record<string, string> = {
  's6al.billing.pauseRetention': 'Your data keeps its usual retention schedule while paused.',
  's6al.billing.pauseReminder':
    '{count, plural, one {The billing contact is reminded # day before the resume, on {date}.} other {The billing contact is reminded # days before the resume, on {date}.}}',
}
