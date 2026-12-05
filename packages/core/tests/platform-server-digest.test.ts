import { describe, expect, it } from 'vitest'
import {
  buildDigestSummary,
  DIGEST_WINDOW_MS,
  digestPushBody,
  digestNoticeLines,
  digestPushLogLine,
  digestWindow,
  NO_TARGETS_LINE,
  NO_WEBHOOK_TARGETS_PUSH_LINE,
  planDigest,
  type WeeklyNumbers,
} from '../src/platform-server/digest'

const week: WeeklyNumbers = {
  reviews: 41,
  xp: 1230,
  focusMinutes: 90.4,
  trees: 3,
  trueRetention: null,
}

describe('weekly digest window (PLAT-1772)', () => {
  it('covers a rolling seven days ending at the run', () => {
    const now = new Date('2026-12-02T03:00:00.000Z')
    const window = digestWindow(now)
    expect(window.until).toBe('2026-12-02T03:00:00.000Z')
    expect(window.since).toBe('2026-11-25T03:00:00.000Z')
    expect(now.getTime() - Date.parse(window.since)).toBe(DIGEST_WINDOW_MS)
  })

  it('keeps the seven-day span constant across a month boundary', () => {
    const window = digestWindow(new Date('2026-03-02T00:00:00.000Z'))
    expect(window.since).toBe('2026-02-23T00:00:00.000Z')
  })
})

describe('weekly digest summary (PLAT-1772)', () => {
  it('carries the kind, the generation time and the week verbatim', () => {
    const summary = buildDigestSummary(new Date('2026-12-02T03:00:00.000Z'), week)
    expect(summary).toEqual({
      kind: 'weekly-digest',
      generatedAt: '2026-12-02T03:00:00.000Z',
      week,
    })
  })

  it('keeps a null retention as null rather than inventing a number', () => {
    expect(buildDigestSummary(new Date(), week).week.trueRetention).toBeNull()
  })

  it('rounds focus minutes only in the push body', () => {
    expect(digestPushBody(week)).toBe(
      '41 reviews · 1230 XP · 90 focus minutes this week. Open Weekly Review for the full picture.',
    )
    expect(buildDigestSummary(new Date(), week).week.focusMinutes).toBe(90.4)
  })

  it('rounds half up, so 90.5 reads as 91', () => {
    expect(digestPushBody({ ...week, focusMinutes: 90.5 })).toContain('91 focus minutes')
  })
})

describe('weekly digest fan-out plan (PLAT-1772)', () => {
  it('sends to every configured target and adds push when VAPID keys exist', () => {
    expect(planDigest({ webhookTargets: 3, pushConfigured: true })).toEqual({
      webhookDeliveries: 3,
      push: true,
      silent: false,
    })
  })

  it('is silent when there is no target and no push, and says so without failing', () => {
    const plan = planDigest({ webhookTargets: 0, pushConfigured: false })
    expect(plan.silent).toBe(true)
    expect(NO_TARGETS_LINE).toContain('nothing sent')
  })

  it('is not silent when push alone is configured', () => {
    expect(planDigest({ webhookTargets: 0, pushConfigured: true }).silent).toBe(false)
  })

  it('reports the device count in the push log line', () => {
    expect(digestPushLogLine(2)).toBe('[digest] push sent to 2 device(s)')
    expect(digestPushLogLine(0)).toBe('[digest] push sent to 0 device(s)')
  })
})

describe('what a digest run says it did (PLAT-1772)', () => {
  it('says nothing was sent only when nothing is sent', () => {
    expect(digestNoticeLines(planDigest({ webhookTargets: 0, pushConfigured: false }))).toEqual([
      NO_TARGETS_LINE,
    ])
  })

  it('does not say "nothing sent" on a run that pushes', () => {
    // The line this replaces was printed for every run with no webhook targets, including one that
    // then pushed to devices: a false record of what the run did.
    const lines = digestNoticeLines(planDigest({ webhookTargets: 0, pushConfigured: true }))
    expect(lines).toEqual([NO_WEBHOOK_TARGETS_PUSH_LINE])
    expect(lines.join(' ')).not.toContain('nothing sent')
  })

  it('says nothing extra when it has webhook targets', () => {
    expect(digestNoticeLines(planDigest({ webhookTargets: 2, pushConfigured: true }))).toEqual([])
    expect(digestNoticeLines(planDigest({ webhookTargets: 1, pushConfigured: false }))).toEqual([])
  })
})
