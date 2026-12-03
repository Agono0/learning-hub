/** Spec 26 LSYN-036, LSYN-037, LSYN-039, LSYN-040, LSYN-041: progress, outcome, log, export and metrics. */
import { describe, expect, it } from 'vitest'

import {
  buildDiagnosticsExport,
  DISCOVERY_LOG_CAPACITY,
  DiscoveryEventLog,
  toDiscoveryLogLine,
} from '../src/discovery/diagnostics'
import { outcomeForFailure, outcomeForSuccess } from '../src/local-sync/outcome'
import {
  PROGRESS_COLLAPSE_MS,
  PROGRESS_STALL_MS,
  progressPercent,
  SyncProgressTracker,
} from '../src/local-sync/progress'
import { METRICS_RETENTION_DAYS, SyncHealthMetrics } from '../src/local-sync/metrics'

const T0 = Date.UTC(2026, 11, 3, 10, 0, 0)
const DAY = 24 * 60 * 60 * 1000

describe('LSYN-036 sync progress indicator', () => {
  it('shows a whole-number percent when the total is known and clamps it', () => {
    expect(progressPercent(0, 200)).toBe(0)
    expect(progressPercent(50, 200)).toBe(25)
    expect(progressPercent(199, 200)).toBe(99)
    expect(progressPercent(400, 200)).toBe(100)
  })

  it('shows no percent (working instead) when the total is unknown or zero', () => {
    expect(progressPercent(10, null)).toBeNull()
    expect(progressPercent(10, 0)).toBeNull()
    expect(progressPercent(10, Number.NaN)).toBeNull()
  })

  it('reports running progress from both directions combined', () => {
    const t = new SyncProgressTracker()
    t.start(T0)
    t.sample({ at: T0 + 1000, bytesIn: 30, bytesOut: 20, bytesTotal: 100 })
    expect(t.view(T0 + 1000)).toEqual({
      phase: 'running',
      percent: 50,
      stalled: false,
      collapsed: false,
    })
  })

  it('stalls after 30 s without bytes moving, and recovers when bytes move again', () => {
    const t = new SyncProgressTracker()
    t.start(T0)
    t.sample({ at: T0 + 1000, bytesIn: 10, bytesOut: 0, bytesTotal: 100 })
    expect(t.view(T0 + 1000 + PROGRESS_STALL_MS - 1).stalled).toBe(false)
    expect(t.view(T0 + 1000 + PROGRESS_STALL_MS).stalled).toBe(true)
    t.sample({ at: T0 + 40_000, bytesIn: 11, bytesOut: 0, bytesTotal: 100 })
    expect(t.view(T0 + 40_000).stalled).toBe(false)
  })

  it('does not treat repeated equal samples as movement', () => {
    const t = new SyncProgressTracker()
    t.start(T0)
    t.sample({ at: T0 + 1000, bytesIn: 10, bytesOut: 0, bytesTotal: 100 })
    t.sample({ at: T0 + 31_000, bytesIn: 10, bytesOut: 0, bytesTotal: 100 })
    expect(t.view(T0 + 31_000).stalled).toBe(true)
  })

  it('collapses 5 s after a terminal state and goes to 100 percent when done', () => {
    const t = new SyncProgressTracker()
    t.start(T0)
    t.sample({ at: T0 + 1000, bytesIn: 10, bytesOut: 0, bytesTotal: 100 })
    t.finish(T0 + 2000, 'done')
    expect(t.view(T0 + 2000).percent).toBe(100)
    expect(t.view(T0 + 2000).collapsed).toBe(false)
    expect(t.view(T0 + 2000 + PROGRESS_COLLAPSE_MS).collapsed).toBe(true)
  })

  it('keeps the last percent on failure and ignores samples after the end', () => {
    const t = new SyncProgressTracker()
    t.start(T0)
    t.sample({ at: T0 + 1000, bytesIn: 40, bytesOut: 0, bytesTotal: 100 })
    t.finish(T0 + 2000, 'failed')
    t.sample({ at: T0 + 3000, bytesIn: 90, bytesOut: 0, bytesTotal: 100 })
    expect(t.view(T0 + 3000).phase).toBe('failed')
    expect(t.view(T0 + 3000).percent).toBe(40)
  })

  it('never shows a stall once the session has ended', () => {
    const t = new SyncProgressTracker()
    t.start(T0)
    t.finish(T0 + 1000, 'done')
    expect(t.view(T0 + 1000 + 60_000).stalled).toBe(false)
  })
})

describe('LSYN-037 completion and failure outcomes', () => {
  it('reports counts for a successful merge and never includes peer details', () => {
    const outcome = outcomeForSuccess({
      inserted: 3,
      updated: 2,
      tombstoned: 1,
      cardsToReplay: 4,
      bytesIn: 900,
      bytesOut: 100,
    })
    expect(outcome).toEqual({
      kind: 'success',
      titleKey: 'sync.outcome.done.title',
      counts: { inserted: 3, updated: 2, tombstoned: 1, cardsToReplay: 4 },
    })
    expect(JSON.stringify(outcome)).not.toMatch(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}|:\d{2,5}/)
  })

  it('clamps bad counts to zero', () => {
    const outcome = outcomeForSuccess({
      inserted: -4,
      updated: Number.NaN,
      tombstoned: 2.9,
      cardsToReplay: 0,
      bytesIn: 0,
      bytesOut: 0,
    })
    expect(outcome.kind === 'success' && outcome.counts).toEqual({
      inserted: 0,
      updated: 0,
      tombstoned: 2,
      cardsToReplay: 0,
    })
  })

  it('names the stage in plain words for each failure code', () => {
    expect(outcomeForFailure('network').stageKey).toBe('sync.outcome.stage.connect')
    expect(outcomeForFailure('unauthorized').stage).toBe('authenticate')
    expect(outcomeForFailure('checksum-mismatch').stage).toBe('transfer')
  })

  it('retries automatically only on network and timeout, and after a fresh resolve on peer_left', () => {
    expect(outcomeForFailure('network').retry).toBe('automatic')
    expect(outcomeForFailure('timeout').retry).toBe('automatic')
    expect(outcomeForFailure('peer_left').retry).toBe('after-resolve')
    expect(outcomeForFailure('encryption').retry).toBe('none')
  })

  it('never retries automatically at merge stage, even for a retryable code', () => {
    const merge = outcomeForFailure('network', { stageOverride: 'merge' })
    expect(merge.stage).toBe('merge')
    expect(merge.retry).toBe('none')
    expect(merge.manualRetryAllowed).toBe(true)
  })

  it('leaves the member a manual retry in every failure', () => {
    for (const code of ['network', 'timeout', 'peer_left', 'encryption', 'abandoned'] as const) {
      expect(outcomeForFailure(code).manualRetryAllowed).toBe(true)
    }
  })
})

describe('LSYN-039 discovery event log', () => {
  it('writes only known kinds, stages and codes', () => {
    expect(toDiscoveryLogLine({ kind: 'resolve', at: T0, outcome: 'ok' })).toEqual({
      at: new Date(T0).toISOString(),
      kind: 'resolve',
      outcome: 'ok',
    })
    expect(toDiscoveryLogLine({ kind: 'pair' as never, at: T0 })).not.toBeNull()
    expect(toDiscoveryLogLine({ kind: 'tcp-dump' as never, at: T0 })).toBeNull()
    expect(toDiscoveryLogLine({ kind: 'error', at: T0, code: '192.168.1.5' as never })).toBeNull()
    expect(toDiscoveryLogLine({ kind: 'error', at: T0, stage: 'device' as never })).toBeNull()
    expect(toDiscoveryLogLine({ kind: 'error', at: Number.NaN })).toBeNull()
  })

  it('keeps at most 500 events and drops the oldest first', () => {
    const log = new DiscoveryEventLog()
    for (let i = 0; i < DISCOVERY_LOG_CAPACITY + 25; i += 1) {
      log.record({ kind: 'probe_result', at: T0 + i, outcome: 'ok' })
    }
    expect(log.size).toBe(DISCOVERY_LOG_CAPACITY)
    expect(log.dropped).toBe(25)
    expect(log.snapshot()[0].at).toBe(new Date(T0 + 25).toISOString())
  })

  it('writes one JSON object per line', () => {
    const log = new DiscoveryEventLog(10)
    log.record({ kind: 'session_start', at: T0 })
    log.record({
      kind: 'session_end',
      at: T0 + 1,
      outcome: 'failed',
      stage: 'transfer',
      code: 'timeout',
    })
    const lines = log.toJsonLines().trimEnd().split('\n')
    expect(lines).toHaveLength(2)
    expect(JSON.parse(lines[1])).toEqual({
      at: new Date(T0 + 1).toISOString(),
      kind: 'session_end',
      outcome: 'failed',
      stage: 'transfer',
      code: 'timeout',
    })
    expect(new DiscoveryEventLog().toJsonLines()).toBe('')
  })

  it('refuses a ring with a capacity below one', () => {
    expect(() => new DiscoveryEventLog(0)).toThrow(RangeError)
  })
})

describe('LSYN-040 diagnostics export', () => {
  function sampleLog(): DiscoveryEventLog {
    const log = new DiscoveryEventLog(50)
    log.record({ kind: 'resolve', at: T0, outcome: 'ok' })
    log.record({ kind: 'error', at: T0 + 1, outcome: 'failed', stage: 'connect', code: 'network' })
    return log
  }

  it('names the file with the app version and the export date', () => {
    const out = buildDiagnosticsExport({
      appVersion: '2.4.1',
      generatedAt: T0,
      log: sampleLog(),
      settings: [],
      trustedPeerCount: 2,
    })
    expect(out.fileName).toBe('learning-hub-local-sync-2.4.1-2026-12-03.jsonl')
    expect(out.mimeType).toBe('application/x-ndjson')
  })

  it('previews exactly the bytes that would be shared', () => {
    const out = buildDiagnosticsExport({
      appVersion: '2.4.1',
      generatedAt: T0,
      log: sampleLog(),
      settings: [{ key: 'sync.auto-retry', value: true }],
      trustedPeerCount: 1,
    })
    expect(new TextDecoder().decode(out.bytes)).toBe(out.text)
    expect(out.lineCount).toBe(3)
    expect(
      out.text
        .trimEnd()
        .split('\n')
        .map((l) => JSON.parse(l).type),
    ).toEqual(['header', 'event', 'event'])
  })

  it('leaves out settings that look like secrets or carry unsafe values', () => {
    const out = buildDiagnosticsExport({
      appVersion: '2.4.1',
      generatedAt: T0,
      log: new DiscoveryEventLog(5),
      settings: [
        { key: 'sync.auto-retry', value: false },
        { key: 'pair.signingKey', value: 'abc' },
        { key: 'mediator.token', value: 'abc' },
        { key: 'device.name', value: 'Ahmed laptop' },
        { key: 'sync.limit', value: Number.POSITIVE_INFINITY },
        { key: 'Bad Key', value: 1 },
      ],
      trustedPeerCount: 0,
    })
    expect(out.excludedSettingKeys).toEqual([
      'Bad Key',
      'device.name',
      'mediator.token',
      'pair.signingKey',
      'sync.limit',
    ])
    expect(out.text).not.toContain('signingKey')
    expect(out.text).not.toContain('Ahmed')
    expect(out.text).toContain('"sync.auto-retry":false')
  })

  it('keeps the file name safe whatever version string it gets', () => {
    const out = buildDiagnosticsExport({
      appVersion: '../../etc 2.0/x',
      generatedAt: T0,
      log: new DiscoveryEventLog(5),
      settings: [],
      trustedPeerCount: -3,
    })
    expect(out.fileName).toBe('learning-hub-local-sync-....etc2.0x-2026-12-03.jsonl')
    expect(out.text).toContain('"trusted_peer_count":0')
  })

  it('never carries a peer list, only the count', () => {
    const out = buildDiagnosticsExport({
      appVersion: '1.0.0',
      generatedAt: T0,
      log: new DiscoveryEventLog(5),
      settings: [],
      trustedPeerCount: 4,
    })
    expect(out.text).toContain('"trusted_peer_count":4')
    expect(out.text).not.toMatch(/fingerprint|peers"/)
  })
})

describe('LSYN-041 sync health metrics', () => {
  it('rolls up per device per day and uses slot labels, not identity', () => {
    const m = new SyncHealthMetrics()
    m.record({
      peerKey: 'peer-secret-aaa',
      at: T0,
      ok: true,
      bytesIn: 100,
      bytesOut: 50,
      durationMs: 800,
    })
    m.record({
      peerKey: 'peer-secret-aaa',
      at: T0 + 1000,
      ok: false,
      code: 'timeout',
      bytesIn: 10,
      bytesOut: 0,
      durationMs: 3000,
    })
    m.record({
      peerKey: 'peer-secret-bbb',
      at: T0,
      ok: false,
      code: 'encryption',
      bytesIn: 0,
      bytesOut: 0,
      durationMs: 0,
    })
    const rows = m.dailyRollup()
    expect(rows.map((r) => r.device)).toEqual(['device-1', 'device-2'])
    expect(rows[0]).toMatchObject({
      day: '2026-12-03',
      sessions: 2,
      succeeded: 1,
      failed: 1,
      bytesIn: 110,
      bytesOut: 50,
      totalDurationMs: 3800,
    })
    expect(rows[0].failuresByStage.connect).toBe(1)
    expect(rows[1].failuresByStage.authenticate).toBe(1)
    expect(JSON.stringify(rows)).not.toContain('peer-secret')
  })

  it('refuses input without a peer key or a valid time', () => {
    const m = new SyncHealthMetrics()
    expect(
      m.record({ peerKey: '', at: T0, ok: true, bytesIn: 1, bytesOut: 1, durationMs: 1 }),
    ).toBe(false)
    expect(
      m.record({ peerKey: 'p', at: -1, ok: true, bytesIn: 1, bytesOut: 1, durationMs: 1 }),
    ).toBe(false)
    expect(m.dailyRollup()).toEqual([])
  })

  it('drops rows older than the retention window', () => {
    const m = new SyncHealthMetrics()
    m.record({ peerKey: 'p', at: T0, ok: true, bytesIn: 1, bytesOut: 1, durationMs: 1 })
    m.record({
      peerKey: 'p',
      at: T0 + (METRICS_RETENTION_DAYS + 2) * DAY,
      ok: true,
      bytesIn: 1,
      bytesOut: 1,
      durationMs: 1,
    })
    expect(m.prune(T0 + (METRICS_RETENTION_DAYS + 2) * DAY)).toBe(1)
    expect(m.dailyRollup().map((r) => r.day)).toEqual(['2027-01-04'])
  })
})
