import { describe, expect, it } from 'vitest'
import {
  STALE_ATTEMPT_MS,
  canStart,
  checkStorage,
  mergeAutosaves,
  nextDownloadAction,
  resumeOnDevice,
  storageRows,
  sweepPacks,
  verifyAtOpen,
  versionVerdict,
  type StoredPack,
} from '../src/exam-rules/packs'

describe('pack download (ARE-091)', () => {
  it('names the needed size when storage is short', () => {
    expect(checkStorage(500, 400)).toEqual({ ok: false, neededBytes: 500 })
    expect(checkStorage(500, 500)).toEqual({ ok: true, neededBytes: 0 })
    expect(checkStorage(500, 520, 50)).toEqual({ ok: false, neededBytes: 550 })
  })

  it('rejects a nonsense pack size', () => {
    expect(checkStorage(Number.NaN, 1000).ok).toBe(false)
    expect(checkStorage(-1, 1000).ok).toBe(false)
  })

  it('resumes or restarts an interrupted download', () => {
    expect(nextDownloadAction({ receivedBytes: 10, totalBytes: 100, resumable: true })).toBe(
      'resume',
    )
    expect(nextDownloadAction({ receivedBytes: 10, totalBytes: 100, resumable: false })).toBe(
      'restart',
    )
    expect(nextDownloadAction({ receivedBytes: 0, totalBytes: 100, resumable: true })).toBe(
      'restart',
    )
    expect(nextDownloadAction({ receivedBytes: 100, totalBytes: 100, resumable: true })).toBe(
      'none',
    )
  })

  it('never starts a partial pack', () => {
    expect(canStart('downloading')).toBe(false)
    expect(canStart('interrupted')).toBe(false)
    expect(canStart('corrupt')).toBe(false)
    expect(canStart('ready')).toBe(true)
    expect(canStart('in-progress')).toBe(true)
  })

  it('deletes a corrupt pack at open', () => {
    expect(verifyAtOpen('abc', 'abc')).toEqual({ action: 'open' })
    expect(verifyAtOpen('abc', 'abd')).toEqual({ action: 'delete-and-offer-download' })
  })
})

describe('pack version (ARE-090)', () => {
  it('runs its own version and notes a newer one', () => {
    expect(
      versionVerdict({ downloadedVersion: 2, latestVersion: 3, profileArchived: false }),
    ).toEqual({
      runVersion: 2,
      notice: 'newer-format-exists',
      canRun: true,
      resultLabelVersion: 2,
    })
  })

  it('has no notice when current, and still runs an archived profile', () => {
    const v = versionVerdict({ downloadedVersion: 3, latestVersion: 3, profileArchived: true })
    expect(v.notice).toBeNull()
    expect(v.canRun).toBe(true)
  })
})

describe('pack storage (ARE-088)', () => {
  const packs: StoredPack[] = [
    { id: 'a', state: 'ready', sizeBytes: 10, expiresAt: 100 },
    { id: 'b', state: 'ready', sizeBytes: 10, expiresAt: 900 },
    { id: 'c', state: 'in-progress', sizeBytes: 10, expiresAt: 100 },
    { id: 'd', state: 'synced', sizeBytes: 10, expiresAt: 900 },
    { id: 'e', state: 'awaiting-sync', sizeBytes: 10, expiresAt: 100 },
  ]

  it('sweeps expired unstarted packs and synced content, never in-progress work', () => {
    const r = sweepPacks(packs, 500)
    expect(r.remove).toEqual(['a', 'd'])
    expect(r.log).toHaveLength(2)
  })

  it('lists size and state and blocks deleting live attempts', () => {
    const rows = storageRows(packs)
    expect(rows.map((r) => [r.id, r.canDelete])).toEqual([
      ['a', true],
      ['b', true],
      ['c', false],
      ['d', true],
      ['e', false],
    ])
  })
})

describe('multi-device attempts (ARE-093)', () => {
  const now = 10_000_000
  const att = { deviceId: 'phone', closed: false, lastSaveAt: now - 60_000, packBound: false }

  it('lets the same device resume', () => {
    expect(resumeOnDevice(att, 'phone', now)).toEqual({ canResume: true, stolen: false })
  })

  it('blocks a second device while the first is active', () => {
    expect(resumeOnDevice(att, 'laptop', now)).toEqual({
      canResume: false,
      reason: 'active-elsewhere',
    })
  })

  it('allows the takeover after 15 minutes without a save and marks it stolen', () => {
    const stale = { ...att, lastSaveAt: now - STALE_ATTEMPT_MS }
    expect(resumeOnDevice(stale, 'laptop', now)).toEqual({ canResume: true, stolen: true })
    expect(
      resumeOnDevice({ ...att, lastSaveAt: now - STALE_ATTEMPT_MS + 1 }, 'laptop', now).canResume,
    ).toBe(false)
  })

  it('allows a resume after the first device closes, without a steal', () => {
    expect(resumeOnDevice({ ...att, closed: true }, 'laptop', now)).toEqual({
      canResume: true,
      stolen: false,
    })
  })

  it('never roams an open pack attempt', () => {
    const pack = { ...att, packBound: true, lastSaveAt: 0 }
    expect(resumeOnDevice(pack, 'laptop', now)).toEqual({
      canResume: false,
      reason: 'device-bound',
    })
  })

  it('merges autosaves by latest acknowledged write per question', () => {
    const merged = mergeAutosaves(
      [
        { questionId: 'q1', value: 'a', ackSeq: 3 },
        { questionId: 'q2', value: 'x', ackSeq: 1 },
      ],
      [
        { questionId: 'q1', value: 'b', ackSeq: 5 },
        { questionId: 'q3', value: 'z', ackSeq: 2 },
      ],
    )
    expect(merged).toEqual([
      { questionId: 'q1', value: 'b', ackSeq: 5 },
      { questionId: 'q2', value: 'x', ackSeq: 1 },
      { questionId: 'q3', value: 'z', ackSeq: 2 },
    ])
  })
})
