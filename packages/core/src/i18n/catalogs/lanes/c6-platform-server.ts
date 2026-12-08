/**
 * Message keys owned by unit C6, platform server (spec PLAT-1770 to PLAT-1779).
 *
 * The three surfaces this unit gives a reader - the weekly digest panel on `/inbox/digest`, the
 * delivery panel on `/notifications`, and the server panel on `/diagnostics` - say the same things
 * in both interface languages, so their copy lives here and nowhere else.
 */
export const en: Record<string, string> = {
  'c6.platform.runtime': 'Platform runtime',
  'c6.platform.runtime.refreshReport': 'Refresh report',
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
  'c6.server.duplicates': 'Duplicate keys: {count}',
  'c6.server.composition': 'Composition root: {line}',
  'c6.server.parity':
    'Host parity: {gaps, plural, =0 {no gaps} one {# gap} other {# gaps}}, {unique, plural, one {# entry only one host declares} other {# entries only one host declares}}',
  'c6.server.policy':
    'Managed policy: {keys, plural, one {# key} other {# keys}}, update channel {channel}, install allowed {install}',
  'c6.server.db': 'Database: {path}',
  'c6.direction.title': 'A right-to-left interface',
  'c6.direction.subtitle':
    'What the platform layer does with direction, digits and a language change, and the rule behind each answer. Nothing here is stored, sent, or changed.',
  'c6.direction.copy': 'Copy summary',
  'c6.direction.copied': 'Summary copied.',
  'c6.direction.copyFailed': 'The clipboard is unavailable here; select the lines above instead.',
  'c6.direction.field.context': 'Digits for',
  'c6.direction.field.numerals': 'Interface numerals',
  'c6.direction.field.number': 'A number, as typed',
  'c6.direction.summary.title': 'How a right-to-left locale is handled',
  'c6.direction.context.user-content': 'Text the person typed',
  'c6.direction.context.ui-counter': 'An interface counter',
  'c6.direction.context.code-or-id': 'A code, an ID or a pairing string',
  'c6.direction.digits.label': 'Digits for {context}',
  'c6.direction.digits.user-content':
    'As entered: the digits the person typed are the digits stored.',
  'c6.direction.digits.ui-counter': 'The interface language’s own numerals.',
  'c6.direction.digits.code-or-id':
    'Latin digits, always: a code, an ID or a pairing string never changes shape.',
  'c6.direction.digits.value': '{sentence} ({digits})',
  'c6.direction.mirroring.label': 'What mirrors',
  'c6.direction.mirroring.value':
    'Chrome {chrome}; media content {media}. The audit runs per release with {locale} as the reference locale.',
  'c6.direction.mirrors': 'mirrors',
  'c6.direction.staysPut': 'stays put',
  'c6.direction.mediaMirrors': 'mirrors too',
  'c6.direction.mediaKeeps': 'keeps its own direction',
  'c6.direction.missing.label': 'A string that is missing',
  'c6.direction.missing.value':
    'It falls back to {fallback}; a raw key {rawKey}, and a partial translation {partial}.',
  'c6.direction.rawKeyShips': 'can ship',
  'c6.direction.rawKeyNever': 'never ships',
  'c6.direction.partialBlocks': 'blocks the release',
  'c6.direction.partialDoesNotBlock': 'does not block it',
  'c6.direction.localeChange.label': 'Changing the language',
  'c6.direction.localeChange.value':
    'Applies live: a restart is {restart}, and navigation state is {navigation}.',
  'c6.direction.restartRequired': 'required',
  'c6.direction.restartNotRequired': 'not required',
  'c6.direction.navigationLost': 'lost',
  'c6.direction.navigationKept': 'kept',
  'c6.direction.dates.label': 'Dates and the week',
  'c6.direction.dates.value':
    'Dates are stored as {format}, and the calendar system is display only; the week starts by {weekStart}, including in pickers.',
  'c6.direction.normalization.label': 'Arabic search normalization',
  'c6.direction.normalization.value': 'Covers {covers}, at index and query time only; it {stored}.',
  'c6.direction.normalization.alters': 'alters stored content',
  'c6.direction.normalization.never': 'never alters stored content',
  'c6.direction.numberParse.label': 'Parsing "{input}"',
  'c6.direction.numberParse.value':
    'Parses to {value}, and is stored canonically rather than in the format it was typed.',
  'c6.direction.numberParse.none': 'Not a number: it parses to nothing rather than to a guess.',
  'c6.platform.capabilities.text.aria': 'Text to check',
  'c6.platform.links.link.aria': 'Link to check',
  // Why the intake layer refused a link or a share: the parser's and the classifier's own rule
  // codes (`packages/core/src/platform-intake`). A code with no line here shows as itself.
  'c6.platform.link.reason.not_a_string': 'That is not a link.',
  'c6.platform.link.reason.too_long': 'The link is longer than the app accepts.',
  'c6.platform.link.reason.empty': 'The link is empty.',
  'c6.platform.link.reason.control_characters': 'The link carries control characters.',
  'c6.platform.link.reason.unparseable': 'The app cannot read that as a link.',
  'c6.platform.link.reason.wrong_scheme': 'The link does not start with the app scheme.',
  'c6.platform.link.reason.credentials_in_url':
    'The link carries a username or a password.',
  'c6.platform.link.reason.fragment_not_allowed':
    'The link carries a fragment, which a link of this kind never has.',
  'c6.platform.link.reason.unknown_action':
    'The link names something the app does not open.',
  'c6.platform.link.reason.duplicate_parameter': 'A parameter appears more than once.',
  'c6.platform.link.reason.invalid_parameter':
    'A parameter holds a value the app does not accept.',
  'c6.platform.link.reason.secret_parameter':
    'The link carries a parameter that looks like a secret.',
  'c6.platform.share.reason.empty': 'Nothing to check: the share is empty.',
  'c6.platform.share.reason.unsupported_type':
    'The app does not accept this kind of file.',
  'c6.platform.share.reason.too_large': 'The file is larger than the app accepts.',
  'c6.platform.share.accepted': 'Accepted as {kind}.',
  'c6.platform.share.refused': 'Refused: {reason}.',
  'c6.platform.share.refusedLimit': 'Refused: {reason}. The limit is {limit} bytes.',
  'c6.platform.capabilities.typedTime.aria': 'Typed time',
  'c6.platform.capabilities.markup.aria': 'Markup to paste',
}
