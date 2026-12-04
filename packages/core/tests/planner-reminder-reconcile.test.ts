import { describe, expect, it } from 'vitest'

import {
  EMPTY_RECORD,
  PROTECTED_KINDS,
  RECONCILE_WINDOW_MINUTES,
  reconcileReminders,
  takeDiagnostic,
  type QueuedReminder,
} from '../src/planner/reminder-reconcile'
import * as mod from '../src/planner/reminder-reconcile'

const NOW = 10_000_000
const min = (m: number) => m * 60_000
const q = (id: string, agoMin: number, over: Partial<QueuedReminder> = {}): QueuedReminder => ({
  id,
  kind: 'study',
  dueAt: NOW - min(agoMin),
  blockId: null,
  ...over,
})
const run = (
  queue: QueuedReminder[],
  over: Partial<Parameters<typeof reconcileReminders>[0]> = {},
) =>
  reconcileReminders({
    queue,
    record: EMPTY_RECORD,
    now: NOW,
    dropStale: true,
    blockState: () => 'unchanged',
    ...over,
  })

describe('PLN-215 the window', () => {
  it('delivers within 60 minutes and drops older ones with a count, on a queue spanning the window', () => {
    const r = run([q('a', 5), q('b', 59), q('c', 60), q('d', 61), q('e', 600)])
    expect(r.deliver.map((x) => x.id)).toEqual(
      ['e', 'd', 'c', 'b', 'a'].filter((id) => ['c', 'b', 'a'].includes(id)),
    )
    expect(r.dropped.map((x) => x.reminder.id).sort()).toEqual(['d', 'e'])
    expect(r.notice).toEqual({ key: 'reminders.dropped', count: 2, windowMinutes: 60 })
  })
  it('the notice reads the same constant as the rule', () => {
    expect(RECONCILE_WINDOW_MINUTES).toBe(60)
    const edge = run([q('x', RECONCILE_WINDOW_MINUTES), q('y', RECONCILE_WINDOW_MINUTES + 1)])
    expect(edge.deliver.map((r) => r.id)).toEqual(['x'])
    expect(edge.notice!.windowMinutes).toBe(RECONCILE_WINDOW_MINUTES)
  })
  it('delivers oldest first and says nothing when nothing was dropped', () => {
    const r = run([q('new', 1), q('old', 30)])
    expect(r.deliver.map((x) => x.id)).toEqual(['old', 'new'])
    expect(r.notice).toBeNull()
  })
})

describe('PLN-215 what is never dropped by age', () => {
  it('a safety or account notice survives however old', () => {
    expect(PROTECTED_KINDS).toEqual(['safety', 'account'])
    const r = run([
      q('s', 5000, { kind: 'safety' }),
      q('a', 5000, { kind: 'account' }),
      q('h', 5000, { kind: 'habit' }),
    ])
    expect(r.deliver.map((x) => x.id).sort()).toEqual(['a', 's'])
    expect(r.dropped.map((x) => x.reminder.id)).toEqual(['h'])
  })
})

describe('PLN-215 a block that moved or went', () => {
  it('is dropped whatever its age, even fresh, and even with the drop switch off', () => {
    const state = (id: string) =>
      (id === 'moved' ? 'moved' : id === 'gone' ? 'deleted' : 'unchanged') as
        'moved' | 'deleted' | 'unchanged'
    for (const dropStale of [true, false]) {
      const r = run(
        [
          q('r1', 1, { blockId: 'moved' }),
          q('r2', 1, { blockId: 'gone' }),
          q('r3', 1, { blockId: 'ok' }),
        ],
        { blockState: state, dropStale },
      )
      expect(r.dropped.map((d) => [d.reminder.id, d.reason])).toEqual([
        ['r1', 'block-changed'],
        ['r2', 'block-changed'],
      ])
      expect(r.deliver.map((x) => x.id)).toEqual(['r3'])
    }
  })
})

describe('PLN-215 the switch', () => {
  it('with drop off, stale reminders arrive late and are not counted', () => {
    const r = run([q('a', 600), q('b', 2)], { dropStale: false })
    expect(r.deliver.map((x) => x.id)).toEqual(['a', 'b'])
    expect(r.record.droppedCount).toBe(0)
  })
})

describe('PLN-215 a dropped reminder never fires later', () => {
  it('settles dropped and delivered ids so a second reconnect skips them', () => {
    const first = run([q('old', 600), q('fresh', 3)])
    expect(first.record.settled).toEqual({ old: 'dropped', fresh: 'delivered' })
    const second = run([q('old', 600), q('fresh', 3), q('later', 4)], { record: first.record })
    expect(second.alreadySettled.sort()).toEqual(['fresh', 'old'])
    expect(second.deliver.map((x) => x.id)).toEqual(['later'])
    expect(second.dropped).toEqual([])
  })
  it('accumulates the local drop count across runs', () => {
    const a = run([q('o1', 600)])
    const b = run([q('o2', 600), q('o3', 700)], { record: a.record })
    expect(b.record.droppedCount).toBe(3)
  })
})

describe('PLN-215 the diagnostic', () => {
  it('is the count only, sent once, and absent when nothing was dropped', () => {
    expect(takeDiagnostic(EMPTY_RECORD)).toBeNull()
    const rec = run([q('o', 600, { kind: 'exam' })]).record
    const d = takeDiagnostic(rec)
    expect(d!.payload).toEqual({ droppedCount: 1 })
    expect(JSON.stringify(d!.payload)).not.toContain('exam')
    expect(takeDiagnostic(d!.record)).toBeNull()
  })
  it('exports no second window constant', () => {
    expect(Object.keys(mod).filter((k) => /WINDOW/.test(k))).toEqual(['RECONCILE_WINDOW_MINUTES'])
  })
})
