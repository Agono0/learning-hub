import { describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import { installFromRelease } from '../src/template-package'
import type { StoredInstall } from '../src/template-package/install-store'
import {
  MAX_SNAPSHOTS,
  SNAPSHOT_RETENTION_MS,
  applyWithSnapshot,
  planRollback,
  pruneSnapshots,
  restoreSnapshot,
  snapshotInstall,
  type InstallSnapshot,
} from '../src/template-package/snapshot'

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')

function doc(version = '1.0.0'): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [A] },
      [A]: { id: A, kind: 'text', props: { text: version }, lock: 'open' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

function stored(version = '1.0.0', id_ = 'install-1'): StoredInstall {
  const install = installFromRelease(doc(version), version)
  return {
    id: id_,
    installedAt: 1_000,
    install: { ...install, nodeState: { [A]: 'learner answer' } },
    updates: [],
  }
}

const now = 1_800_000_000_000

describe('snapshotInstall (VTB-530 rule 1)', () => {
  it('captures the version and both halves of the copy', () => {
    const snapshot = snapshotInstall(stored('1.2.0'), 'snap-1', now)
    expect(snapshot).toMatchObject({
      id: 'snap-1',
      installId: 'install-1',
      version: '1.2.0',
      reason: 'pre-update',
    })
    const back = JSON.parse(snapshot.installJson) as StoredInstall
    expect(back.install.nodeState).toEqual({ [A]: 'learner answer' })
    expect(back.install.doc.nodes[A]).toMatchObject({ props: { text: '1.2.0' } })
  })
})

describe('restoreSnapshot (VTB-530 rule 2)', () => {
  it('restores the creator rows and the learner rows exactly', () => {
    const before = stored('1.0.0')
    const snapshot = snapshotInstall(before, 'snap-1', now)
    const result = restoreSnapshot(snapshot, 'install-1')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.stored.install.doc).toEqual(before.install.doc)
    expect(result.stored.install.nodeState).toEqual(before.install.nodeState)
    expect(result.stored.install.version).toBe('1.0.0')
  })

  it('refuses a snapshot taken for another install', () => {
    const snapshot = snapshotInstall(stored(), 'snap-1', now)
    const result = restoreSnapshot(snapshot, 'install-2')
    expect(result).toMatchObject({ ok: false, code: 'wrong-install' })
  })

  it('refuses a payload that no longer parses instead of half-applying it', () => {
    const snapshot: InstallSnapshot = {
      ...snapshotInstall(stored(), 'snap-1', now),
      installJson: '{',
    }
    expect(restoreSnapshot(snapshot, 'install-1')).toMatchObject({ ok: false, code: 'unreadable' })
  })
})

describe('planRollback (VTB-530 rules 3 and 4)', () => {
  it('offers the newest snapshot inside the window and pins the version it restores', () => {
    const snapshots = [
      snapshotInstall(stored('1.0.0'), 'snap-old', now - 5 * 24 * 60 * 60 * 1000),
      snapshotInstall(stored('1.1.0'), 'snap-new', now - 60_000),
    ]
    const plan = planRollback(snapshots, 'install-1', now)
    expect(plan).toMatchObject({ allowed: true, pinnedVersion: '1.1.0' })
    if (plan.allowed) expect(plan.snapshot.id).toBe('snap-new')
  })

  it('refuses once the window has passed', () => {
    const snapshots = [snapshotInstall(stored(), 'snap-old', now - SNAPSHOT_RETENTION_MS - 1)]
    expect(planRollback(snapshots, 'install-1', now)).toMatchObject({
      allowed: false,
      code: 'too-old',
    })
  })

  it('refuses when there is no snapshot for this install', () => {
    const snapshots = [snapshotInstall(stored('1.0.0', 'install-2'), 'snap-other', now)]
    expect(planRollback(snapshots, 'install-1', now)).toMatchObject({
      allowed: false,
      code: 'no-snapshot',
    })
  })
})

describe('applyWithSnapshot (VTB-530 rule 5)', () => {
  it('returns the new copy and the snapshot when the write succeeds', () => {
    const before = stored('1.0.0')
    const result = applyWithSnapshot(before, 'snap-1', now, (current) => ({
      ...current,
      install: { ...current.install, version: '1.1.0' },
    }))
    expect(result.ok).toBe(true)
    expect(result.stored.install.version).toBe('1.1.0')
    expect(result.snapshot.version).toBe('1.0.0')
  })

  it('restores the pre-update copy when a write fails halfway and reports why', () => {
    const before = stored('1.0.0')
    const result = applyWithSnapshot(before, 'snap-1', now, () => {
      throw new Error('write 4 of 6 failed')
    })
    expect(result.ok).toBe(false)
    expect(result.stored).toEqual(before)
    // The union narrows on `ok`, and `expect` does not narrow it, so the guard is the narrowing.
    if (result.ok) throw new Error('applyWithSnapshot reported success after a failed write')
    expect(result.message).toBe('write 4 of 6 failed')
  })
})

describe('pruneSnapshots (VTB-530 rules 3 and 6)', () => {
  const at = (minutesAgo: number, size = 10) =>
    ({
      id: `s${minutesAgo}`,
      installId: 'install-1',
      version: '1.0.0',
      installJson: 'x'.repeat(size),
      createdAt: now - minutesAgo * 60_000,
      reason: 'pre-update' as const,
    }) satisfies InstallSnapshot

  it('keeps the newest few and drops the rest', () => {
    const result = pruneSnapshots([at(30), at(20), at(10), at(1)], now)
    expect(result.kept).toHaveLength(MAX_SNAPSHOTS)
    expect(result.kept.map((s) => s.id)).toEqual(['s1', 's10', 's20'])
    expect(result.dropped.map((s) => s.id)).toEqual(['s30'])
  })

  it('drops an expired snapshot even when there is room for it', () => {
    const result = pruneSnapshots([at(SNAPSHOT_RETENTION_MS / 60_000 + 5), at(1)], now)
    expect(result.kept.map((s) => s.id)).toEqual(['s1'])
    expect(result.dropped).toHaveLength(1)
  })

  it('stops at the size cap and reports what was dropped', () => {
    const result = pruneSnapshots([at(1, 60), at(2, 60), at(3, 60)], now, { maxChars: 150 })
    expect(result.kept).toHaveLength(2)
    expect(result.droppedChars).toBe(60)
  })
})
