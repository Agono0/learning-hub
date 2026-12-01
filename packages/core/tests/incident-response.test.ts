/**
 * Incidents, status lines, support reports, bundles, records, flags, restores
 * and support access (spec 22/04 REL-501 … REL-508).
 */
import { describe, expect, it } from 'vitest'
import {
  BUNDLE_FIELDS,
  BUNDLE_MAX_BYTES,
  type DiagnosticsBundle,
  type Incident,
  buildBundle,
  bundleUploadDeduped,
  canCloseIncident,
  caseReference,
  changeSeverity,
  createGrant,
  decidePage,
  extendGrant,
  flagAfterIncidentClose,
  flagsDueForRemoval,
  grantActive,
  handOver,
  planRestore,
  renderBundle,
  reportRateLimited,
  resolvedLineVisible,
  restoreAnswer,
  reviewPostIncident,
  reviewStatusLine,
  statusFor,
  suggestSeverity,
  supportMayView,
  suppressPage,
  unexpectedBundleKeys,
  validateFlagChange,
  validateReport,
} from '../src/incident-response'

const HOUR = 3_600_000
const DAY = 24 * HOUR
const NOW = Date.UTC(2026, 11, 1)

const incident: Incident = {
  id: 'i1',
  severity: 'S3',
  responder: 'ana',
  events: [],
  handovers: [],
  severityChanges: [],
}

describe('severity ladder and paging (REL-501)', () => {
  it('treats a security or privacy event as S1 whatever the user count', () => {
    expect(suggestSeverity({ affectedUsers: 1, securityOrPrivacy: true })).toBe('S1')
    expect(suggestSeverity({ affectedUsers: 500, coreFlowBroken: true })).toBe('S2')
    expect(suggestSeverity({ affectedUsers: 1, degraded: true })).toBe('S4')
  })

  it('needs a note to change severity and records it', () => {
    expect(() => changeSeverity(incident, 'S2', '  ', NOW)).toThrow(/note/)
    const raised = changeSeverity(incident, 'S2', 'more users', NOW)
    expect(raised.severityChanges[0]).toMatchObject({ from: 'S3', to: 'S2', note: 'more users' })
  })

  it('records a handover with the time', () => {
    expect(handOver(incident, 'bo', NOW).handovers).toEqual([{ at: NOW, from: 'ana', to: 'bo' }])
  })

  it('pages S1 now, S2 in waking hours, and S3 never', () => {
    const base = { incidentId: 'i1', openIncidentIds: [], pagesSent: 0 }
    expect(decidePage({ ...base, severity: 'S1', wakingHours: false }).send).toBe(true)
    expect(decidePage({ ...base, severity: 'S2', wakingHours: false }).send).toBe(false)
    expect(decidePage({ ...base, severity: 'S2', wakingHours: true }).send).toBe(true)
    expect(decidePage({ ...base, severity: 'S3', wakingHours: true }).send).toBe(false)
  })

  it('escalates after three pages and suppresses by incident id', () => {
    expect(
      decidePage({
        severity: 'S1',
        incidentId: 'i1',
        openIncidentIds: ['i1'],
        pagesSent: 3,
        wakingHours: true,
      }).escalate,
    ).toBe(true)
    expect(suppressPage(['i1'], 'i1', true)).toBe(true)
    expect(suppressPage(['i1'], 'i2', true)).toBe(false)
  })
})

describe('status line (REL-502)', () => {
  const line = {
    writtenAt: NOW,
    known: 'Sync is slow.',
    doing: 'We are scaling the queue.',
    nextUpdateAt: NOW + HOUR,
    features: ['sync'],
    textByLocale: { en: 'Sync is slow.', ar: 'المزامنة بطيئة.' },
  }

  it('passes a complete line and flags hosts, emails and a past next update', () => {
    expect(reviewStatusLine(line)).toEqual([])
    expect(reviewStatusLine({ ...line, known: 'db1.internal is down' }).length).toBe(1)
    expect(reviewStatusLine({ ...line, doing: 'mail a@b.co' }).length).toBe(1)
    expect(reviewStatusLine({ ...line, nextUpdateAt: NOW }).length).toBe(1)
  })

  it('shows a line only for affected features and falls back to English', () => {
    expect(statusFor(line, 'cards', 'en')).toBeNull()
    expect(statusFor(line, 'sync', 'ar')?.fellBack).toBe(false)
    expect(statusFor(line, 'sync', 'fr')).toMatchObject({ locale: 'en', fellBack: true })
  })

  it('keeps a resolved line for 24 hours', () => {
    expect(resolvedLineVisible(NOW, NOW + 23 * HOUR)).toBe(true)
    expect(resolvedLineVisible(NOW, NOW + 25 * HOUR)).toBe(false)
  })
})

describe('support report (REL-503)', () => {
  it('needs both texts, caps length, and treats email as optional', () => {
    expect(validateReport({ happened: 'x', expected: 'y' })).toEqual([])
    expect(validateReport({ happened: '', expected: 'y' }).length).toBe(1)
    expect(validateReport({ happened: 'x'.repeat(2001), expected: 'y' }).length).toBe(1)
    expect(validateReport({ happened: 'x', expected: 'y', email: 'nope' }).length).toBe(1)
  })

  it('limits to 5 an hour with a stated message', () => {
    const times = [1, 2, 3, 4, 5].map((n) => NOW - n * 60_000)
    expect(reportRateLimited(times, NOW).message).toMatch(/5 reports/)
    expect(reportRateLimited(times.slice(1), NOW).limited).toBe(false)
  })

  it('gives a quotable case reference', () => {
    expect(caseReference(42)).toBe('SUP-000042')
  })
})

describe('diagnostics bundle (REL-504)', () => {
  const base: DiagnosticsBundle = {
    appVersion: '1.0.0',
    channel: 'stable',
    platform: 'web',
    platformVersion: '1',
    locale: 'en',
    timeZone: 'Africa/Cairo',
    errorEvents: Array.from({ length: 30 }, (_, i) => ({ code: `E${i}`, at: i })),
    route: '/today',
    rowCounts: { cards: 3 },
    doctor: { db: 'ok' },
  }

  it('keeps exactly the declared keys, dropping anything extra', () => {
    const built = buildBundle({ ...base, email: 'a@b.co' } as DiagnosticsBundle)
    expect(Object.keys(built).sort()).toEqual([...BUNDLE_FIELDS].sort())
    expect(unexpectedBundleKeys({ ...built, extra: 1 })).toEqual(['extra'])
  })

  it('keeps the newest 20 error events', () => {
    const built = buildBundle(base)
    expect(built.errorEvents.length).toBe(20)
    expect(built.errorEvents[0].code).toBe('E29')
  })

  it('drops the oldest events first when over the cap', () => {
    const big = {
      ...base,
      errorEvents: Array.from({ length: 20 }, (_, i) => ({ code: 'x'.repeat(5000), at: i })),
    }
    const built = buildBundle(big)
    expect(new TextEncoder().encode(JSON.stringify(built)).length).toBeLessThanOrEqual(
      BUNDLE_MAX_BYTES,
    )
    expect(built.errorEvents.length).toBeLessThan(20)
    expect(built.errorEvents[0].at).toBe(19)
  })

  it('renders readable text and dedupes uploads inside 60 seconds', () => {
    expect(renderBundle(buildBundle(base))).toContain('App version: 1.0.0 (stable)')
    expect(bundleUploadDeduped(NOW - 30_000, NOW)).toBe(true)
    expect(bundleUploadDeduped(NOW - 61_000, NOW)).toBe(false)
    expect(bundleUploadDeduped(null, NOW)).toBe(false)
  })
})

describe('post-incident record (REL-505)', () => {
  const record = {
    usersSaw: 'slow sync',
    timeline: [{ at: 1, text: 'declared' }],
    cause: { established: true, text: 'queue full' },
    changes: [{ what: 'scale', owner: 'ana', due: NOW, done: false }],
    runbook: 'sync-slow',
  }

  it('accepts a complete record', () => {
    expect(reviewPostIncident(record)).toEqual([])
  })

  it('wants an unknown cause to say what would settle it, and an owner per change', () => {
    expect(
      reviewPostIncident({ ...record, cause: { established: false, text: 'unknown' } }).length,
    ).toBe(1)
    expect(
      reviewPostIncident({ ...record, changes: [{ what: 'x', owner: '', due: NOW, done: false }] })
        .length,
    ).toBe(1)
  })

  it('keeps an incident open until the record is filed', () => {
    expect(canCloseIncident(false)).toBe(false)
    expect(canCloseIncident(true)).toBe(true)
  })
})

describe('kill switch (REL-506)', () => {
  it('needs an actor and an incident or reason', () => {
    expect(
      validateFlagChange({ flag: 'f', actor: 'ana', at: NOW, on: false, incidentId: 'i1' }),
    ).toEqual([])
    expect(validateFlagChange({ flag: 'f', actor: 'ana', at: NOW, on: false }).length).toBe(1)
  })

  it('flags a flag that has been on for everyone for 30 days', () => {
    const flags = [
      { name: 'old', defaultOn: false, onForEveryoneSince: NOW - 31 * DAY },
      { name: 'new', defaultOn: false, onForEveryoneSince: NOW - 2 * DAY },
      { name: 'part', defaultOn: false, onForEveryoneSince: null },
    ]
    expect(flagsDueForRemoval(flags, NOW)).toEqual(['old'])
  })

  it('never turns a feature back on when an incident closes', () => {
    expect(flagAfterIncidentClose(false)).toBe(false)
  })
})

describe('restore (REL-507)', () => {
  it('states the window it checked and refuses what it cannot restore', () => {
    expect(
      restoreAnswer({ backupPointAt: null, windowDays: 14, itemCreatedAt: 0, now: NOW }).possible,
    ).toBe(false)
    expect(
      restoreAnswer({ backupPointAt: NOW - DAY, windowDays: 14, itemCreatedAt: NOW, now: NOW })
        .message,
    ).toMatch(/14 days/)
    expect(
      restoreAnswer({
        backupPointAt: NOW - DAY,
        windowDays: 14,
        itemCreatedAt: NOW - 2 * DAY,
        now: NOW,
      }).possible,
    ).toBe(true)
  })

  it('adds only missing items, marked, and keeps later work', () => {
    const plan = planRestore([{ id: 'a' }, { id: 'b' }], new Set(['b']))
    expect(plan.toAdd).toEqual([{ id: 'a', marker: 'restored' }])
    expect(plan.kept).toBe(1)
  })
})

describe('support access (REL-508)', () => {
  const grant = createGrant({
    id: 'g',
    userId: 'u',
    purpose: 'sync bug',
    actor: 'u',
    at: NOW,
    hours: 24,
  })

  it('is created only by the user, with a purpose and at most 72 hours', () => {
    expect(() =>
      createGrant({ id: 'g', userId: 'u', purpose: 'x', actor: 'support', at: NOW, hours: 1 }),
    ).toThrow(/Only the user/)
    expect(() =>
      createGrant({ id: 'g', userId: 'u', purpose: '', actor: 'u', at: NOW, hours: 1 }),
    ).toThrow(/purpose/)
    expect(() =>
      createGrant({ id: 'g', userId: 'u', purpose: 'x', actor: 'u', at: NOW, hours: 73 }),
    ).toThrow(/72/)
  })

  it('expires on its own and cannot be extended by support', () => {
    expect(grantActive(grant, NOW + 23 * HOUR)).toBe(true)
    expect(grantActive(grant, NOW + 25 * HOUR)).toBe(false)
    expect(grantActive({ ...grant, revokedAt: NOW }, NOW)).toBe(false)
    expect(() => extendGrant()).toThrow(/cannot extend/)
  })

  it('shows account facts always, progress under a grant, study content never by grant', () => {
    expect(supportMayView('account-facts', null, NOW)).toBe(true)
    expect(supportMayView('progress-facts', null, NOW)).toBe(false)
    expect(supportMayView('progress-facts', grant, NOW)).toBe(true)
    expect(supportMayView('study-content', grant, NOW)).toBe(false)
    expect(supportMayView('study-content', grant, NOW, true)).toBe(true)
  })
})
