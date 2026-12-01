/**
 * A shared card's reports (spec 10.108 RCE-001): the queue groups by card, a subscriber sees only
 * their own, a card update closes what it answered, and a dismissal is silent.
 */
import { describe, expect, it } from 'vitest'
import {
  closeOnUpdate,
  dismiss,
  groupOpenReports,
  myReports,
  type CardReport,
} from '../src/share-channels/card-reports'

const report = (id: number, over: Partial<CardReport> = {}): CardReport => ({
  id,
  channelId: 'chan-1',
  sourceKey: 'card-a',
  reporter: `user-${id}`,
  kind: 'typo',
  state: 'open',
  createdAt: '2026-12-01T10:00:00.000Z',
  ...over,
})

describe('groupOpenReports', () => {
  it('groups forty flags on one card into one problem (RCE-001.2)', () => {
    const reports = [
      report(1, { kind: 'typo' }),
      report(2, { kind: 'wrong-answer' }),
      report(3, { sourceKey: 'card-b' }),
    ]
    const groups = groupOpenReports(reports)
    expect(groups).toHaveLength(2)
    expect(groups[0]).toMatchObject({ sourceKey: 'card-a', count: 2, openIds: [1, 2] })
    expect(groups[0]!.kinds).toEqual(['typo', 'wrong-answer'])
    expect(groups[1]).toMatchObject({ sourceKey: 'card-b', count: 1 })
  })

  it('leaves closed and dismissed reports out of the queue', () => {
    const groups = groupOpenReports([
      report(1),
      report(2, { state: 'dismissed' }),
      report(3, { state: 'closedByUpdate' }),
    ])
    expect(groups).toHaveLength(1)
    expect(groups[0]!.count).toBe(1)
  })
})

describe('myReports', () => {
  it('shows a subscriber their own reports and nothing about others (RCE-001.3)', () => {
    const mine = myReports(
      [report(1, { reporter: 'me' }), report(2, { reporter: 'someone' })],
      'me',
    )
    expect(mine.map((entry) => entry.id)).toEqual([1])
  })
})

describe('closeOnUpdate', () => {
  it('closes the reports a card update answered (RCE-001.4)', () => {
    const closed = closeOnUpdate(
      [report(1), report(2, { sourceKey: 'card-b' })],
      ['card-a'],
      '2026-12-02T00:00:00.000Z',
    )
    expect(closed[0]!.state).toBe('closedByUpdate')
    expect(closed[0]!.resolvedAt).toBe('2026-12-02T00:00:00.000Z')
    expect(closed[1]!.state).toBe('open')
  })
})

describe('dismiss', () => {
  it('changes state and sends nothing (RCE-001.5)', () => {
    const dismissed = dismiss(report(1), '2026-12-02T00:00:00.000Z')
    expect(dismissed.state).toBe('dismissed')
    expect(dismissed.resolvedAt).toBe('2026-12-02T00:00:00.000Z')
    expect(Object.keys(dismissed).sort()).toEqual(
      [
        'channelId',
        'createdAt',
        'id',
        'kind',
        'reporter',
        'resolvedAt',
        'sourceKey',
        'state',
      ].sort(),
    )
  })
})
