/**
 * Upload quarantine rows (PRM-590 to PRM-593): a file starts pending, only one result is applied,
 * a late result is refused, and the queue health counts what never reported.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  getFileScan,
  initDb,
  listFileScans,
  queueFileScan,
  recordScanResult,
  scanQueueHealth,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-06-30T12:00:00.000Z'
const MIN = 60_000
const at = (msAgo: number) => new Date(Date.parse(NOW) - msAgo).toISOString()

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-file-scans-')), 's.db') })
})

describe('queue', () => {
  it('starts every file pending with the queue time recorded', () => {
    const scan = queueFileScan({ fileId: 'f1', workspaceId: 'w1', actorId: 'u1' }, { db, now: NOW })
    expect(scan.state).toBe('pending')
    expect(scan.transitions).toHaveLength(1)
    const stored = getFileScan('f1', { db })!
    expect(stored.state).toBe('pending')
    expect(stored.transitions[0]).toMatchObject({ state: 'pending', at: NOW })
  })

  it('scans a tiny file too, since size is not a safety signal', () => {
    const scan = queueFileScan({ fileId: 'tiny', workspaceId: 'w1' }, { db, now: NOW })
    expect(scan.state).toBe('pending')
  })

  it('returns null for a file that was never queued', () => {
    expect(getFileScan('ghost', { db })).toBeNull()
  })
})

describe('results', () => {
  it('applies one clean result and records it', () => {
    queueFileScan({ fileId: 'f2', workspaceId: 'w2' }, { db, now: at(5 * MIN) })
    const out = recordScanResult({ fileId: 'f2', state: 'clean' }, { db, now: NOW })
    expect(out.state).toBe('clean')
    expect(out.transitions).toHaveLength(2)
    expect(out.transitions[1]).toMatchObject({ state: 'clean', at: NOW, actor: 'scanner' })
    expect(getFileScan('f2', { db })!.state).toBe('clean')
  })

  it('refuses a second result, so a blocked file cannot be flipped to clean', () => {
    queueFileScan({ fileId: 'f3', workspaceId: 'w2' }, { db, now: at(5 * MIN) })
    recordScanResult({ fileId: 'f3', state: 'blocked', reason: 'macro found' }, { db, now: NOW })
    expect(() => recordScanResult({ fileId: 'f3', state: 'clean' }, { db, now: at(0) })).toThrow(
      /already finished/,
    )
    expect(getFileScan('f3', { db })!.state).toBe('blocked')
  })

  it('refuses a result for a file with no queued scan', () => {
    expect(() => recordScanResult({ fileId: 'nope', state: 'clean' }, { db, now: NOW })).toThrow(
      /no queued scan/,
    )
  })

  it('keeps unscannable distinct from blocked', () => {
    queueFileScan({ fileId: 'f4', workspaceId: 'w2' }, { db, now: at(5 * MIN) })
    const out = recordScanResult(
      { fileId: 'f4', state: 'unscannable', reason: 'unknown format' },
      { db, now: NOW },
    )
    expect(out.state).toBe('unscannable')
  })
})

describe('queue health', () => {
  it('reports a scan that never ran', () => {
    queueFileScan({ fileId: 'stuck', workspaceId: 'w3' }, { db, now: at(40 * MIN) })
    queueFileScan({ fileId: 'fresh', workspaceId: 'w3' }, { db, now: at(MIN) })
    const health = scanQueueHealth('w3', { db, nowMs: Date.parse(NOW) })
    expect(health).toMatchObject({ pending: 2, stuck: 1, unhealthy: true })
  })

  it('lists a workspace only, newest first', () => {
    queueFileScan({ fileId: 'older', workspaceId: 'w4' }, { db, now: at(10 * MIN) })
    queueFileScan({ fileId: 'newer', workspaceId: 'w4' }, { db, now: at(MIN) })
    queueFileScan({ fileId: 'elsewhere', workspaceId: 'w5' }, { db, now: NOW })
    expect(listFileScans('w4', { db }).map((s) => s.fileId)).toEqual(['newer', 'older'])
  })
})
