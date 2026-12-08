/**
 * Message keys owned by the workspace admin console (spec 15.09 RPT-001 with 11.18 DRS-001,
 * 15.09 DPA-001/DPA-002, 15.35 CSV-001/CSV-002, and 15.4 ADX-005). Add this lane's keys here,
 * in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'admin.intro':
    'What this workspace is doing right now: its health, where its content lives, the agreement it accepted, a member import, and the security policies that apply to everyone in it.',

  'admin.health.title': 'Workspace health',
  'admin.health.unreadable': 'The workspace health summary could not be read.',
  'admin.health.retry': 'Try again',
  'admin.health.computedAt': 'Computed at',
  'admin.health.unread':
    'Not read by this screen yet, so shown as unavailable rather than healthy:',
  'admin.health.state.healthy': 'Healthy',
  'admin.health.state.attention': 'Needs attention',
  'admin.health.state.unavailable': 'Unavailable',

  'admin.residency.title': 'Where your content lives',
  'admin.residency.refused': 'The region could not be read for this workspace.',
  'admin.sessions.title': 'Member sessions',
  'admin.sessions.body':
    'How many sessions each member has open, and when they were last active. Places and devices are never shown here.',
  'admin.sessions.refused': 'The session counts could not be read for this workspace.',
  'admin.sessions.active': 'Active sessions',
  'admin.sessions.lastActive': 'Last active',
  'admin.sessions.none': 'No active sessions',
  'admin.sessions.end': 'End sessions',
  'admin.sessions.endNotAllowed': "Only an owner or an admin can end a member's sessions.",
  'admin.sessions.endConfirm':
    'End every active session for {name}? They will be signed out on all devices, and they are emailed with the reason you give.',
  'admin.sessions.endReason': 'Reason (sent to the member)',
  'admin.sessions.endGo': 'End sessions for {name}',
  'admin.sessions.endCancel': 'Cancel',
  'admin.sessions.ended':
    '{count, plural, zero {no sessions} one {# session} two {# sessions} few {# sessions} many {# sessions} other {# sessions}} ended for {name}.',
  'admin.residency.changeable': 'This workspace can be moved to another region.',
  'admin.import.createNeedsCheck':
    'Check the file first; invitations are created only for the rows the check would invite.',
  'admin.health.row.db': 'Database',
  'admin.health.row.push': 'Push notifications',
  'admin.health.source.seat': 'the seat count',
  'admin.plan.studio': 'Studio',
  'admin.meter.members': 'Members',
  'admin.residency.state.current': 'current region',
  'admin.residency.state.available': 'available to move to',
  'admin.residency.current': 'Content region:',
  'admin.residency.assigned': 'assigned before regions were chosen at creation',
  'admin.residency.status': 'status',
  'admin.residency.state.live': 'live',
  'admin.residency.state.planned': 'planned',
  'admin.residency.fixed': 'The region is fixed for the life of the workspace.',
  'admin.residency.noMovePath':
    'There is no move path in this release, so the region cannot be changed here.',

  'admin.agreements.title': 'Agreement',
  'admin.agreements.refused': 'The agreement record could not be read for this workspace.',
  'admin.agreements.signedCopy': 'Open the signed copy',
  'admin.agreements.history': 'Versions',
  'admin.agreements.current': 'current',
  'admin.agreements.once':
    'Acceptance is recorded once and is never backdated or re-attributed. Accepting records who did it, when, and which version.',
  'admin.agreements.accept': 'Accept version',
  'admin.agreements.confirm': 'Confirm version',
  'admin.agreements.cancel': 'Cancel',

  'admin.import.title': 'Import members from a file',
  'admin.import.body':
    'One address per line, with an optional role. Check the file first: the dry run classifies every row and creates nothing. Only the rows it would invite are sent.',
  'admin.import.example': 'File shape, with an optional header:',
  'admin.import.check': 'Check the file',
  'admin.import.counts': 'Row counts',
  'admin.import.seats.none': 'This plan has no seat limit.',
  'admin.import.seats.fit': '{count, plural, one {The invitation fits the seats left on this plan.} other {All # invitations fit the seats left on this plan.}}',
  'admin.import.seats.partial': 'Only {fit} of the {total} rows fit the seats left on this plan. The rest would be refused, not silently dropped.',
  'admin.import.createsNothing': 'The check creates nothing. Nothing has been sent yet.',
  'admin.import.line': 'Line',
  'admin.import.address': 'Address',
  'admin.import.role': 'Role',
  'admin.import.verdict': 'Verdict',
  'admin.import.sent': 'Import finished',
  'admin.import.sentCount':
    '{count, plural, one {# invitation created} other {# invitations created}}',
  'admin.import.failedCount': '{count, plural, one {# refused} other {# refused}}',
  'admin.import.skippedCount': '{count, plural, one {# row skipped} other {# rows skipped}}',
  'admin.import.rowClass.would_invite': 'Would invite',
  'admin.import.rowClass.already_member': 'Already a member',
  'admin.import.rowClass.already_invited': 'Already invited',
  'admin.import.rowClass.invalid_address': 'Not an email address',
  'admin.import.rowClass.unknown_role': 'Unknown role',
  'admin.import.create': 'Create invitations',
  'admin.import.noEmail':
    'Invitations are created here and are not emailed. Copy each link and share it yourself; until it is accepted the person sees the invitation page for this workspace.',
  'admin.import.copyHint': 'Copy this link and send it to:',

  'admin.health.row.plan_and_trial': 'Plan and trial',
  'admin.health.row.meters': 'Meters',
  'admin.health.row.retention': 'Retention',
  'admin.health.row.webhooks': 'Webhooks',
  'admin.health.row.backup': 'Backup',
  'admin.health.row.members': 'Members',
  'admin.health.source.local-default': 'the local settings on this install',
  'admin.health.source.billing': 'billing',
  'admin.health.source.cached': 'the last resolved billing answer',
  'admin.health.source.fallback-free': 'the free plan, after billing stayed unreachable',
  'admin.health.source.unknown': 'a source this screen does not name',
  'admin.plan.free': 'free',
  'admin.plan.paid': 'paid',
  'admin.health.plan.line': 'The {plan} plan resolved from {source}.',
  'admin.health.plan.warnings':
    '{count, plural, one {# resolution warning is open.} other {# resolution warnings are open.}}',
  'admin.health.meters.none': 'No meter is at or over its limit.',
  'admin.health.meters.some':
    '{count, plural, one {# meter is at or over its limit:} other {# meters are at or over their limits:}}',
  'admin.health.members.seats':
    '{count, plural, one {# billable seat in use} other {# billable seats in use}}',
  'admin.health.members.invited':
    '{count, plural, one {# pending invitation} other {# pending invitations}}',
  'admin.health.unavailable.line': 'This source could not be read.',
  'admin.meter.ai_requests_monthly': 'AI requests this month',
  'admin.meter.hosted_storage_bytes': 'Hosted storage',
  'admin.meter.published_pages': 'Published pages',
  'admin.meter.automation_runs_monthly': 'Automation runs this month',
  'admin.meter.workspace_seats': 'Workspace seats',

  'admin.security.title': 'Security policies',
  'admin.security.body':
    'The five policies that apply to everyone in this workspace, on the same screen as the rest of its administration.',

  'admin.runtime.title': 'Database and switches',
  'admin.runtime.intro':
    'What the database file has applied and what a seed would do to it, read from the rows the migration runner writes and from the seed guard itself.',
  'admin.runtime.version': 'Schema version (file / this build)',
  'admin.runtime.applied': 'Applied migrations',
  'admin.runtime.pending': 'Registry steps not run',
  'admin.runtime.none': 'None',
  'admin.runtime.seed.allowed': 'A seed would run on this target.',
  'admin.runtime.seed.refused': 'A seed would be refused on this target.',
  'admin.runtime.seed.refusedEnvironment':
    'The server is running in production mode, so a seed is refused here.',
  'admin.runtime.seed.refusedDatabase':
    'The database path names a production target, so a seed is refused here.',
  'admin.runtime.seed.override': 'To allow a seed on this target, set this variable:',
  'admin.runtime.unavailable': 'Not read: the database state could not be loaded.',
  'admin.import.failedRefused': 'could not be invited',
  'admin.import.failed.noSeat': 'no free seat: ask an owner to raise the limit',
  'admin.import.failed.rateLimited': 'too many invites just now: try again later',
  'admin.import.failed.invalid':
    'the invite was refused (already a member, already pending or not allowed)',
}
