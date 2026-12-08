/**
 * Message keys owned by slice S43 (section 4): English leftovers on /analytics, /backup,
 * /diagnostics/platform-server (+ probe panel) and /forms that stayed English in Arabic mode,
 * plus the shared ui/LoadFailure retry label. Add keys here, in both locales, and nowhere else.
 *
 * Bidi note: values that embed a Latin machine run (a path, an hour, a date, a status) wrap it in
 * FSI/PDI (⁨…⁩) so terminal punctuation cannot land on the wrong side in RTL.
 */
export const en: Record<string, string> = {
  // ---- shared ----
  's4.el.shared.loadFailure.tryAgain': 'Try again',

  // ---- /analytics ----
  's4.el.analytics.title': 'Analytics',
  's4.el.analytics.subtitle': 'Everything computed from your real revlog, focus and physio data.',
  's4.el.analytics.loading': 'Loading analytics',
  's4.el.analytics.today.reviews': 'reviews today',
  's4.el.analytics.today.correctPct': '% correct today',
  's4.el.analytics.today.avg': 'avg per review',
  's4.el.analytics.today.empty': 'No reviews yet today — stats appear after your first session.',
  's4.el.analytics.hour.none': '⁨{hour}:00⁩ — no reviews yet',
  's4.el.analytics.hour.sparse': '⁨{hour}:00⁩ — not enough data ({count} reviews)',
  's4.el.analytics.hour.rate': '⁨{hour}:00⁩ — {pct}% correct ({count} reviews)',
  's4.el.analytics.bestHours.insufficient':
    'Not enough data yet — an hour shows its accuracy once it has {n} reviews.',
  's4.el.analytics.bestHours.single': 'So far only ⁨{window}⁩ has enough reviews ({pct}% correct).',
  's4.el.analytics.bestHours.steady':
    'Recall is steady across your active hours (around {pct}% correct).',
  's4.el.analytics.bestHours.spread':
    'You recall best around ⁨{bestWindow}⁩ ({bestPct}% correct) and worst around ⁨{worstWindow}⁩ ({worstPct}%).',
  's4.el.analytics.retention.label': 'True retention (reviews you passed)',
  's4.el.analytics.retention.footnote':
    '{count, plural, one {# mature review} other {# mature reviews}} · target {target}%',
  's4.el.analytics.score.label': 'Learning score (this week)',
  's4.el.analytics.score.retention': 'retention {n}%',
  's4.el.analytics.score.focus': 'focus {n}%',
  's4.el.analytics.score.volume': 'volume {n}%',
  's4.el.analytics.forecast.label': 'Forecast — cards due, next 30 days',
  's4.el.analytics.forecast.axisToday': 'today',
  's4.el.analytics.forecast.axisLater': 'later →',
  's4.el.analytics.heatmap.cell': '⁨{date}⁩: {count} reviews',

  // ---- /analytics review heatmap, year / month / week (RH-001) ----
  's4.el.rh.title': 'Review activity',
  's4.el.rh.subtitle': 'Every day you reviewed, shaded by how much — real revlog counts.',
  's4.el.rh.range.label': 'Heatmap range',
  's4.el.rh.range.year': 'Year',
  's4.el.rh.range.month': 'Month',
  's4.el.rh.range.week': 'Week',
  's4.el.rh.count': '{count}',
  's4.el.rh.cell': '⁨{date}⁩: {count, plural, one {# review} other {# reviews}}',
  's4.el.rh.summary.total':
    '{count, plural, one {# review in this range} other {# reviews in this range}}',
  's4.el.rh.summary.activeDays':
    '{count, plural, one {# day with reviews} other {# days with reviews}}',
  's4.el.rh.summary.longestRun':
    '{count, plural, one {Longest run # day} other {Longest run # days}}',
  's4.el.rh.summary.busiest':
    'Busiest ⁨{date}⁩ — {count, plural, one {# review} other {# reviews}}',
  's4.el.rh.summary.busiestNone': 'No busiest day yet',
  's4.el.rh.legend.less': 'Less',
  's4.el.rh.legend.more': 'More',
  's4.el.rh.empty':
    'No reviews in this range yet. The cells stay empty rather than shading activity that never happened.',
  's4.el.rh.aria.year':
    'Review activity for the last {count, plural, one {# week} other {# weeks}}, one column per week, ⁨{from}⁩ to ⁨{to}⁩',
  's4.el.rh.aria.month': 'Review activity for the month, ⁨{from}⁩ to ⁨{to}⁩',
  's4.el.rh.aria.week': 'Review activity for the week, ⁨{from}⁩ to ⁨{to}⁩',
  's4.el.rh.scrollHint': 'Scroll sideways to see earlier weeks.',
  's4.el.analytics.calibration.title': 'Metacognitive Calibration & Reliability Diagram',
  's4.el.analytics.calibration.subtitle':
    'Murphy (1973) & Lichtenstein (1982): Measures whether your predicted memory retention matches reality.',
  's4.el.analytics.calibration.brier': 'Brier Score:',
  's4.el.analytics.calibration.bias': '{bias}% bias',
  's4.el.analytics.calibration.curve': 'Reliability Curve (Dashed line = Ideal y=x calibration)',
  's4.el.analytics.calibration.axes': 'x: predicted | y: empirical',
  's4.el.analytics.calibration.th.predicted': 'predicted',
  's4.el.analytics.calibration.th.actual': 'actual',
  's4.el.analytics.calibration.th.n': 'n',
  's4.el.analytics.calibration.th.read': 'read',
  's4.el.analytics.calibration.read.noData': 'no data',
  's4.el.analytics.calibration.read.calibrated': 'calibrated (you know what you know)',
  's4.el.analytics.calibration.read.overconfident': 'overconfident — predictions above reality',
  's4.el.analytics.trainer.label': 'Calibration trainer — sure but wrong',
  's4.el.analytics.trainer.summary':
    '{count, plural, one {# card you marked “sure” but failed} other {# cards you marked “sure” but failed}}. Confident errors are corrected best by an immediate retest — drill them now (the review session already retries confident-wrong cards first).',
  's4.el.analytics.trainer.drill': 'Drill these in Review',
  's4.el.analytics.trainer.healthy':
    'No confident-wrong answers recently — calibration looks healthy.',
  's4.el.analytics.trainer.empty':
    'Answer some reviews (with the sure/unsure mark) and the drill list fills here.',
  's4.el.analytics.timeOfDay.label': 'Time-of-day performance',
  's4.el.analytics.timeOfDay.cell': '⁨{hour}:00⁩ — {count} reviews, {pct} correct',
  's4.el.analytics.timeOfDay.legend': 'bar height = correct rate · green = your prime hours (≥90%)',
  's4.el.analytics.bestHours.label': 'Your best hours — recall accuracy by local hour',
  's4.el.analytics.bestHours.grey': 'grey slots have under {n} reviews — not enough data',
  's4.el.analytics.leaks.label': 'Focus leaks — tab switches per day (honesty first)',
  's4.el.analytics.leaks.empty': 'No focus sessions yet.',
  's4.el.analytics.leaks.cell': '⁨{date}⁩: {leaks} leaks in {sessions} sessions',
  's4.el.analytics.leaks.row':
    '⁨{date}⁩: {leaks} leaks / {sessions, plural, one {# session} other {# sessions}}',
  's4.el.analytics.leaks.rowAvg': '· avg {avg}',

  // ---- /forms ----
  's4.el.forms.title': 'Forms',
  's4.el.forms.workspace': 'Workspace',
  's4.el.forms.database': 'Database',
  's4.el.forms.form': 'Form',
  's4.el.forms.empty': 'No forms on this database yet.',
  's4.el.forms.missing':
    'That form is not here: {id}. It may have been deleted, or it may be in another workspace.',
  's4.el.forms.tabsLabel': 'Form tools',
  's4.el.forms.tab.fields': 'Fields',
  's4.el.forms.tab.responses': 'Responses',
  's4.el.forms.tab.versions': 'Versions',
  's4.el.forms.tab.abuse': 'Abuse and storage',
  's4.el.forms.tab.settings': 'Settings',
  's4.el.forms.tab.embed': 'Embed',

  // ---- /diagnostics/platform-server ----
  's4.el.platformServer.title': 'Platform server',
  's4.el.platformServer.subtitle':
    'What this server would do with the configuration it actually has: who a digest reaches, what a failed delivery does next, and what the guard refuses.',
  's4.el.platformServer.measured': 'Measured {when}.',
  's4.el.platformServer.pending': "Reading this machine's configuration…",
  's4.el.platformServer.error': "This screen could not read the server's configuration.",
  's4.el.platformServer.boundary.section':
    "This section could not be read from this machine's configuration. The rest of the page still shows what it could read.",
  's4.el.platformServer.boundary.report':
    'The report could not be read far enough to draw its sections. The header above is what this page could confirm.',
  's4.el.platformServer.boundary.probe':
    'The probe could not be drawn. The report above is unaffected.',
  's4.el.platformServer.measured.unknown': 'at a time the report did not give',
  's4.el.platformServer.server.title': 'Server',
  's4.el.platformServer.server.note':
    'Host and port are resolved the way the headless server resolves them, so the source column says which of the three inputs won.',
  's4.el.platformServer.server.nameVersion': 'Name and version',
  's4.el.platformServer.server.bind': 'Bind',
  's4.el.platformServer.server.hostSource': 'Host source',
  's4.el.platformServer.server.portSource': 'Port source',
  's4.el.platformServer.server.baseUrl': 'Base URL',
  's4.el.platformServer.server.loopback': 'Loopback only',
  's4.el.platformServer.server.loopback.yes': 'yes',
  's4.el.platformServer.server.loopback.no': 'no — the bind is widened',
  's4.el.platformServer.server.dbPath': 'Database path',
  's4.el.platformServer.server.dbPath.unknown': '(unknown)',
  's4.el.platformServer.digest.title': 'Digest',
  's4.el.platformServer.digest.note':
    'The plan for the next weekly digest over the subscribers this machine is configured with. No webhook is contacted and no digest is sent by this screen.',
  's4.el.platformServer.digest.window': 'Window',
  's4.el.platformServer.digest.subscribers': 'Subscribers',
  's4.el.platformServer.digest.targets': 'Targets',
  's4.el.platformServer.digest.skipped': 'Skipped',
  's4.el.platformServer.digest.none': 'none',
  's4.el.platformServer.digest.fatal': 'Failure is fatal',
  's4.el.platformServer.digest.fatal.yes': 'yes — a critical subscriber is a target',
  's4.el.platformServer.digest.fatal.no': 'no — best effort',
  's4.el.platformServer.delivery.title': 'Delivery and retry',
  's4.el.platformServer.delivery.note':
    "What the policy does after one attempt, for a retryable and a non-retryable answer. The server's own delivery is one attempt with a timeout, so these are the rule rather than the behaviour in force.",
  's4.el.platformServer.delivery.timeout': 'Timeout',
  's4.el.platformServer.delivery.timeout.value': '{ms} ms',
  's4.el.platformServer.delivery.policy': 'Policy',
  's4.el.platformServer.delivery.policy.value':
    '{attempts} attempts, {baseMs} ms base, {maxMs} ms cap',
  's4.el.platformServer.delivery.schedule': 'Schedule',
  's4.el.platformServer.delivery.totalWait': 'Total wait',
  's4.el.platformServer.delivery.totalWait.value': '{s} s',
  's4.el.platformServer.delivery.endpoint': 'Endpoint answers {status}',
  's4.el.platformServer.delivery.delivered': 'delivered',
  's4.el.platformServer.delivery.retry': 'retry after {ms} ms',
  's4.el.platformServer.delivery.giveUp': 'give up ({reason})',
  's4.el.platformServer.delivery.redirect': '3xx counts as delivered',
  's4.el.platformServer.delivery.redirect.yes': 'yes',
  's4.el.platformServer.delivery.redirect.no': 'no — a redirect is not a delivery',
  's4.el.platformServer.push.title': 'Push',
  's4.el.platformServer.push.note':
    'Whether the optional web-push leg has a VAPID pair on this machine.',
  's4.el.platformServer.push.configured': 'Configured',
  's4.el.platformServer.push.configured.yes': 'yes',
  's4.el.platformServer.push.configured.no': 'no — the digest is webhook-only',
  's4.el.platformServer.push.subject': 'VAPID subject',
  's4.el.platformServer.push.defaultSubject': 'Default subject',
  's4.el.platformServer.guard.title': 'Guard verdicts',
  's4.el.platformServer.guard.note':
    'The verdict ladder applied to three representative requests against this machine’s guard configuration, in the order the checks fire.',
  's4.el.platformServer.guard.token': 'Token configured',
  's4.el.platformServer.guard.yes': 'yes',
  's4.el.platformServer.guard.no': 'no',
  's4.el.platformServer.guard.allowedHosts': 'Allowed hosts',
  's4.el.platformServer.guard.allowedHosts.default': 'loopback and IP literals only',
  's4.el.platformServer.guard.allowedOrigins': 'Allowed origins',
  's4.el.platformServer.guard.allowedOrigins.none': 'none',
  's4.el.platformServer.guard.allowed': 'allowed',
  's4.el.platformServer.guard.refused': 'refused {status} ({reason})',
  's4.el.platformServer.routes.title': 'Routes',
  's4.el.platformServer.routes.note':
    'The system surface as the server declares it, turned into a manifest. Matcher routes are counted rather than listed, so this is a description of the surface and not a complete one.',
  's4.el.platformServer.routes.system': 'System routes',
  's4.el.platformServer.routes.public': 'Public',
  's4.el.platformServer.routes.entries': 'Manifest entries',
  's4.el.platformServer.routes.matcher': 'Matcher routes',
  's4.el.platformServer.routes.duplicates': 'Duplicate keys',
  's4.el.platformServer.routes.duplicates.none': 'none',
  's4.el.platformServer.routes.notFound': 'Unknown path answers',
  's4.el.platformServer.http.title': 'HTTP envelope',
  's4.el.platformServer.http.note':
    'What a failure looks like on the wire, and the largest body the server accepts.',
  's4.el.platformServer.http.maxBody': 'Max body',
  's4.el.platformServer.http.maxBody.value': '{kib} KiB',
  's4.el.platformServer.http.exampleError': 'Example error',
  's4.el.platformServer.secrets.title': 'Secrets',
  's4.el.platformServer.secrets.note':
    'Webhook URLs can carry a token in the path or the query, so this screen reports the log prefix and never the URL.',
  's4.el.platformServer.secrets.rule': 'Rule',
  's4.el.platformServer.secrets.fragments': 'Fragments withheld per subscriber',
  's4.el.platformServer.secrets.fragments.none': 'no subscribers configured',

  // ---- platform probe panel ----
  's4.el.probe.title': 'Ask the rules',
  's4.el.probe.intro':
    'These inputs are a table lookup, not a request. Nothing is called and nothing is sent: the path is compared against the route files this build ships, and the status and origin are run through the same rules the server decides with.',
  's4.el.probe.field.path': 'Path',
  's4.el.probe.field.method': 'Method',
  's4.el.probe.field.status': 'A webhook answers with status',
  's4.el.probe.field.origin': 'Origin to compare',
  's4.el.probe.exposure.q': 'Is this server reachable from outside this machine?',
  's4.el.probe.exposure.bound': 'Bound to ⁨{host}:{port}⁩',
  's4.el.probe.exposure.exposed': 'beyond loopback, so another machine can reach this port',
  's4.el.probe.exposure.loopback': 'loopback only, so the exposed-bind warning cannot fire here',
  's4.el.probe.exposure.warning': 'The warning this bind prints',
  's4.el.probe.exposure.noWarning': 'No warning: a token is set, so every request must carry it',
  's4.el.probe.boot.q': 'Which database did it open?',
  's4.el.probe.boot.line': 'The line this process prints at boot',
  's4.el.probe.route.q': 'Which route would answer this path?',
  's4.el.probe.route.noTable':
    'This build has no route files to read, so the question cannot be answered here.',
  's4.el.probe.route.pattern': 'a pattern route at position {index}',
  's4.el.probe.route.plain': '⁨{path}⁩ at position {index}',
  's4.el.probe.route.why': 'Why this one',
  's4.el.probe.route.why.value':
    'the first entry whose method matches, which is the order the dispatcher scans',
  's4.el.probe.route.system': "Is it one of the server's system routes?",
  's4.el.probe.route.system.public': 'yes, and it answers without a token',
  's4.el.probe.route.system.token': 'yes, and it needs one',
  's4.el.probe.route.system.no': 'no, so it goes through the normal guard',
  's4.el.probe.route.table': 'Table',
  's4.el.probe.route.table.value':
    '{entries} entries from {files} route files, {dynamic} of them dynamic',
  's4.el.probe.token.q': 'Does this request answer without a token?',
  's4.el.probe.token.body': 'A body the probe could return',
  's4.el.probe.token.body.exact': 'the exact probe answer',
  's4.el.probe.token.body.more': 'more than the probe answers, so not it',
  's4.el.probe.origin.q': 'Why was this origin refused, or not?',
  's4.el.probe.origin.same': 'same origin as this host',
  's4.el.probe.origin.different': 'not the same origin',
  's4.el.probe.origin.why': 'Why',
  's4.el.probe.retry.q': 'Is this failure retried, and when is the next attempt?',
  's4.el.probe.retry.endpoint': 'An endpoint that answers {status}',
  's4.el.probe.retry.yes': 'yes, retried',
  's4.el.probe.retry.no': 'no, not retried',
  's4.el.probe.retry.afterFirst': 'After the first attempt',
  's4.el.probe.retry.retry': 'retry after {ms} ms',
  's4.el.probe.retry.giveUp': 'give up ({reason})',
  's4.el.probe.retry.timeline': 'The delays, attempt by attempt',
  's4.el.probe.retry.totalWait': 'Total wait',
  's4.el.probe.retry.totalWait.value': '{s} s',
  's4.el.probe.refusals.q': 'What does a refused request get back?',
  's4.el.probe.push.q': 'Is this failed push subscription deleted or kept?',
  's4.el.probe.push.answers': 'The push service answers {status}',
  's4.el.probe.push.payload': 'The payload a push carries',
  's4.el.probe.push.mixed': 'A run of three: one sent, one pruned, one that failed',
  's4.el.probe.push.mixed.value': '{sent} sent, {pruned} pruned, {kept} kept after a failure',
  's4.el.probe.push.logLine': 'The line that run writes to the log',
  's4.el.probe.push.unconfigured': 'A run with no VAPID pair',
  's4.el.probe.push.unconfigured.value': '{sent} sent, {pruned} pruned — nothing attempted',
  's4.el.probe.digest.q': 'Why would a subscriber be left out of a digest?',
  's4.el.probe.digest.typeMismatch.label': 'The event type is not the one it wants',
  's4.el.probe.digest.typeMismatch.value': 'skipped as type-mismatch',
  's4.el.probe.digest.filterFallback': 'A subscriber with its own field filter',
  's4.el.probe.digest.rejected': 'skipped as {reason}: its own filter said no to this event',
  's4.el.probe.digest.hears': 'would hear this event',
  's4.el.probe.policy.q': 'What does this managed-policy payload resolve to?',
  's4.el.probe.policy.accepted': 'Values it sets',
  's4.el.probe.policy.rejected': 'Values it got wrong, so the last good one stays',
  's4.el.probe.policy.none': 'none',
  's4.el.probe.policy.knownKeys': 'Keys an install may set',
  's4.el.probe.policy.conflict': 'A device saying no and the cloud saying yes',
  's4.el.probe.policy.conflict.value': 'resolves to {value}{conflictSuffix} — {rule}',
  's4.el.probe.policy.conflict.suffix': ', conflict reported',
  's4.el.probe.policy.existingData': 'Data created while a feature was on',
  's4.el.probe.policy.existingData.readable': 'stays readable',
  's4.el.probe.policy.existingData.unreadable': 'unreadable',
  's4.el.probe.policy.orgCalls': 'Organization-bound network calls',
  's4.el.probe.policy.orgCalls.allowed': 'allowed',
  's4.el.probe.policy.orgCalls.none': 'none exist in v1',
  's4.el.probe.policy.eventFields': 'What a policy event may log',

  // ---- /backup ----
  's4.el.backup.title': 'Backup, Sync & Import/Export',
  's4.el.backup.subtitle':
    'Free multi-device Cloud Sync, non-destructive Smart Merge, Anki import, and full snapshots',
  's4.el.backup.download.preparing': 'preparing…',
  's4.el.backup.download': 'Download backup',
  's4.el.backup.vault.note':
    'Your secrets are not in this file. Their own encrypted copy comes down from the Secrets page.',
  's4.el.backup.sync.title': 'Free Cloud Sync',
  's4.el.backup.sync.lastSynced': 'Last synced {when}',
  's4.el.backup.sync.notSynced': 'Not synced yet — choose a free provider below',
  's4.el.backup.sync.devices': 'Devices on this target ({count})',
  's4.el.backup.sync.thisDevice': 'this device',
  's4.el.backup.sync.pushed': 'pushed {when}',
  's4.el.backup.sync.pulled': 'pulled {when}',
  's4.el.backup.sync.registered': 'registered',
  's4.el.backup.sync.provider': 'Cloud provider (100% serverless)',
  's4.el.backup.sync.provider.none': 'Disabled (local files only)',
  's4.el.backup.sync.provider.github': 'GitHub — Free Secret Gist or Private Repo',
  's4.el.backup.sync.provider.dropbox': 'Dropbox — Free {gb}GB App/File Sync',
  's4.el.backup.sync.provider.gdrive': 'Google Drive — Free {gb}GB AppData / Drive',
  's4.el.backup.sync.provider.webdav': 'WebDAV — Nextcloud / Koofr / Fastmail / NAS',
  's4.el.backup.sync.encrypt': 'End-to-end encrypt snapshot (⁨AES-256-GCM⁩)',
  's4.el.backup.sync.passphrase.saved': '•••• passphrase saved locally (enter to change)',
  's4.el.backup.sync.passphrase.new': 'Encryption passphrase (never leaves your devices)',
  's4.el.backup.github.token': 'Personal Access Token (⁨gist⁩ or ⁨repo⁩ scope)',
  's4.el.backup.github.token.placeholder': '⁨ghp_...⁩ or ⁨github_pat_...⁩',
  's4.el.backup.github.target': 'Storage target',
  's4.el.backup.github.target.gist': 'Secret Gist (auto-created on first push)',
  's4.el.backup.github.target.repo': 'Private Repository file',
  's4.el.backup.github.gistId': 'Gist ID (leave blank on first device — copy to second device)',
  's4.el.backup.github.gistId.placeholder': 'Auto-created on first Sync/Push',
  's4.el.backup.github.filename': 'Filename',
  's4.el.backup.github.repo': 'Private repo (⁨owner/name⁩)',
  's4.el.backup.github.path': 'File path in repo',
  's4.el.backup.dropbox.token': 'Dropbox Access Token',
  's4.el.backup.dropbox.path': 'Dropbox file path',
  's4.el.backup.dropbox.appKey': 'Optional App Key (for long-lived refresh token)',
  's4.el.backup.dropbox.appKey.placeholder': 'Dropbox App Key (optional)',
  's4.el.backup.dropbox.refresh': 'Optional Refresh Token',
  's4.el.backup.dropbox.refresh.placeholder': 'Refresh token (optional)',
  's4.el.backup.gdrive.token': 'Google OAuth Access Token',
  's4.el.backup.gdrive.space': 'Drive space',
  's4.el.backup.gdrive.space.appdata': 'Hidden appDataFolder (⁨drive.appdata⁩)',
  's4.el.backup.gdrive.space.drive': 'My Drive (⁨drive.file⁩)',
  's4.el.backup.gdrive.clientId': 'Optional OAuth Client ID (for auto-refresh)',
  's4.el.backup.gdrive.refresh': 'Optional OAuth Refresh Token',
  's4.el.backup.webdav.url': 'WebDAV target file URL',
  's4.el.backup.webdav.username': 'Username',
  's4.el.backup.webdav.username.placeholder': 'username',
  's4.el.backup.webdav.password': 'App password',
  's4.el.backup.webdav.password.placeholder': 'app-specific password',
  's4.el.backup.sync.now.pending': 'Syncing…',
  's4.el.backup.sync.now': 'Sync now (Pull + Merge + Push)',
  's4.el.backup.sync.save.pending': 'Saving…',
  's4.el.backup.sync.save': 'Save config',
  's4.el.backup.sync.test': 'Test connection',
  's4.el.backup.sync.pull': 'Pull & Merge',
  's4.el.backup.sync.push': 'Push only',
  's4.el.backup.sync.footnote':
    'Sync tokens, passphrases, and AI API keys stay strictly on this device and are stripped from every backup & cloud snapshot. Append-only review logs union-merge without data loss.',
  's4.el.backup.feedback.saved.enabled': 'Cloud Sync settings saved ({provider}).',
  's4.el.backup.feedback.saved.disabled': 'Cloud Sync settings saved (disabled).',
  's4.el.backup.feedback.failed': 'Cloud sync failed',
  's4.el.backup.feedback.test.found':
    'Connection verified ({provider}) — existing remote snapshot found.',
  's4.el.backup.feedback.test.ready': 'Connection verified ({provider}) — ready for first push.',
  's4.el.backup.feedback.mergeSummary':
    'merged +{inserted} new, {updated} updated{rescheduledSuffix}',
  's4.el.backup.feedback.mergeSummary.rescheduled': ', {count} FSRS cards replayed',
  's4.el.backup.feedback.noSnapshot': 'no remote snapshot yet',
  's4.el.backup.feedback.synced': 'Synced ({mergeSummary} → pushed{encryptedSuffix})',
  's4.el.backup.feedback.synced.e2ee': ' E2EE',
  's4.el.backup.feedback.pulled': 'Pulled ({mergeSummary})',
  's4.el.backup.feedback.pushed': 'Pushed snapshot{encryptedSuffix}',
  's4.el.backup.feedback.pushed.e2ee': ' (AES-256-GCM E2EE)',
  's4.el.backup.import.title': 'Import',
  's4.el.backup.import.deckName.placeholder': 'deck name override (optional)',
  's4.el.backup.import.drop.lead': 'Drop',
  's4.el.backup.import.drop.or': 'or',
  's4.el.backup.import.drop.tail': 'here',
  's4.el.backup.import.drop.hint':
    'Anki deck packages (≤50MB), Anki plain-text exports, deck JSON exports — a whole-DB backup .json lets you choose Smart Merge or Full Replace',
  's4.el.backup.import.choose.pending': 'importing…',
  's4.el.backup.import.choose': 'choose file',
  's4.el.backup.import.newDeck': 'a new deck',
  's4.el.backup.import.reading': 'Reading the file…',
  's4.el.backup.import.confirm': 'import',
  's4.el.backup.import.cancel': 'cancel',
  's4.el.backup.import.apkgTooLarge': '⁨{name}⁩ exceeds the {mb}MB .apkg limit',
  's4.el.backup.import.tooLarge': 'File exceeds the {mb}MB backup limit',
  's4.el.backup.import.notJson': '⁨{name}⁩ is not valid JSON',
  's4.el.backup.import.failed': 'import failed',
  's4.el.backup.import.log': '{headline} into “{deck}”.{warningSuffix}',
  's4.el.backup.export.title': 'Export decks',
  's4.el.backup.export.count': '{count, plural, one {# deck} other {# decks}}',
  // The word alone: the header draws the number itself, so a message carrying '#' prints it twice.
  's4.el.backup.export.decks': '{count, plural, one {deck} other {decks}}',
  's4.el.backup.export.loadError': "Couldn't load decks",
  's4.el.backup.export.cards': '{count, plural, one {# card} other {# cards}}',
  's4.el.backup.export.ankiTxt': 'Anki txt',
  's4.el.backup.export.empty.title': 'No decks yet',
  's4.el.backup.export.empty.pre': 'Import one above or create it on ',
  's4.el.backup.export.empty.link': 'Decks & Cards',
  's4.el.backup.export.empty.post': '.',
  's4.el.backup.restore.title': 'Smart Merge or Restore whole-database backup',
  's4.el.backup.link.safety': 'Open the safety copies',
  's4.el.backup.link.legacy': 'Check an older backup file',
  's4.el.backup.restore.body.pre': 'Pick any backup ',
  's4.el.backup.restore.body.mid':
    ' (plain or E2EE encrypted). Smart Merge unions your offline reviews, XP, notes, and decks without wiping local progress; Replace All performs a clean destructive restore.',
  's4.el.backup.restore.choose': 'choose backup .json',
  's4.el.backup.restore.processing': 'processing…',
  's4.el.backup.restore.failed': 'restore failed',
  's4.el.backup.restore.passphraseNeeded':
    'This backup is encrypted. Enter its passphrase to restore it.',
  's4.el.backup.restore.wrongPassphrase':
    'That passphrase did not unlock this backup. Check it, or restore a backup you did not encrypt.',
  's4.el.backup.restore.mergeDone':
    'smart merge complete — +{inserted} inserted, {updated} updated{rescheduledSuffix}',
  's4.el.backup.restore.mergeDone.rescheduled': ', {count} cards rescheduled',
  's4.el.backup.restore.done': 'backup restored — {rows} rows across {tables} tables',
  's4.el.backup.dialog.title': 'Import backup snapshot',
  's4.el.backup.dialog.encrypted.pre': ' is protected with ',
  's4.el.backup.dialog.encrypted.post': '. Enter the encryption passphrase to unlock it below.',
  's4.el.backup.dialog.plain.mid': ' contains ',
  's4.el.backup.dialog.plain.post':
    ' rows across {tables} tables (unverified). Inspect it before choosing how to apply it.',
  's4.el.backup.dialog.passphrase.placeholder': 'Enter encryption passphrase to unlock',
  's4.el.backup.dialog.passphrase.aria': 'Backup encryption passphrase',
  's4.el.backup.dialog.cancel': 'Cancel',

  // ---- child panels (SyncActivityCard, BackupInspectionPanel, ImportPreview) ----
  's4.el.sync.title': 'Sync activity',
  's4.el.sync.intro':
    'What recent merges changed on this device. Counts and field names only, never your content.',
  's4.el.sync.loading': 'Loading sync activity',
  's4.el.sync.loadError': 'Could not load the merge log.',
  's4.el.sync.empty': 'Nothing merged yet. Cloud pulls and file merges will show up here.',
  's4.el.sync.source.restore-merge': 'File merge',
  's4.el.sync.source.local-session': 'Session merge',
  's4.el.sync.source.cloud-pull': 'Cloud pull',
  's4.el.sync.source.cloud-sync': 'Cloud sync',
  's4.el.sync.report.mergeFailed': 'merge failed',
  's4.el.sync.report.refusedPayload':
    'This backup is not one this app can read. Nothing was changed.',
  's4.el.sync.report.refusedStorage':
    'The device could not write the merged data. Nothing was changed.',
  's4.el.sync.report.technical': 'Technical detail',
  's4.el.sync.report.refused': 'Refused: ⁨{error}⁩. Nothing was changed.',
  's4.el.sync.report.sep': ', ',
  's4.el.sync.report.added': '{n} added',
  's4.el.sync.report.updated': '{n} updated',
  's4.el.sync.report.removed': '{n} removed by a deletion',
  's4.el.sync.report.rescheduled':
    '{count, plural, one {# card rescheduled} other {# cards rescheduled}}',
  's4.el.sync.report.tables': '{count, plural, one {# table} other {# tables}}',
  's4.el.sync.report.inSync': 'Already in sync (⁨{tables}⁩ checked)',
  's4.el.sync.report.across': '{parts} across ⁨{tables}⁩',
  's4.el.sync.conflicts.summary':
    '{count, plural, one {# conflict} other {# conflicts}} settled by newest edit',
  's4.el.sync.conflicts.explain':
    'Both devices changed the same record and the newer edit won. The older version was not kept.',
  's4.el.sync.conflicts.count': '{count, plural, one {# conflict} other {# conflicts}}',
  's4.el.sync.conflicts.both':
    "{incoming} took the other device's version, {local} kept this device's",
  's4.el.sync.conflicts.incoming': "the other device's version won",
  's4.el.sync.conflicts.local': "this device's version won",
  's4.el.sync.conflicts.group': '{n}, {won}. Fields: ⁨{fields}⁩',
  's4.el.inspect.intro':
    'Inspect first to compare table counts. Inspection never changes your data. Counts are not predicted merge inserts, updates or deletes, and do not prove row or foreign-key validity.',
  's4.el.inspect.inspecting': 'Inspecting…',
  's4.el.inspect.button': 'Inspect backup',
  's4.el.inspect.failed': 'Inspection failed: ⁨{error}⁩',
  's4.el.inspect.summary':
    'Version ⁨{version}⁩. Export timestamp (from file): ⁨{exportedAt}⁩. {count, plural, one {# incoming row} other {# incoming rows}}.',
  's4.el.inspect.notProvided': 'not provided',
  's4.el.inspect.none': 'none',
  's4.el.inspect.replaceWarn': 'Full Replace clears local data, including omitted tables.',
  's4.el.inspect.omitted':
    'Omitted non-device-local tables: ⁨{tables}⁩. Their local rows will be cleared by Full Replace, even if absent from the file.',
  's4.el.inspect.mismatch':
    'This file failed its integrity check. Damaged or edited tables: ⁨{tables}⁩. Restore is disabled. Export a fresh backup and try again.',
  's4.el.inspect.verified':
    'Integrity check passed for {count, plural, one {# table} other {# tables}}.',
  's4.el.inspect.unavailable':
    'Tables with rows are unavailable in this installation: ⁨{tables}⁩. Restore is disabled here. Update the installation before trying again.',
  's4.el.inspect.localOnly':
    'Device-local tables stay on this device. Incoming rows for them are ignored. Local AI endpoint settings and credentials also stay local. No row contents are shown here.',
  's4.el.inspect.caption': 'Table counts, not a restore simulation',
  's4.el.inspect.col.table': 'Table',
  's4.el.inspect.col.incoming': 'Incoming',
  's4.el.inspect.col.local': 'Local now',
  's4.el.inspect.tag.protected': '(device-local, preserved)',
  's4.el.inspect.tag.omitted': '(omitted)',
  's4.el.inspect.cell.unavailable': 'unavailable',
  's4.el.inspect.note': 'Local counts can change after inspection. Restore revalidates the file.',
  's4.el.inspect.processing': 'Processing…',
  's4.el.inspect.merge': 'Smart Merge',
  's4.el.inspect.replace': 'Full Replace…',
  's4.el.inspect.destructive':
    'Full Replace is destructive. It clears non-device-local tables before loading this file.',
  's4.el.inspect.typeConfirm': 'Type REPLACE to confirm',
  's4.el.inspect.replaceAll': 'Replace all data (destructive)',
  's4.el.inspect.keepLocal': 'Keep local data',
  's4.el.preview.aria': 'Import preview',
  's4.el.preview.newDeck': 'A new deck will be created: ⁨{name}⁩',
  's4.el.preview.firstCards': 'First cards',
  's4.el.preview.typeCard': '{type} card',
  's4.el.preview.whyRefused': 'Why cards would be refused',
  's4.el.preview.importing': 'importing…',

  // ---- localized load/write failure sentences ----
  's4.el.failure.loadTitle': "Couldn't load {what}.",
  's4.el.failure.writeTitle': "Couldn't save {what}.",
  's4.el.failure.what.this': 'this',
  's4.el.failure.what.change': 'that change',
  's4.el.failure.what.decks': 'your decks',
  's4.el.failure.recovery.offline':
    'Showing what was already loaded. Reconnect and retry — nothing was lost.',
  // One clause that does not name the action: this is the default remedy for every
  // server-classified failure, and it sits beside a retry control that already says "Try again".
  's4.el.failure.recovery.server': 'Wait a moment.',
  // A 404 is not a slow server: the item is gone, so retrying the same write cannot help.
  // The words follow the classification in packages/core/src/errors ("Go back and try again...").
  's4.el.failure.recovery.not_found':
    'Go back and refresh the list. If it keeps happening, the item may have been removed.',
  's4.failure.remedy.motivation':
    'Nothing on this page was changed, and nothing you typed was sent.',
  's4.failure.remedy.projects':
    'Your projects were not changed: nothing was created, renamed or deleted.',
  's4.failure.remedy.difficulty': 'No numbers are shown until this loads, and nothing was changed.',
  's4.failure.remedy.physiology': 'Nothing in your log was changed or lost.',
  's4.el.failure.recovery.validation': 'Check the highlighted fields and try again.',
  's4.el.failure.recovery.unauthorized': 'Sign in again, then continue where you left off.',
  's4.el.failure.recovery.timeout': 'Try again — a retry is usually faster than the first attempt.',
  's4.el.failure.recovery.storage':
    'Free up storage or close other tabs, then try again. Your work in the current session is safe.',
  's4.el.failure.recovery.rate_limited':
    'Wait a moment, then try again. It will retry by itself after the pause.',
  's4.el.failure.recovery.conflict':
    'Refresh to see the newest version, then make your change again.',
  's4.el.failure.recovery.too_large':
    'Make it smaller or split it, then try again. Retrying as it is will not help.',
  // The same rule as `recovery.server`: the retry control beside the sentence is the one place the
  // action is named, so the sentence keeps only the part the control cannot say.
  's4.el.failure.recovery.unknown': 'If it repeats, copy the details below and report it.',

  // ---- the taxonomy's own titles: a crash callout names the failure itself, not the action ----
  // Each English value is core's `COPY[code].title` character for character (pinned by
  // apps/web/tests/errors-ar-i18n.test.ts); the recovery half above is the same taxonomy's second
  // sentence and was already keyed.
  's4.el.failure.title.offline': "You're offline",
  's4.el.failure.title.server': 'The server hit a problem',
  's4.el.failure.title.not_found': "That item doesn't exist (or was deleted)",
  's4.el.failure.title.validation': 'That input needs a small fix',
  's4.el.failure.title.unauthorized': 'You need to sign in for this',
  's4.el.failure.title.timeout': 'This took too long',
  's4.el.failure.title.storage': "Couldn't save to this device",
  's4.el.failure.title.rate_limited': 'Too many requests right now',
  's4.el.failure.title.conflict': 'This changed somewhere else',
  's4.el.failure.title.too_large': 'That is too large to send',
  's4.el.failure.title.unknown': 'Something unexpected happened',
  's4.el.failure.reload': 'Reload the page',
  // The kit's own retry action: `s4.failure.retry` is the same sentence in lane s4-s50, which the
  // shared UI surface does not load, and a boundary inside the kit cannot depend on a lane the kit
  // does not paint. Same wording, so the two cannot read differently.
  's4.el.failure.retry': 'Try again',
  's4.el.failure.problemCode': 'Problem code: {code}',
  's4.el.failure.reportIfRepeats': 'Report this if it repeats.',

  // ---- analytics units and the insights section ----
  's4.el.analytics.unit.seconds': '{n}s',
  's4.el.analytics.forecast.axisDays': 'in {count, plural, one {# day} other {# days}}',
  's4.el.insights.title': 'What helps you learn',
  's4.el.insights.subtitle':
    'Correlations between your logged sleep, exercise, mood and focus — and your outcomes.',
  's4.el.insights.fewDays':
    'Only {count, plural, one {# day} other {# days}} with review data so far.',
  's4.el.insights.crunching': 'Crunching your logs…',
  's4.el.insights.updating': 'Updating…',
  's4.el.insights.loadError': 'Could not load insights.',
  's4.el.insights.retry': 'Retry',
  's4.el.insights.empty': 'Log sleep, exercise or mood to see links.',
  's4.el.insights.pairsOther': 'Other tracked pairs',
  's4.el.insights.pairs': 'Tracked pairs',

  // ---- server-reported labels and reasons ----
  's4.el.platformServer.sample.sameOrigin': 'a same-origin GET from the app',
  's4.el.platformServer.sample.crossSite': 'a cross-site POST with a token',
  's4.el.platformServer.sample.wrongType': 'a JSON POST with the wrong content type',
  's4.el.platformServer.reason.not-retryable': 'not retryable',
  's4.el.platformServer.reason.attempts-exhausted': 'attempts used up',
  's4.el.platformServer.reason.host-not-allowed': 'host not allowed',
  's4.el.platformServer.reason.token-not-configured': 'no token configured',
  's4.el.platformServer.reason.token-required': 'token required',
  's4.el.platformServer.reason.json-required': 'JSON required',
  's4.el.platformServer.reason.cross-site-write': 'cross-site write',
  's4.el.platformServer.reason.origin-null': 'null origin',
  's4.el.platformServer.reason.cross-origin-write': 'write from another origin',
  's4.el.platformServer.redactionRule':
    'Every fragment the secret list names is replaced with {token}',
  's4.el.platformServer.unit.ms': '{ms} ms',
  's4.el.platformServer.reason.type-mismatch': 'event type not subscribed',
  's4.el.platformServer.reason.rejected-by-filter': 'rejected by its filter',
  's4.el.probe.push.reason.prune': 'the push service says this endpoint no longer exists',
  's4.el.probe.push.reason.keep': 'a failure that may pass, so the subscription stays',

  // ---- /forms settings and fields editor ----
  's4.el.forms.settings.notifications': 'Notifications and files',
  's4.el.forms.settings.whenResponse': 'When a response arrives',
  's4.el.forms.settings.digest': 'In a daily digest',
  's4.el.forms.settings.asArrives': 'As each response arrives',
  's4.el.forms.settings.deliveryNote':
    'Delivery follows your Notification Center settings (channel: Form responses): quiet hours, do not disturb and the daily cap all apply.',
  's4.el.forms.settings.uploads': 'File uploads',
  's4.el.forms.settings.save': 'Save settings',
  's4.el.forms.settings.digestHint':
    'A digest is one note a day with the count. Notes never contain answers.',
  's4.el.forms.settings.digestHour': 'Digest hour (0 to 23, your clock)',
  's4.el.forms.settings.acceptFiles': 'Accept files',
  's4.el.forms.settings.filesPerResponse': 'Files per response',
  's4.el.forms.settings.largestFile': 'Largest file (MB)',
  's4.el.forms.settings.dailyCap': 'Daily storage cap for this form (MB)',
  's4.el.forms.fields.none': 'No fields yet. Add one below.',
  's4.el.forms.fields.save': 'Save field',
  's4.el.forms.fields.addOne': 'Add a field',
  's4.el.forms.fields.allOnForm':
    'Every writable property of this database is already on the form.',
  's4.el.forms.fields.add': 'Add field',
  's4.el.forms.fields.helpLabel': 'Help text',
  's4.el.forms.fields.longest': 'Longest answer (characters)',
  's4.el.forms.fields.smallest': 'Smallest value',
  's4.el.forms.fields.largest': 'Largest value',
  's4.el.forms.fields.mostOptions': 'Most options a person can choose',
  's4.el.forms.fields.nameHint': 'Leave empty to use the property name.',

  // ---- /metrics ----
  's4.el.metrics.lineChart': 'Daily values line chart',
  's4.el.metrics.loading': 'Loading your metrics…',
  's4.el.metrics.tracked.aria': 'Tracked time metrics',
  's4.el.metrics.tracked.title': 'Tracked time',
  's4.el.metrics.window.weeks': 'last {count, plural, one {# week} other {# weeks}}',
  's4.el.metrics.tracked.emptyTitle': 'No tracked time yet',
  's4.el.metrics.tracked.emptyBody':
    'Track a session from a task or a focus run — the daily totals plot themselves here.',
  's4.el.metrics.stat.total': 'Total',
  's4.el.metrics.stat.activeDays': 'Active days',
  's4.el.metrics.stat.avgPerDay': 'Avg / active day',
  's4.el.metrics.stat.bestDay': 'Best day',
  's4.el.metrics.tracked.dailyTitle':
    'Daily tracked time (last {count, plural, one {# day} other {# days}})',
  's4.el.metrics.tracked.heatmap': 'Activity heatmap',
  's4.el.metrics.tracked.heatmapAria': 'Tracked-time activity heatmap, one column per week',
  's4.el.metrics.tracked.cell': '{day}: {value}',
  's4.el.metrics.tracked.windowEmpty': 'The window is empty — nothing to shade yet.',
  's4.el.metrics.streak':
    'Streak: {current, plural, one {# day} other {# days}} · longest {longest, plural, one {# day} other {# days}}',
  's4.el.metrics.reviews.aria': 'Review metrics',
  's4.el.metrics.reviews.title': 'Reviews',
  's4.el.metrics.reviews.emptyTitle': 'No reviews logged yet',
  's4.el.metrics.reviews.emptyBody':
    'Run a review session — daily volume shows up here with the same honest plots.',
  's4.el.metrics.reviews.dailyTitle':
    'Daily reviews (last {count, plural, one {# day} other {# days}})',
  's4.el.metrics.reviews.heatmap': 'Review heatmap',
  's4.el.metrics.reviews.heatmapAria': 'Review activity heatmap, one column per week',
  's4.el.metrics.reviews.cell': '{day}: {count, plural, one {# review} other {# reviews}}',
  's4.el.metrics.evaluation.aria': 'Daily evaluation',
  's4.el.metrics.evaluation.title': 'Daily evaluation',
  's4.el.metrics.evaluation.hint': 'Rate a day below and the stars land here.',
  's4.el.metrics.consistency.aria': 'Consistency',
  's4.el.metrics.consistency.title': 'Consistency',
  's4.el.metrics.consistency.body':
    'Every day your streak counted, and every day a freeze or a pause covered it.',
  's4.el.metrics.consistency.open': 'Open consistency',
  's4.el.metrics.duration.minutes': '{count, plural, one {#m} other {#m}}',
  's4.el.metrics.duration.hours': '{count, plural, one {#h} other {#h}}',
  's4.el.metrics.duration.hoursMinutes':
    '{hours, plural, one {#h} other {#h}} {minutes, plural, one {#m} other {#m}}',

  // ---- /exam-profiles, /srl, /skills, /triage, /world/coins ----
  's4.el.examProfiles.created': 'Profile created. Edit it before you sit a paper against it.',
  's4.el.examProfiles.importedCopy': 'Imported as a copy of the bundled starting point {preset}.',
  's4.el.examProfiles.imported': 'Profile imported.',
  's4.el.examProfiles.reportTitle': 'Nothing was imported. The file breaks these rules:',
  's4.el.examProfiles.reportUnreadable': 'The file could not be read as a profile document.',
  's4.el.examProfiles.yourProfiles': 'Your profiles',
  's4.el.examProfiles.loadFailed': 'Profiles could not be loaded.',
  's4.el.examProfiles.empty': 'No profiles yet. Start from one of the bundled shapes below.',
  's4.el.examProfiles.meta': '⁨{region}⁩ - version ⁨{version}⁩',
  's4.el.examProfiles.metaFrom': ' - from ⁨{preset}⁩',
  's4.el.examProfiles.export': 'Export',
  's4.el.examProfiles.exportAria': 'Download ⁨{name}⁩ as a profile file',
  's4.el.examProfiles.bundledTitle': 'Start from a bundled shape',
  's4.el.examProfiles.bundledBody':
    "Every one is an editable starting point, not an official exam format. Check the exam board's current published rules before relying on its numbers.",
  's4.el.examProfiles.useThis': 'Use this',
  's4.el.examProfiles.createAria': 'Create a profile from ⁨{name}⁩',
  's4.el.examProfiles.importTitle': 'Import a profile file',
  's4.el.examProfiles.importBody':
    'A file exported from another workspace, or published by a colleague.',
  's4.el.examProfiles.importAria': 'Import a profile file',
  's4.el.srl.badge.zimmerman': 'Zimmerman (2000)',
  's4.el.srl.badge.copes': 'COPES Architecture',
  's4.el.srl.badge.volition': 'Volitional Control',
  's4.el.srl.badge.weiner': 'Weiner Attribution',
  's4.el.srl.badge.fsrs': 'FSRS Regulatory Deck',
  's4.el.skills.badge.pocock': 'Matt Pocock /skills',
  's4.el.skills.badge.linter': 'AGENTS.md Linter',
  's4.el.skills.badge.ericsson': 'Ericsson (1993)',
  's4.el.skills.foundations.title': 'Autonomous Agent Engineering & Learning Science Foundations',
  's4.el.skills.foundations.spine.title': 'The Idea-to-Ship Spine (Pocock 2024)',
  's4.el.skills.foundations.spine.body':
    'Rather than unstructured code generation, elite engineering workflows follow a disciplined pipeline: interview the design tree until ambiguity is zero (/grill-me), formalize constraints in a specification (/to-spec), decompose into atomic 1-change tickets (/to-tickets), and enforce architectural invariants (/code-review).',
  's4.el.skills.foundations.practice.title': 'Deliberate Practice at the Boundary (Ericsson 1993)',
  's4.el.skills.foundations.practice.body':
    'Passive repetition reinforces existing comfort zones. True skill mastery demands deliberate practice: isolating core bottlenecks, constructing micro-drills at the Zone of Proximal Development (ZPD) boundary, and receiving immediate diagnostic feedback before chunking into high-level mental representations.',
  's4.el.skills.foundations.gates.title': 'Zero-Regression Invariant Gates (AGENTS.md)',
  's4.el.skills.foundations.gates.body':
    'Autonomous systems require strict invariant enforcement: absolute runtime neutrality across Web, Android, and Desktop, transactional database writes, single-path FSRS grading (Rule 7), append-only revlogs, and zero raw fetch calls in presentation components.',
  's4.el.triage.highlights': 'Highlights',
  's4.el.triage.emptyTitle': 'Nothing left to triage',
  's4.el.triage.emptyDecided':
    '{count, plural, one {# decided.} other {# decided.}} New highlights show up here as you read.',
  's4.el.triage.empty': 'New highlights show up here as you read.',
  's4.el.triage.position': '{current} of {total}',
  's4.el.triage.remaining': ' · {count, plural, one {# left} other {# left}}',
  's4.el.triage.percentDecided': '{percent}% decided',
  's4.el.triage.action.keep': 'Keep',
  's4.el.triage.action.skip': 'Skip',
  's4.el.triage.action.discard': 'Discard',
  's4.el.triage.action.back': 'Back',
  's4.el.triage.discardNote':
    'A discard is restorable from the Discarded filter on the highlights page.',
  's4.el.triage.toastFailed': 'That decision did not save',
  's4.el.worldCoins.reason.verifiedReview': 'Verified review',
  's4.el.worldCoins.reason.verifiedFocusBlock': 'Verified focus block',
  's4.el.worldCoins.reason.marketPurchase': 'Marketplace purchase',
  's4.el.worldCoins.reason.dailyStudyGoal': 'Daily study goal',
  's4.el.worldCoins.reason.welcomeBonus': 'Welcome bonus',
  's4.el.worldCoins.reason.arenaSession': 'Arena session',
  's4.el.worldCoins.reason.studyQuestReward': 'Study quest reward',
  's4.el.worldCoins.loadMoreFailed': 'Could not load more',
  's4.el.worldCoins.loadMoreFailedBody':
    'The loaded history is still here — try again in a moment.',
  's4.el.worldCoins.backToWorld': 'Back to world',
  's4.el.worldCoins.unavailable': 'Coin history unavailable',
  's4.el.worldCoins.unavailableBody':
    'The signed ledger could not be loaded. Check the connection and try again.',
  's4.el.worldCoins.retry': 'Retry',
  's4.el.worldCoins.emptyTitle': 'No coin movements yet',
  's4.el.worldCoins.emptyBody':
    'Verified reviews and focus sessions earn study coins — they will show up here, signed and in order.',
  's4.el.worldCoins.amount.positive': '+{amount}',
  's4.el.worldCoins.amount.negative': '-{amount}',
  's4.el.worldCoins.balance': 'Balance: {balance}',
  's4.el.worldCoins.loadingMore': 'Loading…',
  's4.el.worldCoins.loadMore': 'Load more',

  // ---- /cognitive-load, /free-recall, /interactivity, /threshold, /pretest, /successive-relearning, /exam-prep, /readiness ----
  's4.el.cognitiveLoad.badge.sweller': 'Sweller Tripartite Load',
  's4.el.cognitiveLoad.badge.flow': 'Csikszentmihalyi Flow',
  's4.el.cognitiveLoad.badge.paas': 'Paas 2D Efficiency',
  's4.el.cognitiveLoad.foundations.title': 'Cognitive Load Theory & Psychometric Foundations',
  's4.el.cognitiveLoad.foundations.sweller.title': '1. Sweller (1988, 2011) Tripartite Load',
  's4.el.cognitiveLoad.foundations.sweller.body':
    "Working memory is bounded by Nelson Cowan's 4-chunk limit (W ≤ 4 ± 1). Working memory is allocated across Intrinsic Load (element interactivity), Extraneous Load (presentation clutter), and Germane Load (schema abstraction). When total chunks exceed capacity, cognitive thrashing occurs.",
  's4.el.cognitiveLoad.foundations.paas.title': '2. Paas & Van Merriënboer (1993) 2D Efficiency',
  's4.el.cognitiveLoad.foundations.paas.body':
    'Instructional efficiency cannot be measured by accuracy alone. The 2D metric E = (z(Performance) - z(Mental Effort)) / √2 compares standardized recall performance against subjective mental effort. High performance achieved with low effort reflects automated schema fluency.',
  's4.el.cognitiveLoad.foundations.pollock.title': '3. Pollock Isolated-Elements Scaffolding',
  's4.el.cognitiveLoad.foundations.pollock.body':
    'When element interactivity exceeds Cowan capacity, attempting full problem synthesis guarantees cognitive collapse. Pollock, Chandler & Sweller (2002) prove that staging learning through Isolated Elements → Pairwise Coupling → Systemic Synthesis allows working memory to construct intermediate schemas without overload.',
  's4.el.freeRecall.passageLabel':
    'Passage to learn (at least {count, plural, one {# character} other {# characters}})',
  's4.el.freeRecall.start': 'Start studying',
  's4.el.freeRecall.hide': 'Hide it and recall',
  's4.el.freeRecall.recallLabel': 'Write everything you remember',
  's4.el.freeRecall.check': 'Check my recall',
  's4.el.freeRecall.round':
    'Round {round}: {score}/100 ({band}). {recalled, plural, one {# recalled} other {# recalled}}, {partial, plural, one {# partial} other {# partial}}, {missed, plural, one {# missed} other {# missed}}.',
  's4.el.freeRecall.checkSentences': 'Check these sentences',
  's4.el.freeRecall.next': 'Next: {action}. {reason} Suggested wait: {wait}.',
  's4.el.freeRecall.reread': 'Re-read and try again',
  's4.el.freeRecall.emptyTitle': 'Paste a passage to begin',
  's4.el.freeRecall.handoff.add':
    'Explain the {count, plural, one {# gap} other {# gaps}} (add to Elaborative Interrogation)',
  's4.el.freeRecall.handoff.sent': 'Added to Elaborative Interrogation',
  's4.el.freeRecall.wait.hours': '{count, plural, one {# h} other {# h}}',
  's4.el.freeRecall.wait.minutes': '{count, plural, one {# min} other {# min}}',
  's4.el.interactivity.badge.sweller': 'Sweller CLT (1988, 2011)',
  's4.el.interactivity.badge.pollock': 'Pollock Scaffold (2002)',
  's4.el.interactivity.badge.paas': 'Paas Efficiency (1992)',
  's4.el.interactivity.card.interactivity.title': 'Element Interactivity',
  's4.el.interactivity.card.interactivity.body':
    'Material with high element interactivity requires multiple interacting elements to be held simultaneously in working memory. Without schema chunking, total cognitive load exceeds Cowan’s capacity limit (4 chunks), causing cognitive paralysis.',
  's4.el.interactivity.card.isolated.title': 'Isolated-Elements Effect',
  's4.el.interactivity.card.isolated.body':
    'Pollock et al. (2002) proved that presenting constituent elements in isolation first, followed by pairwise coupling and systemic integration, enables novices to acquire complex schemas that would otherwise be impossible to process simultaneously.',
  's4.el.interactivity.card.paas.title': 'Paas Efficiency Metric',
  's4.el.interactivity.card.paas.body':
    'Instructional efficiency E = (Z_P - Z_R) / √2 balances objective test performance against subjective mental effort. High performance achieved with low effort indicates optimal schema automation.',
  's4.el.threshold.badge.gateways': 'Meyer & Land (2003) Gateways',
  's4.el.threshold.badge.oscillation': 'Liminal Oscillation Tracker',
  's4.el.threshold.badge.mimicry': 'Mimicry Boundary Probes',
  's4.el.threshold.foundations.title': 'Threshold Concepts & Troublesome Knowledge Foundations',
  's4.el.threshold.foundations.portal.title': 'The Portal Metaphor',
  's4.el.threshold.foundations.portal.body':
    'Threshold concepts are transformative doorways. Once crossed, a learner cannot see the world the same way again (irreversibility), and previously disconnected ideas suddenly crystallize into a coherent structure (integrative).',
  's4.el.threshold.foundations.liminal.title': 'The Liminal Space',
  's4.el.threshold.foundations.liminal.body':
    'The unstable transitional corridor where learners oscillate between naive common-sense intuitions and new disciplinal lenses. Learners here often get "stuck" and require targeted ontological scaffolding.',
  's4.el.threshold.foundations.mimicry.title': 'Ritualized Mimicry (Perkins 1999)',
  's4.el.threshold.foundations.mimicry.body':
    'Novices copy surface mathematical notation or buzzwords without understanding the underlying reality. Stress-testing with perturbed boundary problems breaks mimicry and demands genuine conceptual synthesis.',
  's4.el.pretest.loadFailed': 'Could not load pretest candidates',
  's4.el.pretest.loadFailedBody': 'The ranking endpoint did not respond. Try again in a moment.',
  's4.el.pretest.emptyTitle': 'No young cards to pretest yet',
  's4.el.pretest.emptyBody':
    'The protocol targets new material (stability < 3 days). Import or create cards, then come back.',
  's4.el.pretest.protocolLabel': 'Protocol:',
  's4.el.successiveRelearning.badge.rawson': 'Rawson & Dunlosky (2012)',
  's4.el.successiveRelearning.badge.utility': 'd > 1.5 Utility',
  's4.el.successiveRelearning.badge.savings': 'Ebbinghaus Savings Method',
  's4.el.successiveRelearning.foundations.title':
    'Successive Relearning & Memory Durability Science',
  's4.el.successiveRelearning.foundations.criterion.title': '1. The Criterion-Dropout Rule:',
  's4.el.successiveRelearning.foundations.criterion.body':
    'Rather than fixed repetitions, items are tested until recalled correctly to criterion (e.g., 2 consecutive successes), ensuring equal cognitive mastery before spacing.',
  's4.el.successiveRelearning.foundations.deceleration.title': '2. Forgetting Rate Deceleration:',
  's4.el.successiveRelearning.foundations.deceleration.body':
    'Each successful spaced relearning wave flattens the forgetting trajectory: λₙ = λ₀ · (1 + 0.45n)⁻⁰·⁸⁵, increasing stability from days to months.',
  's4.el.successiveRelearning.foundations.savings.title': '3. Empirical Savings Method:',
  's4.el.successiveRelearning.foundations.savings.body':
    'Hermann Ebbinghaus’s (1885) canonical metric tracks trials saved: relearning takes drastically fewer trials while strengthening deep schema consolidation.',
  's4.el.modelEstimate': 'Model estimate',

  // ---- /interleaving, /self-explanation, /world ----
  's4.el.interleaving.badge.rohrer': 'Rohrer (2007)',
  's4.el.interleaving.badge.kornell': 'Kornell-Bjork (2008)',
  's4.el.interleaving.badge.matrix': 'Contrast Matrix',
  's4.el.interleaving.foundations.title':
    'Learning Science Foundations: Why Shuffling Beats Blocking',
  's4.el.interleaving.foundations.interleaving.title':
    'Interleaving & Discrimination (Rohrer & Taylor 2007)',
  's4.el.interleaving.foundations.interleaving.body':
    'Blocked practice (AAA-BBB-CCC) lets learners key on surface templates — the solution recipe is cued by the story. Shuffled practice (ABC-CAB-BCA) forces category selection on every item, so learners must learn which principle fits, not just how to execute it. Test scores roughly doubled despite worse practice-phase accuracy.',
  's4.el.interleaving.foundations.induction.title':
    'Inductive Category Learning (Kornell & Bjork 2008)',
  's4.el.interleaving.foundations.induction.body':
    'Interleaving beats massing even for pure induction — learning artists’ styles, structural formulas, or problem types — while learners consistently predict the opposite. The metacognitive illusion this studio surfaces: hard-feeling shuffled practice is the condition that transfers.',
  's4.el.interleaving.foundations.surface.title':
    'Surface vs Structural Features (Gick & Holyoak 1983)',
  's4.el.interleaving.foundations.surface.body':
    'Analogical transfer requires inducing a schema over relational, structural features rather than surface features. This curriculum counter-balances three story families across four deep structures, so the surface can never predict the solution — mirroring Rohrer et al.’s (2014) superficially-similar design.',
  's4.el.selfExplanation.badge.chi': 'Chi et al. (1989)',
  's4.el.selfExplanation.badge.aleven': 'Aleven (2002)',
  's4.el.selfExplanation.badge.renkl': 'Renkl Inversion',
  's4.el.selfExplanation.foundations.title':
    'Learning Science Foundations: Generative Schema Construction',
  's4.el.selfExplanation.foundations.chi.title': 'The Self-Explanation Effect (Chi et al. 1989)',
  's4.el.selfExplanation.foundations.chi.body':
    'Learners who actively generate justifications linking problem-solving actions to domain principles develop significantly deeper conceptual models and achieve superior transfer compared to those who merely reread worked solutions.',
  's4.el.selfExplanation.foundations.aleven.title':
    'Rule Naming & Cognitive Tutoring (Aleven & Koedinger 2002)',
  's4.el.selfExplanation.foundations.aleven.body':
    'Requiring students to explicitly state the mathematical theorem, axiom, or invariant governing each derivation step forces deliberate retrieval and suppresses shallow, heuristic guessing.',
  's4.el.selfExplanation.foundations.renkl.title':
    'Schema Inversion & Boundary Testing (Renkl 2002)',
  's4.el.selfExplanation.foundations.renkl.body':
    'Asking "What if this condition did not hold? What would break?" converts passive acceptance into active structural verification, cementing the necessary and sufficient preconditions of knowledge.',
  's4.el.world.loading': 'Loading world…',
  's4.el.world.canvas.label':
    'Interactive study island. Use the Discover the island panel for keyboard navigation.',
  's4.el.world.category.all': 'All',
  's4.el.world.category.character': 'Scholars',
  's4.el.world.category.companion': 'Companions',
  's4.el.world.category.accessory': 'Gear',
  's4.el.world.category.tree': 'Trees',
  's4.el.world.category.decor': 'Decor',
  's4.el.world.category.timerTheme': 'Timers',
  's4.el.world.toast.saveBlockFailed': 'Could not save this focus block',
  's4.el.world.toast.purchaseFailed': 'Purchase failed',
  's4.el.world.toast.equipFailed': 'Could not equip',
  's4.el.world.toast.saveSettingFailed': 'Could not save your {setting}',
  's4.el.world.toast.saveSettingRollback': 'Your previous choice is back.',
  's4.el.world.toast.saveSettingSession': 'It applies for this session only.',
  's4.el.world.setting.leafColor': 'leaf color',
  's4.el.world.setting.timerTheme': 'timer theme',
  's4.el.world.setting.viewMode': 'view mode',
  's4.el.world.setting.soundscape': 'soundscape',
  's4.el.world.equipNoSlot': '{name} has no slot to wear it in',
  's4.el.world.coins': 'Coins',
  's4.el.world.unavailable': 'World data unavailable',
  's4.el.world.unavailableBoth': 'The forest state and the marketplace could not be loaded.',
  's4.el.world.unavailableState': 'The forest state could not be loaded. The marketplace loaded.',
  's4.el.world.unavailableMarket': 'The marketplace could not be loaded. Your forest state loaded.',
  's4.el.world.tryAgain': 'Try again',
  's4.el.world.tabs.label': '3D World Navigation',
  's4.el.world.tabs.world': '3D Forest & Timers',
  's4.el.world.tabs.market': 'Marketplace',
  's4.el.world.tabs.plots': 'Planted Forest ({count})',
  's4.el.world.stillWorld':
    'Your forest has {trees, plural, one {# planted tree} other {# planted trees}} and {coins, plural, one {# Study Coin} other {# Study Coins}}. The 3D scene is paused on this display.',
  's4.el.world.show3d': 'Show the 3D world',
  's4.el.world.viewMode.third_person': 'Third Person',
  's4.el.world.viewMode.diorama': 'Diorama',
  's4.el.world.viewMode.hybrid': 'Hybrid',
  's4.el.world.viewModeLabel': '{mode} Mode',
  's4.el.world.thirdPerson': 'Third-Person (WASD)',
  's4.el.world.orbit': 'Orbit Diorama',
  's4.el.world.enableSound': 'Enable soundscape',
  's4.el.world.muteSound': 'Mute soundscape',
  's4.el.world.start': 'Start',
  's4.el.world.pause': 'Pause',
  's4.el.world.resetTimer': 'Reset focus timer',
  's4.el.world.panel.timerTheme': '3D Timer Theme',
  's4.el.world.chip.timerThemeLabel': '3D timer theme',
  's4.el.world.theme.tree': 'Growing Tree',
  's4.el.world.theme.hourglass': 'Hourglass',
  's4.el.world.theme.campfire': 'Campfire',
  's4.el.world.theme.clockwork': 'Clockwork',
  's4.el.world.theme.crystal': 'Mystic Crystal',
  's4.el.world.panel.sprints': 'Study Sprints',
  's4.el.world.chip.sprintLabel': 'Focus sprint duration',
  's4.el.world.sprint.pomodoro': 'Pomodoro (25m)',
  's4.el.world.sprint.deep': 'Deep Focus (50m)',
  's4.el.world.sprint.sprint': 'Sprint (15m)',
  's4.el.world.sprint.power': 'Power Hour (60m)',
  's4.el.world.chip.treeForBlock': 'Tree for the next block',
  's4.el.world.sprints.note':
    'Completing a verified study block earns {coins, plural, one {# Study Coin} other {# Study Coins}} and plants a permanent tree in your 3D sanctuary.',
  's4.el.world.panel.scholar': 'Active Scholar',
  's4.el.world.field.character': 'Character:',
  's4.el.world.field.headwear': 'Headwear:',
  's4.el.world.field.handheld': 'Handheld:',
  's4.el.world.field.companion': 'Companion:',
  's4.el.world.none': 'None',
  's4.el.world.dismissCompanion': 'Dismiss companion',
  's4.el.world.openMarket': 'Open Marketplace',
  's4.el.world.chip.marketCategory': 'Marketplace category',
  's4.el.world.marketEmptyTitle': 'Nothing in this aisle',
  's4.el.world.marketEmptyBody': 'The marketplace has no items in this category yet.',
  's4.el.world.previewAria': 'Preview {name} in 3D',
  's4.el.world.free': 'Free',
  's4.el.world.preview': 'Preview',
  's4.el.world.equipped': 'Equipped',
  's4.el.world.equip': 'Equip',
  's4.el.world.owned': 'Owned',
  's4.el.world.buy': 'Buy',
  's4.el.world.needMore': 'Need {count, plural, one {# more} other {# more}}',
  's4.el.world.plotsEmptyTitle': 'No trees planted yet',
  's4.el.world.plotsEmptyBody':
    'Complete verified focus sessions in the 3D World to grow your forest sanctuary.',
  's4.el.world.plot.duration': 'Duration: {count, plural, one {# min} other {# mins}}',
  's4.el.world.plot.planted': 'Planted: {date}',
  's4.el.world.rarity.common': 'Common',
  's4.el.world.rarity.rare': 'Rare',
  's4.el.world.rarity.epic': 'Epic',
  's4.el.world.rarity.legendary': 'Legendary',
  's4.el.metrics.value': '{value}',

  // ---- /elaborative-interrogation: the four refusals its own handlers raise ----
  's4.el.interrogation.noFacts':
    'No sentence-length facts found. Use full sentences of {min} to {max} words.',
  's4.el.interrogation.extractionFailed': 'Extraction failed. Try again.',
  's4.el.interrogation.gradingFailed': 'Grading failed. Try again.',
  's4.el.interrogation.exportFailed': 'Export failed. Try again.',
  's4.el.interrogation.title':
    'Elaborative interrogation',
  's4.el.interrogation.subtitle':
    'Explain why each fact is true. Explaining beats re-reading.',
  's4.el.interrogation.calibration':
    'Calibration over {count, plural, one {# attempt} other {# attempts}}',
  's4.el.interrogation.bias.mean':
    'Mean bias',
  's4.el.interrogation.bias.points':
    'points',
  's4.el.interrogation.bias.averageError':
    'average error',
  's4.el.interrogation.checks':
    'Fact bank checks',
  's4.el.interrogation.empty.none':
    'Add some study text to begin',
  's4.el.interrogation.empty.due':
    'Nothing due. Come back later.',
  's4.graph.title':
    'Knowledge Graph',
  's4.graph.subtitle':
    'Notes, skills, and adaptive prerequisite DAGs as one navigable web.',
  's4.graph.nav.constellation':
    '3D Constellation',
  's4.graph.nav.mindmap':
    'Mind Map Studio',
  's4.graph.view.label':
    'Graph view',
  's4.graph.view.web':
    'Force Web',
  's4.graph.view.prereq':
    'Prerequisite DAG and remedial',
  's4.graph.view.schema':
    'Ausubel schema studio',
  's4.graph.filters.hint':
    'Click node to inspect',
  's4.graph.kind.note':
    'Note nodes',
  's4.graph.kind.idea':
    'Idea nodes',
  's4.graph.kind.skill':
    'Skill nodes',
  's4.graph.kind.card':
    'Card nodes',
  's4.graph.empty.nodes.title':
    'No nodes yet',
  's4.graph.empty.nodes.body':
    'Capture notes or curriculum skills first; they appear here automatically.',
  's4.graph.prereq.heading':
    'Adaptive prerequisite flow',
  's4.graph.prereq.body':
    'Concept dependencies make sure you master foundational material before advanced units. When prerequisite recall slips, remedial pauses protect deeper learning.',
  's4.graph.prereq.placeholder.source':
    'Prerequisite (e.g. Linear Algebra)',
  's4.graph.prereq.placeholder.target':
    'Target (e.g. Neural Networks)',
  's4.graph.prereq.add':
    'Add prerequisite',
  's4.graph.prereq.error.title':
    'Could not add dependency',
  's4.graph.prereq.list':
    'Registered concept prerequisite chains',
  's4.graph.prereq.empty.title':
    'No prerequisite chains yet',
  's4.graph.prereq.empty.body':
    'Add dependencies above to enable remedial pauses.',
  's4.graph.prereq.remove.title':
    'Remove dependency',
  's4.graph.prereq.what':
    'the prerequisite chains',
  's4.graph.what.graph':
    'the knowledge graph',
  's4.graph.dialog.title':
    'Remove this prerequisite chain?',
  's4.graph.dialog.gates':
    'will no longer gate',
  's4.graph.dialog.pause':
    'the remedial pause disappears with it.',
  's4.graph.dialog.keep':
    'Keep chain',
  's4.graph.dialog.remove':
    'Remove the chain',
  's4.graph.remedial.heading':
    'Remedial check',
  's4.graph.remedial.below':
    'Below',
  's4.graph.remedial.body':
    'mastery on a prerequisite blocks the target until you refresh the foundation.',
  's4.graph.remedial.pick':
    'Pick a concept…',
  's4.graph.remedial.check':
    'Run this check',
  's4.graph.remedial.noChains':
    'No prerequisite chains registered yet; add dependencies above to enable remedial checks.',
  's4.graph.remedial.checking':
    'Checking prerequisites…',
  's4.graph.remedial.failed':
    'The check could not answer, so nothing was changed. Try again.',
  's4.graph.remedial.refresh':
    'Refresh foundation',
  's4.graph.remedial.openCourses':
    'Open courses',
  's4.graph.remedial.prereqs':
    'Prerequisites:',
  's4.graph.remedial.noData':
    '(no data)',
  's4.palace3d.title':
    '3D Memory Palace',
  's4.palace3d.subtitle':
    'Walk the loci of your memory palaces in three dimensions. Each pedestal is one of your palace\'s places.',
  's4.palace3d.viewMode.label':
    'Palace view mode',
  's4.palace3d.viewMode.studio':
    'Studio Workbench',
  's4.palace3d.viewMode.classic':
    'Classic Walker',
  's4.palace3d.loading.scene':
    'Loading the 3D scene…',
  's4.palace3d.placeholder.list':
    'Showing the palace list from your last visit while it refreshes.',
  's4.palace3d.what.palaces':
    'your palaces',
  's4.palace3d.what.scene':
    'this palace scene',
  's4.palace3d.defaultTitle':
    'Memory Palace',
  's4.palace3d.empty.palaces.title':
    'No memory palaces yet',
  's4.palace3d.empty.palaces.body':
    'Create a palace and place a few loci in it, then walk it here in 3D.',
  's4.palace3d.empty.palaces.action':
    'Build a palace',
  's4.palace3d.select.palace':
    'Palace to walk',
  's4.palace3d.select.room':
    'Room style',
  's4.palace3d.save':
    'Save layout',
  's4.palace3d.save.error.title':
    'Layout not saved',
  's4.palace3d.save.ok':
    'Layout saved, including your current position as the start.',
  's4.palace3d.save.preview':
    'Preview, not saved yet.',
  's4.palace3d.archetype.roman':
    'Roman villa',
  's4.palace3d.archetype.gallery':
    'Modern gallery',
  's4.palace3d.archetype.cyber':
    'Cyber sanctum',
  's4.palace3d.archetype.library':
    'Renaissance library',
  's4.palace3d.archetype.zen':
    'Zen monastery',
  's4.palace3d.meter.gain':
    'gain',
  's4.palace3d.meter.pan':
    'pan',
  's4.palace3d.controls.turnLeft':
    'Turn left (Q)',
  's4.palace3d.controls.forward':
    'Step forward (W)',
  's4.palace3d.controls.turnRight':
    'Turn right (E)',
  's4.palace3d.controls.left':
    'Step left (A)',
  's4.palace3d.controls.back':
    'Step back (S)',
  's4.palace3d.controls.right':
    'Step right (D)',
  's4.palace3d.loci.empty.title':
    'This palace has no loci yet',
  's4.palace3d.loci.empty.before':
    'Add places to it on the',
  's4.palace3d.loci.empty.link':
    'palace page.',
  's4.palace3d.loci.panel':
    'Loci',
  's4.palace3d.loci.card':
    'Linked card',
  's4.palace3d.loci.noCard':
    'No card linked',
}
