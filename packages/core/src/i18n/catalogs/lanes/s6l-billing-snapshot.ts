/**
 * Slice S6-L, section 6: the workspace subscription row (SUB-1) and the cleaned source a capture
 * keeps (SNAP-1).
 *
 * Kept in its own lane file so the generated aggregators stay untouched until the section applies
 * them once: `node scripts/gen-lane-catalogs.mjs` picks this file up by name.
 */
export const en: Record<string, string> = {
  // ── The subscription (SUB-1) ──────────────────────────────────────────────
  's6l.billing.sectionTitle': 'Subscription',
  's6l.billing.renewsOn': 'Renews on {date}',
  's6l.billing.endsOn': 'Ends on {date}, and does not renew',
  's6l.billing.pausedUntil': 'Paused until {date}',
  's6l.billing.trialEndsOn': 'Trial ends on {date}',
  's6l.billing.endedOn': 'Ended on {date}',
  's6l.billing.noRenewal': 'No paid period is open, so nothing will be charged.',
  's6l.billing.daysLeft':
    '{count, plural, zero {The next charge is today} one {The next charge is tomorrow} other {The next charge is in # days}}',
  's6l.billing.periodEnd': 'This period ends on {date}.',
  's6l.billing.cancel': 'Cancel renewal',
  's6l.billing.uncancel': 'Keep renewing',
  's6l.billing.pause': 'Pause',
  's6l.billing.resume': 'Resume now',
  's6l.billing.pauseOnePeriod': 'Pause for one period',
  's6l.billing.pauseTwoPeriods': 'Pause for two periods',
  's6l.billing.pauseThreePeriods': 'Pause for three periods',
  's6l.billing.pauseNote':
    'Reading and exporting never stop while paused. Paid-only writing stops, and so does anything that costs money.',
  's6l.billing.cancelConfirm':
    'Cancelling stops renewal at the end of this period. Nothing is deleted, and you keep reading and exporting.',
  's6l.billing.stepUp': 'Prove it is you before this changes your subscription.',
  's6l.billing.refused': 'That change was not made: {reason}',
  's6l.billing.loadFailed': 'The subscription could not be loaded.',
  's6l.billing.noticeTitle': 'Subscription dates',
  's6l.billing.noticeRenewal': 'Your subscription renews on {date}.',
  's6l.billing.noticeTrialMidway': 'Your trial is halfway: it ends on {date}.',
  's6l.billing.noticeTrialEnding': 'Your trial ends on {date}.',
  's6l.billing.noticeResume': 'Your paused workspace resumes on {date}.',
  's6l.billing.noticeEnded': 'Your subscription ended on {date}.',
  'notifications.channel.billing_renewal.title': 'Subscription dates',
  'notifications.channel.billing_renewal.description':
    'The renewal date before a charge, the two trial reminders, the resume after a pause and the end of a cancelled period.',
  'notifications.channel.billing_renewal.maxFrequency':
    'One reminder per renewal, two mails per trial, one notice per pause.',
  'notifications.channel.billing_renewal.offConsequence':
    'You would only learn about a charge from your own records.',

  // ── The kept cleaned source (SNAP-1) ─────────────────────────────────────
  's6l.snapshot.settingTitle': 'Keep the cleaned source of a captured page',
  's6l.snapshot.settingExplainer':
    'When a captured page is converted, the cleaned page is kept on this device for thirty days, so you can open the original or convert it again. It is never uploaded and it is deleted automatically at thirty days. You can delete it sooner, here.',
  's6l.snapshot.switchOn': 'On: the cleaned source is kept for thirty days.',
  's6l.snapshot.switchOff': 'Off: nothing is kept.',
  's6l.snapshot.retentionLine': 'Deleted automatically thirty days after it was kept.',
  's6l.snapshot.none': 'No cleaned source is kept on this device.',
  's6l.snapshot.count':
    '{count, plural, zero {No cleaned source is kept} one {# cleaned source is kept} other {# cleaned sources are kept}}',
  's6l.snapshot.daysLeft':
    '{count, plural, zero {Deleted today} one {Deleted tomorrow} other {Deleted in # days}}',
  's6l.snapshot.kept': 'The cleaned source is kept.',
  's6l.snapshot.keptDaysLeft':
    '{count, plural, zero {The cleaned source is kept and deleted today} one {The cleaned source is kept and deleted tomorrow} other {The cleaned source is kept and deleted in # days}}',
  's6l.snapshot.notKeptOff': 'No cleaned source is kept: keeping it is off for this workspace.',
  's6l.snapshot.notKeptClean': 'Nothing was kept: the page converted without losing anything.',
  's6l.snapshot.notKeptGone': 'The cleaned source is no longer kept.',
  's6l.snapshot.openSource': 'Open the stored source',
  's6l.snapshot.deleteNow': 'Delete it now',
  's6l.snapshot.deleted': 'The cleaned source was deleted.',
  's6l.snapshot.deleteFailed': 'The cleaned source could not be deleted.',
  's6l.snapshot.totalBytes': 'Stored on this device: {size}',
}
