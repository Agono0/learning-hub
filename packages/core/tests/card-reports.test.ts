import { describe, expect, it } from 'vitest'
import {
  closeOnUpdate,
  dismissReport,
  fileReport,
  MAX_REPORT_NOTE_LENGTH,
  publisherQueue,
  subscriberView,
  type CardReport,
} from '../src/share/card-reports'

const NOW = '2026-12-02T09:00:00Z'

const file = (over: Partial<Parameters<typeof fileReport>[0]> = {}) => {
  const result = fileReport({
    id: 'r1',
    channelId: 'ch-1',
    sourceKey: 'deck/card-7',
    reporterUserId: 'user-a',
    kind: 'typo',
    now: NOW,
    ...over,
  })
  if (!result.ok) throw new Error(result.error)
  return result.report
}

describe('filing a report', () => {
  it('files a typo with no note', () => {
    const report = file()
    expect(report.state).toBe('open')
    expect(report.note).toBeNull()
    expect(report.resolvedAt).toBeNull()
  })

  it('requires a line of text for other', () => {
    const result = fileReport({
      id: 'r2',
      channelId: 'ch-1',
      sourceKey: 'deck/card-7',
      reporterUserId: 'user-a',
      kind: 'other',
      now: NOW,
    })
    expect(result).toEqual({ ok: false, error: 'other needs a line of text' })
  })

  it('refuses an unknown kind and an over-long note', () => {
    expect(
      fileReport({
        id: 'r3',
        channelId: 'c',
        sourceKey: 's',
        reporterUserId: 'u',
        kind: 'rant',
        now: NOW,
      }).ok,
    ).toBe(false)
    const long = fileReport({
      id: 'r4',
      channelId: 'c',
      sourceKey: 's',
      reporterUserId: 'u',
      kind: 'unclear',
      note: 'x'.repeat(MAX_REPORT_NOTE_LENGTH + 1),
      now: NOW,
    })
    expect(long).toEqual({ ok: false, error: 'the note is too long' })
  })

  it('carries no subscriber state, only the upstream key and the reason', () => {
    const report = file({ kind: 'wrongAnswer', note: '  answer is 4  ' })
    expect(Object.keys(report).sort()).toEqual(
      [
        'channelId',
        'createdAt',
        'id',
        'kind',
        'note',
        'reporterUserId',
        'resolvedAt',
        'sourceKey',
        'state',
      ].sort(),
    )
    expect(report.note).toBe('answer is 4')
  })
})

describe('the publisher queue', () => {
  const many: CardReport[] = [
    { ...file({ id: 'a', reporterUserId: 'u1' }), createdAt: '2026-12-02T08:00:00Z' },
    { ...file({ id: 'b', reporterUserId: 'u2' }), createdAt: '2026-12-02T08:30:00Z' },
    {
      ...file({ id: 'c', reporterUserId: 'u3', sourceKey: 'deck/card-9', kind: 'unclear' }),
      createdAt: '2026-12-02T07:00:00Z',
    },
  ]

  it('groups by card and counts, most reported first', () => {
    const queue = publisherQueue(many)
    expect(queue.map((g) => [g.sourceKey, g.count])).toEqual([
      ['deck/card-7', 2],
      ['deck/card-9', 1],
    ])
    expect(queue[0]?.firstReportedAt).toBe('2026-12-02T08:00:00Z')
  })

  it('never shows the publisher who reported', () => {
    const queue = publisherQueue(many)
    for (const group of queue) {
      for (const report of group.reports) expect('reporterUserId' in report).toBe(false)
    }
  })

  it('drops reports that are no longer open', () => {
    const closed = closeOnUpdate(many, ['deck/card-7', 'deck/card-9'], NOW)
    expect(publisherQueue(closed)).toEqual([])
  })
})

describe('closing and dismissing', () => {
  it('closes only the cards the update carried', () => {
    const reports = [file({ id: 'a' }), file({ id: 'b', sourceKey: 'deck/card-8' })]
    const after = closeOnUpdate(reports, ['deck/card-7'], NOW)
    expect(after[0]?.state).toBe('closedByUpdate')
    expect(after[0]?.resolvedAt).toBe(NOW)
    expect(after[1]?.state).toBe('open')
  })

  it('dismisses without touching anything else, and stays dismissed', () => {
    const report = file({ id: 'a' })
    const dismissed = dismissReport(report, NOW)
    expect(dismissed.state).toBe('dismissed')
    expect(dismissReport(dismissed, '2026-12-03T00:00:00Z')).toEqual(dismissed)
  })
})

describe('what a subscriber sees', () => {
  it('sees their own reports on the channel and nobody else’s', () => {
    const reports = [
      file({ id: 'a', reporterUserId: 'me' }),
      file({ id: 'b', reporterUserId: 'someone-else' }),
      file({ id: 'c', reporterUserId: 'me', channelId: 'ch-2' }),
    ]
    expect(subscriberView(reports, 'ch-1', 'me').map((r) => r.id)).toEqual(['a'])
  })
})
