/**
 * Message keys owned by lane bil-documents: the invoice document, its archive and delivery wording
 * (B2), and the usage and limits section of /billing (B6). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'billing.documents.refusal.no-lines':
    'Invoice {number} has no stored lines, so it cannot be printed.',
  'billing.documents.refusal.inconsistent':
    'Invoice {number} is inconsistent: its stored net and tax do not add up to its stored total. It was not printed.',
  'billing.documents.refusal.lines-disagree':
    'Invoice {number} is inconsistent: its stored lines do not add up to its stored net. It was not printed.',
  'billing.documents.delivery.by-hand':
    'No mail is sent from here. Download the invoice and send it yourself.',
  'billing.documents.mail-note':
    'There is no mail sender in this build, so nothing here says an invoice was delivered.',
  'billing.documents.download': 'Download',
  'billing.documents.download.aria': 'Download invoice {number}',
  'billing.documents.download.failed': 'The invoice could not be downloaded: {reason}',
  'billing.documents.download.failedReason': 'The file never reached your device.',
  'billing.documents.archive.title': 'Download all invoices',
  'billing.documents.archive.hint':
    'One zip of the invoice documents issued in the period, voided and corrected ones included and marked. If one cannot be printed, none is downloaded.',
  'billing.documents.archive.download': 'Download {period}',
  'billing.documents.archive.failed': 'The archive could not be downloaded: {reason}',
  'billing.usage.title': 'Usage and limits',
  'billing.usage.subtitle':
    'What this plan allows and how much has been used. The figures come from the same meters the limits are enforced on.',
  'billing.usage.loading': 'Loading usage.',
  'billing.usage.error': 'Usage could not be loaded.',
  'billing.usage.retry': 'Try again',
  'billing.usage.empty': 'No meters apply to this plan.',
  'billing.usage.meter.ai_requests_monthly': 'AI requests this month',
  'billing.usage.meter.hosted_storage_bytes': 'Hosted storage',
  'billing.usage.meter.published_pages': 'Published pages',
  'billing.usage.meter.automation_runs_monthly': 'Automation runs this month',
  'billing.usage.meter.workspace_seats': 'Workspace seats',
  'billing.usage.state.not-measured': 'Not measured',
  'billing.usage.state.under': 'Within the limit',
  'billing.usage.state.near': 'Near the limit',
  'billing.usage.state.over': 'Over the limit',
  'billing.usage.state.unreadable': 'Limit not readable',
  'billing.usage.automation.unreadable':
    '{used} runs were recorded. The plan run limit could not be read, so runs are held back and nothing is switched off.',
  'billing.usage.automation.dropped':
    'This month {count, plural, zero {no runs were held back} one {# run was held back} two {# runs were held back} few {# runs were held back} many {# runs were held back} other {# runs were held back}} because the run limit was reached.',
  'billing.usage.automation.enabled':
    '{count} of {cap, plural, zero {no automation rules} one {# automation rule} two {# automation rules} few {# automation rules} many {# automation rules} other {# automation rules}} are on.',
  'billing.usage.automation.enabled.uncapped':
    '{count, plural, zero {no automation rules are on} one {# automation rule is on} two {# automation rules are on} few {# automation rules are on} many {# automation rules are on} other {# automation rules are on}}',
  'billing.usage.automation.unavailable':
    'The run count from the automations engine could not be read just now.',
  'billing.usage.used': '{used} of {limit}',
  'billing.usage.used.unlimited': '{used}, no limit on this plan',
  'billing.usage.not-measured.detail': 'Nothing has been recorded for this period yet.',
  'billing.usage.limit.value': 'The limit is {limit}.',
  'billing.usage.limit.unlimited': 'No limit on this plan',
  'billing.usage.resets': 'Resets on {date}',
  'billing.usage.no-reset': 'No reset: this is a level, not a count per period.',
  'billing.usage.unit.B': 'B',
  'billing.usage.unit.KB': 'KB',
  'billing.usage.unit.MB': 'MB',
  'billing.usage.unit.GB': 'GB',
  'billing.usage.unit.TB': 'TB',
  'billing.usage.bytes': '{value} {unit}',
  'billing.usage.warnings.title': 'Approaching a limit',
  'billing.usage.warning': '{name} is at {used} of {limit}, {percent}% of the limit.',
  'billing.usage.warning.dismiss': 'Dismiss',
  'billing.usage.warning.dismiss.aria': 'Dismiss the warning for {name}',
  'billing.usage.warning.dismiss.failed': 'The warning could not be dismissed.',
  'billing.usage.exceeded.title': 'The limit on {name} is used up',
  'billing.usage.exceeded.body': '{used} of {limit} are used.',
  'billing.usage.exceeded.resets': 'It resets on {date}.',
  'billing.usage.exceeded.no-reset': 'This limit has no reset date.',
  'billing.usage.exceeded.see-usage': 'See usage',
  'billing.plans.downgrade.open': 'Preview a downgrade',
  'billing.plans.downgrade.title': 'Before you move to the {plan} plan',
  'billing.plans.downgrade.loading': 'Working out what would change.',
  'billing.plans.downgrade.error': 'The preview could not be loaded.',
  'billing.plans.downgrade.none': 'Nothing is over the new limits today.',
  'billing.plans.downgrade.area': '{name}: {used} used, the new limit is {limit}, {over} over.',
  'billing.plans.downgrade.stops': 'What stops',
  'billing.plans.downgrade.stays': 'What stays',
  'billing.plans.downgrade.effective': 'When: {when}',
  'billing.plans.downgrade.generated': 'Worked out from usage at {at}. It changes nothing.',
  'billing.plans.downgrade.owner': 'Only the workspace owner can confirm a plan change.',
  'billing.plans.downgrade.close': 'Close',
  'billing.plans.history.title': 'Limit history',
  'billing.plans.history.none': 'No limit has changed.',
  'billing.plans.history.row': '{value} from {from}, until {until}',
  'billing.plans.history.open': 'in force now',
  'billing.plans.history.error': 'The limit history could not be loaded.',
}
