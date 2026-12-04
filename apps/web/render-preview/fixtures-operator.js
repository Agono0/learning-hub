// Fixtures for the operator areas harness (S6-AK): every panel populated, the runbook check
// failing on two jobs, the secrets inventory showing gaps, and two grants - one used, one not.
window.__OPERATOR__ = {
  workspaces: { workspaces: [{ id: 'w1', name: 'Northwind' }] },
  areas: {
    areas: {
      backups: {
        scheduleText: 'Every night at 04:00, kept for 30 days.',
        drillCadenceDays: 90,
        drill: {
          due: true,
          daysSince: 121,
          note: 'The last restore drill was 121 days ago; one is due every 90 days.',
        },
        screen: { lastSuccess: { at: '2026-12-04T04:00:11.000Z', bytes: 734003200 } },
      },
      duplicateWorkspace: {
        alwaysCarried: ['structure', 'settings', 'themes'],
        neverCarried: ['members', 'api keys', 'billing state', 'sign-in history'],
        boundaries: { note: 'The copy is a copy: nothing in it writes back to the original.' },
      },
      offboarding: {
        steps: ['export', 'settle', 'delete', 'close'],
        purposes: {
          export: 'the organization takes its data out first',
          settle: 'open invoices are settled',
          delete: 'workspace content is deleted after the grace period',
          close: 'the workspace record closes and frees the name',
        },
      },
      runbooks: {
        jobs: 7,
        runbooks: 5,
        check: {
          ok: false,
          missing: ['nightly_backup has no runbook', 'usage_rollup has no runbook'],
        },
      },
      signinHistory: {
        retentionDays: 180,
        notes: {
          retention: 'Sign-in history is kept for 180 days and then removed.',
          start: 'The record starts on 2026-06-01, when the workspace opened.',
          gaps: 'Where the exact ending of a session was never recorded, the row says so.',
          deletion: 'Deleting the account deletes the history with it.',
        },
      },
      retention: {
        kinds: ['version_history', 'deleted_pages', 'signin_history'],
        defaults: { version_history: 90, deleted_pages: 30 },
        normalized: { ok: false },
      },
      secrets: {
        coverage: {
          kindsWithoutARow: ['sessionSigning'],
          rowsMissingAFact: ['webhookSigning: rotatedAt'],
          hybridRows: ['webhookSigning'],
        },
        rotationSteps: ['write_the_new_key', 'verify_the_new_key', 'retire_the_old_key'],
        rehearsal: { due: true, everyMonths: 12 },
      },
      support: {
        keyAccess: { keyTables: [] },
        refusals: ['revealingAMembersVaultContents', 'readingASecretValue'],
      },
      incidents: {
        classification: [
          { kind: 'tlsCertificate', incident: true, personNotice: true },
          { kind: 'webhookSigning', incident: true, personNotice: false },
          { kind: 'sessionRevocation', incident: false, personNotice: false },
        ],
      },
      breakGlass: { reasons: ['customer_requested_restore', 'customer_locked_out'], maxHours: 8 },
    },
  },
  grants: {
    grants: [
      {
        id: 'g-used',
        operatorId: 'operator-sam',
        approverId: 'operator-lee',
        reason: 'customer_requested_restore',
        openedAt: '2026-12-03T09:12:00.000Z',
        expiresAt: '2026-12-03T17:12:00.000Z',
        summary: { used: true },
      },
      {
        id: 'g-open',
        operatorId: 'operator-sam',
        approverId: 'operator-lee',
        reason: 'customer_locked_out',
        openedAt: '2026-12-04T18:40:00.000Z',
        expiresAt: '2026-12-04T22:40:00.000Z',
        summary: { used: false },
      },
    ],
    reasons: ['customer_requested_restore', 'customer_locked_out'],
    maxHours: 8,
  },
}
