/**
 * Message keys owned by unit C6, platform server (spec PLAT-1770 to PLAT-1779).
 *
 * The three surfaces this unit gives a reader - the weekly digest panel on `/inbox/digest`, the
 * delivery panel on `/notifications`, and the server panel on `/diagnostics` - say the same things
 * in both interface languages, so their copy lives here and nowhere else.
 */
export const en: Record<string, string> = {
  'c6.digest.title': 'Weekly digest',
  'c6.digest.subtitle':
    'What this week’s summary says, who it goes to, and what happened to last week’s.',
  'c6.digest.plan': 'Run plan',
  'c6.digest.plan.silent': 'No route configured: this run only logs.',
  'c6.digest.plan.routes':
    '{webhooks, plural, =0 {no webhook targets} one {# webhook target} other {# webhook targets}}, push {push}',
  'c6.digest.window': 'Window: {since} to {until}',
  'c6.digest.week': 'This week',
  'c6.digest.week.reviews': 'Reviews',
  'c6.digest.week.xp': 'XP',
  'c6.digest.week.focus': 'Focus minutes',
  'c6.digest.week.trees': 'Trees',
  'c6.digest.week.retention': 'True retention',
  'c6.digest.pushPreview': 'Push body',
  'c6.digest.subscribers': 'Subscribers',
  'c6.digest.subscribers.none': 'No webhook targets are configured.',
  'c6.digest.subscribers.target': 'Target',
  'c6.digest.subscribers.delivery': 'Delivery',
  'c6.digest.subscriber.targets': 'reaches',
  'c6.digest.subscriber.skipped': 'skipped: {reason}',
  'c6.digest.retry':
    'If a delivery fails: {attempts, plural, one {# attempt} other {# attempts}}, waits {schedule} ms',
  'c6.digest.ledger':
    'Ledger: {records, plural, =0 {no records} one {# record} other {# records}}, {delivered} delivered, {givenUp} given up, {awaitingRetry, plural, =0 {none awaiting a retry} one {# awaiting a retry} other {# awaiting a retry}}',
  'c6.digest.ledger.lastRun': 'Last run: {at}',
  'c6.digest.ledger.never': 'No run has been recorded yet.',
  'c6.digest.run': 'Run now',
  'c6.digest.retryDue': 'Retry due ({count})',
  'c6.digest.ran':
    'Run {runId}: {attempted} attempted, {delivered} delivered, {scheduled} retry scheduled, {givenUp} given up.',
  'c6.digest.devices': 'Push devices: {count}',
  'c6.digest.failedReads': 'Reads that failed: {names}',
  'c6.delivery.title': 'Outbound deliveries',
  'c6.delivery.subtitle': 'Every webhook attempt the digest made, with the verdict it got.',
  'c6.delivery.empty': 'Nothing has been delivered yet.',
  'c6.delivery.attempt': 'Attempt {attempt}',
  'c6.delivery.attemptHeader': 'Attempt',
  'c6.delivery.status': 'Status',
  'c6.delivery.outcome': 'Outcome',
  'c6.delivery.reason': 'Reason',
  'c6.delivery.nextRetry': 'Next retry at {at}',
  'c6.delivery.devices': 'Push devices: {count}',
  'c6.delivery.notifications': 'Digest notifications',
  'c6.delivery.notifications.empty': 'No digest notification has been decided yet.',
  'c6.delivery.notifications.when': 'When',
  'c6.delivery.notifications.body': 'Notification',
  'c6.delivery.notifications.decision': 'Decision',
  'c6.delivery.decision.deliver': 'Delivered',
  'c6.delivery.decision.suppress_master': 'Suppressed, notifications off',
  'c6.delivery.decision.suppress_dnd': 'Suppressed, do not disturb',
  'c6.delivery.decision.suppress_quiet_hours': 'Suppressed, quiet hours',
  'c6.delivery.decision.suppress_channel': 'Suppressed, channel off',
  'c6.delivery.decision.suppress_channel_hours': 'Suppressed, outside channel hours',
  'c6.delivery.decision.suppress_cap': 'Suppressed, daily cap reached',
  'c6.server.title': 'Platform server',
  'c6.server.subtitle': 'The headless server this app sits on: bind, guard, routes and policy.',
  'c6.server.config': 'Listening on {url} (host from {hostSource}, port from {portSource})',
  'c6.server.exposed': 'This bind is reachable beyond this machine.',
  'c6.server.loopback': 'This bind only accepts connections from this machine.',
  'c6.server.more': 'Open the full server surface',
  'c6.server.areas':
    '{areas, plural, one {# route area} other {# route areas}}, {shadows, plural, =0 {no shadows} one {# shadow} other {# shadows}}',
  'c6.server.guard': 'Guard ladder',
  'c6.server.guard.allow': 'allow',
  'c6.server.routes': 'System routes',
  'c6.server.routes.tier': 'auth',
  'c6.server.manifest':
    '{count, plural, one {# route} other {# routes}} in the manifest, {matcher, plural, =0 {no matcher routes} one {# matcher route} other {# matcher routes}}',
  'c6.server.duplicates': 'Duplicate keys: {count}',
  'c6.server.composition': 'Composition root: {line}',
  'c6.server.parity':
    'Host parity: {gaps, plural, =0 {no gaps} one {# gap} other {# gaps}}, {unique, plural, one {# entry only one host declares} other {# entries only one host declares}}',
  'c6.server.policy':
    'Managed policy: {keys, plural, one {# key} other {# keys}}, update channel {channel}, install allowed {install}',
  'c6.server.db': 'Database: {path}',
  'c6.server.health': 'Liveness payload is exactly {ok}',
}
