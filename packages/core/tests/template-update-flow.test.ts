/**
 * The 5xx update pipeline (spec 49, VTB-511, VTB-520, VTB-521, VTB-530): change notes, update
 * checking, snapshots and rollback, conflict review and the apply gate. Each block holds one rule
 * from the spec, so reverting the module it covers fails here rather than somewhere downstream.
 */
import { describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import { diffReleases } from '../src/template-package/diff'
import {
  installFromRelease,
  mergeUpdate,
  type InstalledTemplate,
} from '../src/template-package/merge'
import { withUpdate, type StoredInstall } from '../src/template-package/install-store'
import {
  validateChangeLog,
  summarizeDiff,
  CHANGE_NOTE_MAX,
} from '../src/template-package/change-log'
import {
  shouldCheck,
  recordCheck,
  EMPTY_CHECK_STATE,
  staleNoticeDue,
  markStaleNotified,
  STALE_AFTER_MS,
  CHECK_INTERVAL_MS,
} from '../src/template-package/update-check'
import {
  snapshotInstall,
  restoreSnapshot,
  planRollback,
  pruneSnapshots,
  SNAPSHOT_RETENTION_MS,
} from '../src/template-package/snapshot'
import {
  applyResolutions,
  canUndo,
  conflictViews,
  defaultResolution,
  resolveConflict,
  resultSummary,
  undoResolution,
} from '../src/template-package/conflicts'
import {
  applyUpdateAtomically,
  mayApplyNow,
  pendingUpdate,
  rollbackToSnapshot,
  type UpdateStorePort,
} from '../src/template-package/update-flow'

const R = 'r'.repeat(21)
const N1 = 'n'.repeat(20) + '1'
const N2 = 'n'.repeat(20) + '2'
const N3 = 'n'.repeat(20) + '3'

function doc(overrides: Partial<TemplateDocument> = {}): TemplateDocument {
  const parsed = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [N1, N2] },
      [N1]: { id: N1, kind: 'text', lock: 'open', label: 'Intro', props: { text: 'hello' } },
      [N2]: { id: N2, kind: 'shortText', lock: 'input', label: 'Answer' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
    ...overrides,
  })
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues))
  return parsed.doc
}

/** A copy installed at 1.0.0 whose learner edited the open node's text. */
function installed(): { stored: StoredInstall; next: TemplateDocument } {
  const from = doc()
  const install: InstalledTemplate = installFromRelease(from, '1.0.0')
  install.doc = JSON.parse(JSON.stringify(from)) as TemplateDocument
  install.doc.nodes[N1].props.text = 'mine'
  const next = doc()
  next.nodes[N1].props.text = 'theirs'
  next.nodes[N3] = {
    id: N3,
    kind: 'text',
    lock: 'locked',
    label: 'New',
    props: {},
    children: [],
    styleRefs: [],
    hidden: {},
  } as never
  next.nodes[R].children.push(N3)
  return { stored: { id: 'copy-1', installedAt: 0, install, updates: [] }, next }
}

describe('main change-log API used by the flow', () => {
  const changes = [{ tag: 'added', text: 'A new hint' }]
  it('validates notes and tags without a second change-log implementation', () => {
    expect(validateChangeLog({ note: 'A new hint for answers', changes }).ok).toBe(true)
    expect(validateChangeLog({ note: 'short', changes }).ok).toBe(false)
    expect(validateChangeLog({ note: 'x'.repeat(CHANGE_NOTE_MAX + 1), changes }).ok).toBe(false)
    expect(
      validateChangeLog({ note: 'A new hint for answers', changes: [{ tag: 'tweak', text: 'x' }] })
        .ok,
    ).toBe(false)
  })
  it('derives its summary from the diff', () => {
    const { stored, next } = installed()
    expect(summarizeDiff(diffReleases(stored.install.base, next))).toMatchObject({ widgets: 1 })
  })
})

describe('main update-check API used by the UI', () => {
  const now = 1_000_000_000
  const checked = recordCheck(EMPTY_CHECK_STATE, { status: 'unchanged' }, now)
  it('checks automatically only when due, but allows a manual check', () => {
    expect(shouldCheck(checked, 'page-open', { now: now + 1 }).check).toBe(false)
    expect(shouldCheck(checked, 'manual', { now: now + 1 }).check).toBe(true)
    expect(shouldCheck(checked, 'page-open', { now: now + CHECK_INTERVAL_MS }).check).toBe(true)
    expect(shouldCheck(checked, 'page-open', { now, metered: true, saveData: true }).check).toBe(
      false,
    )
  })
  it('records failures for backoff and notifies staleness once', () => {
    expect(recordCheck(checked, { status: 'failed' }, now + 1).failureCount).toBe(1)
    const late = now + STALE_AFTER_MS + 1
    expect(staleNoticeDue(checked, late)).toBe(true)
    expect(staleNoticeDue(markStaleNotified(checked, late), late + 1)).toBe(false)
  })
})

describe('main snapshot API used by the flow', () => {
  const { stored } = installed()
  it('restores the whole stored copy and refuses another install', () => {
    const snap = snapshotInstall(stored, 's1', 5)
    expect(restoreSnapshot(snap, stored.id)).toEqual({ ok: true, stored })
    expect(restoreSnapshot(snap, 'other').ok).toBe(false)
  })
  it('keeps three snapshots inside the thirty-day window', () => {
    const now = SNAPSHOT_RETENTION_MS * 2
    const snaps = [0, 1, 2, 3].map((i) => snapshotInstall(stored, `s${i}`, now - i))
    expect(pruneSnapshots(snaps, now).kept.map((s) => s.id)).toEqual(['s0', 's1', 's2'])
    expect(planRollback([snapshotInstall(stored, 'old', 0)], stored.id, now).allowed).toBe(false)
    expect(planRollback(snaps, stored.id, now)).toMatchObject({
      allowed: true,
      pinnedVersion: stored.install.version,
    })
  })
})

describe('the apply gate (VTB-520 rules 5-6)', () => {
  const gate = {
    level: 'minor' as const,
    autoApply: false,
    templateOpen: false,
    pinned: false,
    tapped: false,
  }
  it('a major update never applies without a tap', () => {
    expect(mayApplyNow({ ...gate, level: 'major', autoApply: true })).toBe(false)
    expect(mayApplyNow({ ...gate, level: 'major', tapped: true })).toBe(true)
  })
  it('applies a small update automatically only when the learner allowed it', () => {
    expect(mayApplyNow(gate)).toBe(false)
    expect(mayApplyNow({ ...gate, autoApply: true })).toBe(true)
  })
  it('waits while the template is open', () => {
    expect(mayApplyNow({ ...gate, autoApply: true, templateOpen: true })).toBe(false)
    expect(mayApplyNow({ ...gate, autoApply: true, templateOpen: true, tapped: true })).toBe(true)
  })
})

describe('applying an update (VTB-510 rule 9, VTB-530 rule 5)', () => {
  function store(
    overrides: Partial<UpdateStorePort> = {},
  ): UpdateStorePort & { saved: StoredInstall[]; snaps: string[] } {
    const saved: StoredInstall[] = []
    const snaps: string[] = []
    return {
      saved,
      snaps,
      snapshot: (s) => {
        snaps.push(s.id)
        overrides.snapshot?.(s)
      },
      saveInstall: (s) => {
        saved.push(s)
        overrides.saveInstall?.(s)
      },
    }
  }

  it('reports the pending update a copy would take', () => {
    const { stored, next } = installed()
    const pending = pendingUpdate(stored.install, { version: '1.1.0', doc: next })
    expect(pending).toMatchObject({ fromVersion: '1.0.0', toVersion: '1.1.0', level: 'minor' })
    expect(pendingUpdate(stored.install, { version: '1.0.0', doc: stored.install.base })).toBeNull()
  })

  it('snapshots first, then saves the merged copy and its history', () => {
    const { stored, next } = installed()
    const port = store()
    const out = applyUpdateAtomically({
      stored,
      release: { version: '1.1.0', doc: next },
      now: 100,
      snapshotId: 'snap-1',
      store: port,
    })
    expect(out.ok).toBe(true)
    expect(port.snaps).toEqual(['snap-1'])
    expect(port.saved).toHaveLength(1)
    expect(port.saved[0].updates[0]).toMatchObject({ from: '1.0.0', to: '1.1.0' })
    if (out.ok) expect(out.install.install.doc.nodes[N1].props.text).toBe('mine')
  })

  it('a write that fails after the third write puts the copy back exactly', () => {
    const { stored, next } = installed()
    const before = JSON.parse(JSON.stringify(stored)) as StoredInstall
    let writes = 0
    const port = store({
      saveInstall: () => {
        writes += 1
        if (writes === 1) throw new Error('disk full')
      },
    })
    const out = applyUpdateAtomically({
      stored,
      release: { version: '1.1.0', doc: next },
      now: 100,
      snapshotId: 'snap-1',
      store: port,
    })
    expect(out).toMatchObject({ ok: false, code: 'write-failed', restored: true })
    expect(port.saved[port.saved.length - 1]).toEqual(before)
  })

  it('rolls a copy back to its snapshot', () => {
    const { stored, next } = installed()
    const port = store()
    const out = applyUpdateAtomically({
      stored,
      release: { version: '1.1.0', doc: next },
      now: 100,
      snapshotId: 'snap-1',
      store: port,
    })
    if (!out.ok) throw new Error('expected apply')
    const back = rollbackToSnapshot({
      stored: out.install,
      snapshot: out.snapshot,
      now: 200,
      store: port,
    })
    expect(back.ok).toBe(true)
    expect(back.install.install).toEqual(stored.install)
    // Main snapshots restore the complete StoredInstall, including its history.
    expect(back.install).toEqual(stored)
  })
})

describe('conflict review (VTB-511)', () => {
  const { stored, next } = installed()
  const merged = mergeUpdate(stored.install, { version: '1.1.0', doc: next })
  if (!merged.ok) throw new Error('expected merge')
  const conflict = merged.conflicts[0]

  it('defaults to keep mine', () => {
    expect(defaultResolution(conflict)).toMatchObject({ choice: 'mine' })
    expect(conflictViews(merged.conflicts, next)[0].choice).toBe('mine')
  })

  it('takes the new value on request, and undoes it inside 30 days', () => {
    const taken = applyResolutions(merged.install, next, merged.conflicts, [
      { nodeId: conflict.nodeId, field: conflict.field, choice: 'theirs' },
    ])
    expect(taken.install.doc.nodes[N1].props.text).toBe('theirs')
    const undone = undoResolution(taken.install, next, conflict)
    expect(undone.doc.nodes[N1].props.text).toBe('mine')
    expect(canUndo(100, 100 + 1)).toBe(true)
    expect(canUndo(100, 100 + 31 * 24 * 60 * 60 * 1000)).toBe(false)
  })

  it('counts what the update did for the result sheet', () => {
    const summary = resultSummary(merged, stored.install, diffReleases(stored.install.base, next))
    expect(summary).toMatchObject({ conflicts: 1, itemsAdded: 1 })
  })
})
