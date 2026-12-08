import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { buildRuntimeReport } from '../src/platform-runtime/report'
import {
  applyDrainResults,
  beginDrain,
  buildOutboxView,
  discardOutboxWrite,
  queueOfflineWrite,
  retryOutboxWrite,
} from '../src/platform-runtime/outbox'
import { IDLE_DRAIN, type DrainState } from '../src/offline/drain'
import type { QueuedWrite } from '../src/offline/queue'

const en = createTranslator('en')

const NOW = 1_800_000_000_000
const DAY = 86_400_000

function write(overrides: Partial<QueuedWrite> = {}): QueuedWrite {
  return {
    id: 'w1',
    kind: 'page.rename',
    itemId: 'page-1',
    field: 'title',
    payload: { title: 'Renamed' },
    createdAtMs: NOW - 60_000,
    attempts: 0,
    state: 'pending',
    idempotencyKey: 'key-1',
    ...overrides,
  }
}

function item(report: ReturnType<typeof buildRuntimeReport>, sectionId: string, itemId: string) {
  const section = report.sections.find((s) => s.id === sectionId)
  if (!section) throw new Error(`no section ${sectionId}`)
  const found = section.items.find((i) => i.id === itemId)
  if (!found) throw new Error(`no item ${itemId} in ${sectionId}`)
  return found
}

describe('platform runtime report', () => {
  it('states the sections a reviewer opens, in a fixed order', () => {
    const report = buildRuntimeReport({ nowMs: NOW })
    expect(report.sections.map((s) => s.id)).toEqual([
      'device',
      'shell',
      'widgets',
      'files',
      'network',
      'offline',
      'notices',
    ])
    for (const section of report.sections) {
      expect(section.items.length).toBeGreaterThan(0)
      for (const entry of section.items) {
        expect(entry.statement.trim()).not.toBe('')
      }
    }
  })

  it('pauses background work on a low battery and says why', () => {
    const low = buildRuntimeReport({ nowMs: NOW, batteryLevel: 8, batteryCharging: false })
    expect(item(low, 'device', 'battery').statement).toContain('Paused')
    expect(item(low, 'device', 'battery').detail).toContain('level 8%')

    const charging = buildRuntimeReport({ nowMs: NOW, batteryLevel: 8, batteryCharging: true })
    expect(item(charging, 'device', 'battery').statement).toContain('nothing is held back')
  })

  it('treats an unknown battery reading as no reason to hold anything back', () => {
    const report = buildRuntimeReport({ nowMs: NOW, batteryLevel: null, batteryCharging: null })
    expect(item(report, 'device', 'battery').statement).toContain('unknown')
    expect(item(report, 'device', 'keep-awake').statement).toBe('Refused: not-requested')
  })

  it('refuses to keep the screen awake below fifteen percent while unplugged', () => {
    const report = buildRuntimeReport({
      nowMs: NOW,
      keepAwakeRequested: true,
      batteryLevel: 10,
      batteryCharging: false,
    })
    expect(item(report, 'device', 'keep-awake').statement).toContain('low-battery')
    expect(item(report, 'device', 'keep-awake').statement).toContain(
      'ambient.keep-awake.low-battery',
    )
  })

  it('simplifies rendering under serious thermal pressure and names the paused work', () => {
    const report = buildRuntimeReport({ nowMs: NOW, thermal: 'serious' })
    const thermal = item(report, 'device', 'thermal')
    expect(thermal.statement).toContain('Simplified rendering')
    expect(thermal.statement).toContain('ink_animation')
  })

  it('hides the widget numbers once the snapshot is a day old, and says the age after an hour', () => {
    const fresh = buildRuntimeReport({
      nowMs: NOW,
      widgetSnapshot: { focusMinutesToday: 25, streakDays: 4, writtenAt: NOW - 60_000 },
    })
    expect(item(fresh, 'widgets', 'widget-stale').statement).toContain('Fresh: 25 minutes')

    // Two different windows, and the report states both: the body's age label starts at an hour,
    // the home-widget model hides its numbers at a day.
    const aged = buildRuntimeReport({
      nowMs: NOW,
      widgetSnapshot: { focusMinutesToday: 25, streakDays: 4, writtenAt: NOW - 2 * 60 * 60_000 },
    })
    expect(item(aged, 'widgets', 'widget-stale').statement).toContain('Fresh: 25 minutes')
    expect(item(aged, 'widgets', 'widget-stale').detail).toContain('stale by the widget rule: true')

    const stale = buildRuntimeReport({
      nowMs: NOW,
      widgetSnapshot: { focusMinutesToday: 25, streakDays: 4, writtenAt: NOW - 25 * 60 * 60_000 },
    })
    expect(item(stale, 'widgets', 'widget-stale').statement).toContain('Stale')
  })

  it('refuses a dropped file the platform rules do not accept, and names the reason', () => {
    const report = buildRuntimeReport({
      nowMs: NOW,
      dropped: [{ name: 'archive.exe', type: 'application/x-msdownload', sizeBytes: 2048 }],
    })
    const drop = item(report, 'files', 'drop')
    expect(drop.statement).toContain('0 accepted, 1 refused')
    expect(drop.detail).toContain('unsupported_type')
  })

  it('refuses the whole drop while the app is locked', () => {
    const report = buildRuntimeReport({
      nowMs: NOW,
      appLocked: true,
      dropped: [{ name: 'notes.md', type: 'text/markdown', sizeBytes: 512 }],
    })
    expect(item(report, 'files', 'drop').statement).toContain('locked')
  })

  it('classifies a failure and decides the retry with the network rule', () => {
    const timeout = buildRuntimeReport({ nowMs: NOW, lastFailure: { code: 'ETIMEDOUT' } })
    expect(item(timeout, 'network', 'last-failure').statement).toBe('Classified as timeout')
    expect(item(timeout, 'network', 'retry').statement).toContain('Retried after')

    const refused = buildRuntimeReport({ nowMs: NOW, lastFailure: { status: 404 } })
    expect(item(refused, 'network', 'retry').statement).toContain('client_error')
  })

  it('reads the connection from the three signals rather than one', () => {
    expect(buildRuntimeReport({ nowMs: NOW }).connection).toBe('online')
    expect(
      buildRuntimeReport({ nowMs: NOW, platformOnline: false, probeReachable: false }).connection,
    ).toBe('offline')
    expect(
      buildRuntimeReport({ nowMs: NOW, probeReachable: true, apiReachable: false }).connection,
    ).toBe('server_down')
  })

  it('counts the real queue, and will not start a drain while offline', () => {
    const queue = [write(), write({ id: 'w2', state: 'failed', reason: 'refused', field: 'body' })]
    const offline = buildRuntimeReport({
      nowMs: NOW,
      queue,
      platformOnline: false,
      probeReachable: false,
    })
    expect(item(offline, 'offline', 'queue').statement).toBe('1 pending, 1 failed')
    expect(item(offline, 'offline', 'drain').statement).toContain('Waiting')

    const online = buildRuntimeReport({ nowMs: NOW, queue })
    expect(item(online, 'offline', 'drain').statement).toContain('Ready: 1 in the first batch')
  })

  it('names a write that has waited longer than a month and keeps it', () => {
    const queue = [write({ createdAtMs: NOW - 31 * DAY })]
    const report = buildRuntimeReport({ nowMs: NOW, queue })
    expect(item(report, 'offline', 'stale').statement).toContain('1 older than a month')
    expect(report.input.queue).toHaveLength(1)
  })

  it('shows one notice for a burst of failures, never one per failure', () => {
    const report = buildRuntimeReport({ nowMs: NOW })
    expect(item(report, 'notices', 'dedupe').statement).toContain('the next is silent: true')
    expect(item(report, 'notices', 'write-outcome').statement).toContain('other write saved: false')
  })
})

describe('platform runtime outbox', () => {
  it('lists every queued write with its age bucket and reason', () => {
    const queue = [
      write(),
      write({ id: 'w2', state: 'failed', reason: 'validation', createdAtMs: NOW - 3 * DAY }),
    ]
    const view = buildOutboxView(queue, { t: en, nowMs: NOW, connection: 'online' })
    expect(view.counts).toEqual({ pending: 1, failed: 1 })
    expect(view.label.params.count).toBe(1)
    expect(view.rows).toHaveLength(2)
    expect(view.rows[1]?.reason).toBe('validation')
    expect(view.rows[1]?.retryable).toBe(true)
    expect(view.rows[1]?.age).toBe('day')
  })

  it('marks a write older than the limit as stale without dropping it', () => {
    const queue = [write({ createdAtMs: NOW - 40 * DAY })]
    const view = buildOutboxView(queue, { t: en, nowMs: NOW, connection: 'online' })
    expect(view.staleIds).toEqual(['w1'])
    expect(view.rows[0]?.stale).toBe(true)
    expect(queue).toHaveLength(1)
  })

  it('sends the oldest pending writes first and stops at the concurrency limit', () => {
    const queue = [
      write({ id: 'new', createdAtMs: NOW - 1_000, field: 'a' }),
      write({ id: 'old', createdAtMs: NOW - 9_000, field: 'b' }),
      write({ id: 'mid', createdAtMs: NOW - 5_000, field: 'c' }),
      write({ id: 'failed', createdAtMs: NOW - 9_500, field: 'd', state: 'failed', reason: 'no' }),
    ]
    const view = buildOutboxView(queue, { t: en, nowMs: NOW, connection: 'online' })
    expect(view.nextBatch.map((entry) => entry.id)).toEqual(['old', 'mid', 'new'])
    expect(view.canDrain).toBe(true)
  })

  it('will not start a drain offline, in the background, or twice at once', () => {
    const queue = [write()]
    expect(beginDrain(queue, { t: en, nowMs: NOW, connection: 'offline' }).batch).toEqual([])
    expect(
      beginDrain(queue, { t: en, nowMs: NOW, connection: 'online', appInForeground: false }).batch,
    ).toEqual([])
    const running: DrainState = { running: true, paused: false, total: 1, saved: 0, failed: 0 }
    expect(
      beginDrain(queue, { t: en, nowMs: NOW, connection: 'online', drain: running }).batch,
    ).toEqual([])
  })

  it('starts a drain with the batch to send and the started event', () => {
    const queue = [write()]
    const started = beginDrain(queue, { t: en, nowMs: NOW, connection: 'online' })
    expect(started.batch.map((entry) => entry.id)).toEqual(['w1'])
    expect(started.state.running).toBe(true)
    expect(started.event).toBe('queue.drain_started')
  })

  it('keeps a refused write with its reason, removes the accepted one, and summarises both', () => {
    const queue = [write(), write({ id: 'w2', field: 'body' })]
    const state: DrainState = { running: true, paused: false, total: 2, saved: 0, failed: 0 }
    const result = applyDrainResults(
      queue,
      state,
      [
        { id: 'w1', ok: true },
        { id: 'w2', ok: false, reason: 'server said no' },
      ],
      en,
    )
    expect(result.queue.map((entry) => entry.id)).toEqual(['w2'])
    expect(result.queue[0]?.state).toBe('failed')
    expect(result.queue[0]?.reason).toBe('server said no')
    expect(result.state.running).toBe(false)
    expect(result.summary?.text).toBe('1 saved, 1 failed')
    expect(result.event).toBe('queue.drain_finished')
  })

  it('does not queue a read with no connection, and queues a write', () => {
    const read = queueOfflineWrite([], write(), 'read')
    expect(read.queue).toHaveLength(0)
    expect(read.decision.outcome).toBe('refused')

    const created = queueOfflineWrite([], write(), 'create')
    expect(created.queue).toHaveLength(1)
    expect(created.decision.outcome).toBe('queued')
    expect(created.announce).toBe(true)
  })

  it('collapses a second edit to the same field instead of stacking it', () => {
    const first = queueOfflineWrite([], write(), 'edit').queue
    const second = queueOfflineWrite(
      first,
      write({ id: 'w9', payload: { title: 'Second' }, createdAtMs: NOW }),
      'edit',
    ).queue
    expect(second).toHaveLength(1)
    expect(second[0]?.id).toBe('w1')
    expect(second[0]?.payload).toEqual({ title: 'Second' })
  })

  it('retries a failed write and discards one only when the reader says so', () => {
    const failed = [write({ state: 'failed', reason: 'refused' })]
    const retried = retryOutboxWrite(failed, 'w1')
    expect(retried[0]?.state).toBe('pending')
    expect(retried[0]?.reason).toBeUndefined()
    expect(discardOutboxWrite(retried, 'w1')).toHaveLength(0)
  })

  it('reports no summary while a drain is still running', () => {
    const queue = [write()]
    const running: DrainState = { running: true, paused: false, total: 1, saved: 0, failed: 0 }
    const view = buildOutboxView(queue, { t: en, nowMs: NOW, connection: 'online', drain: running })
    expect(view.summary).toBeNull()
    expect(view.progress).toBe('0 of 1')
    expect(view.canDrain).toBe(false)
  })

  it('is idle with an empty queue', () => {
    const view = buildOutboxView([], { t: en, nowMs: NOW, connection: 'online', drain: IDLE_DRAIN })
    expect(view.rows).toEqual([])
    expect(view.canDrain).toBe(false)
    expect(view.summary).toBeNull()
  })
})
