import { describe, expect, it } from 'vitest'
import {
  SAFETY_KEEP,
  SAFETY_MAX_TOTAL_BYTES,
  ageLabelParts,
  canSnapshot,
  isSnapshotId,
  listSnapshots,
  parseSnapshotId,
  pruneList,
  snapshotId,
  undoConfirmed,
} from '../src/backup-safety/index'

const at = (s: string) => new Date(s)

describe('snapshot ids', () => {
  it('round-trips the time and reason', () => {
    const id = snapshotId('replace', at('2026-12-03T00:12:00.123Z'))
    expect(id).toBe('pre-replace-20261203T001200123Z.json')
    expect(parseSnapshotId(id)).toEqual({ reason: 'replace', takenAt: '2026-12-03T00:12:00.123Z' })
  })
  it.each([
    '../etc/passwd',
    'pre-replace-20261203T001200123Z.json/../x',
    'pre-other-20261203T001200123Z.json',
    'pre-replace-20261303T001200123Z.json',
    'pre-replace-20261203T001200123Z.json.bak',
    '',
  ])('rejects %j', (bad) => {
    expect(isSnapshotId(bad)).toBe(false)
  })
  it('rejects non-strings', () => {
    expect(isSnapshotId(42)).toBe(false)
    expect(isSnapshotId(undefined)).toBe(false)
  })
})

const names = (ds: string[]) => ds.map((d) => ({ name: snapshotId('replace', at(d)), bytes: 10 }))

describe('listing and retention', () => {
  const files = [
    ...names(['2026-12-01T10:00:00.000Z', '2026-12-03T10:00:00.000Z', '2026-12-02T10:00:00.000Z']),
    { name: 'notes.txt', bytes: 5 },
  ]
  it('lists newest first, ignoring foreign files', () => {
    const l = listSnapshots(files)
    expect(l.map((s) => s.takenAt.slice(0, 10))).toEqual(['2026-12-03', '2026-12-02', '2026-12-01'])
  })
  it('orders mixed reasons by time, not by reason', () => {
    const mixed = [
      { name: snapshotId('undo', at('2026-12-01T00:00:00.000Z')), bytes: 1 },
      { name: snapshotId('replace', at('2026-12-02T00:00:00.000Z')), bytes: 1 },
    ]
    expect(listSnapshots(mixed).map((s) => s.reason)).toEqual(['replace', 'undo'])
  })
  it('keeps room for the snapshot about to be written', () => {
    const many = names([
      '2026-12-01T00:00:00.000Z',
      '2026-12-02T00:00:00.000Z',
      '2026-12-03T00:00:00.000Z',
      '2026-12-04T00:00:00.000Z',
      '2026-12-05T00:00:00.000Z',
    ])
    const doomed = pruneList(many)
    expect(SAFETY_KEEP).toBe(3)
    // keep 3 with one slot for the new copy: the two newest stay, the three oldest go
    expect(doomed).toEqual([many[2]!.name, many[1]!.name, many[0]!.name])
  })
  it('never lists a foreign file for deletion', () => {
    expect(
      pruneList([{ name: 'keep-me.json', bytes: 1 }, ...names(['2026-12-01T00:00:00.000Z'])]),
    ).toEqual([])
  })
  it('refuses when the kept snapshots plus the new one exceed the cap', () => {
    const big = [
      {
        name: snapshotId('replace', at('2026-12-01T00:00:00.000Z')),
        bytes: SAFETY_MAX_TOTAL_BYTES,
      },
    ]
    expect(canSnapshot(big, 1)).toEqual({ ok: false, reason: 'too-large' })
    expect(canSnapshot([], SAFETY_MAX_TOTAL_BYTES)).toEqual({ ok: true })
  })
  it('counts only snapshots that survive the prune', () => {
    const files3 = [
      {
        name: snapshotId('replace', at('2026-12-01T00:00:00.000Z')),
        bytes: SAFETY_MAX_TOTAL_BYTES,
      },
      { name: snapshotId('replace', at('2026-12-02T00:00:00.000Z')), bytes: 1 },
      { name: snapshotId('replace', at('2026-12-03T00:00:00.000Z')), bytes: 1 },
    ]
    expect(canSnapshot(files3, 1, 3)).toEqual({ ok: true })
  })
})

describe('wording helpers', () => {
  it('ages in the largest whole unit and never goes negative', () => {
    const now = at('2026-12-03T12:00:00.000Z')
    expect(ageLabelParts('2026-12-03T11:30:00.000Z', now)).toEqual({ unit: 'minute', n: 30 })
    expect(ageLabelParts('2026-12-03T09:00:00.000Z', now)).toEqual({ unit: 'hour', n: 3 })
    expect(ageLabelParts('2026-12-01T12:00:00.000Z', now)).toEqual({ unit: 'day', n: 2 })
    expect(ageLabelParts('2026-12-04T12:00:00.000Z', now)).toEqual({ unit: 'minute', n: 0 })
  })
  it('needs the exact word', () => {
    expect(undoConfirmed(' UNDO ')).toBe(true)
    expect(undoConfirmed('undo')).toBe(false)
  })
})
