/**
 * The offline queue chip rendered to static markup (COL-014 UI): the waiting count, the empty
 * state, the full-queue read-only reason, the stale hold and the dropped counter, in both locales.
 * The last case drives the chip from a real queue, so the numbers come from core, not a fixture.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { CollabOfflineQueue, MemoryQueueStore } from '@learning-hub/core/collaborative'
import { QueueSizeChip, type QueueFacts } from '../src/components/collab/QueueSizeChip'

const en = createTranslator('en').t
const ar = createTranslator('ar').t
const facts = (over: Partial<QueueFacts> = {}): QueueFacts => ({
  queued: 0,
  bytes: 0,
  staleHeld: 0,
  dropped: 0,
  readOnly: null,
  ...over,
})
const html = (f: QueueFacts | null, t = en) =>
  renderToStaticMarkup(React.createElement(QueueSizeChip, { facts: f, t }))

describe('QueueSizeChip', () => {
  it('says all edits are synced when the queue is empty', () => {
    const out = html(facts())
    expect(out).toContain('All edits are synced.')
    expect(out).toContain('data-tone="ok"')
  })

  it('counts what is waiting', () => {
    expect(html(facts({ queued: 3 }))).toContain('3 edits waiting to sync')
    expect(html(facts({ queued: 1 }))).toContain('1 edit waiting to sync')
    expect(html(facts({ queued: 3 }))).toContain('data-tone="waiting"')
  })

  it('says why the page is read-only when the queue is full', () => {
    const ops = html(facts({ queued: 5000, readOnly: 'queue_full_ops' }))
    expect(ops).toContain('the offline queue holds its maximum number of edits')
    expect(ops).toContain('data-tone="blocked"')
    expect(html(facts({ readOnly: 'queue_full_bytes' }))).toContain('at its size limit')
  })

  it('surfaces the stale hold and the dropped counter', () => {
    const out = html(facts({ queued: 4, staleHeld: 2, dropped: 1 }))
    expect(out).toContain('2 edits are over a week old')
    expect(out).toContain('1 edit was dropped')
  })

  it('renders nothing without storage facts', () => {
    expect(html(null)).toBe('')
  })

  it('speaks Arabic without leaving a key on screen', () => {
    const out = html(facts({ queued: 3 }), ar)
    expect(out).toContain('تعديلات بانتظار المزامنة')
    expect(out).not.toContain('collab.queue')
    expect(html(facts({ readOnly: 'queue_full_ops' }), ar)).toContain('للقراءة فقط')
  })

  it('reads its numbers from a real queue', async () => {
    const queue = new CollabOfflineQueue('page-1', new MemoryQueueStore())
    await queue.load()
    const now = 1_700_000_000_000
    await queue.push('op-1', { text: 'a' }, now)
    await queue.push('op-2', { text: 'b' }, now)
    const { stale } = queue.partition(now)
    const out = html({
      queued: queue.length,
      bytes: queue.bytes,
      staleHeld: stale?.ops.length ?? 0,
      dropped: queue.dropped,
      readOnly: queue.readOnlyReason(),
    })
    expect(out).toContain('2 edits waiting to sync')
  })
})
