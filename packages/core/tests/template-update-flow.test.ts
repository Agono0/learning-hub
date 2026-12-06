/**
 * The 5xx update pipeline (spec 49, VTB-511, VTB-520, VTB-521, VTB-530): change notes, update
 * checking, snapshots and rollback, conflict review and the apply gate. Each block holds one rule
 * from the spec, so reverting the module it covers fails here rather than somewhere downstream.
 */
import { en as l9CoursesSocialEn } from '../src/i18n/catalogs/lanes/l9-courses-social'
import { en as s6mInboxEn } from '../src/i18n/catalogs/lanes/s6m-inbox'
import { describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import { diffReleases } from '../src/template-package/diff'
import { installFromRelease, mergeUpdate, type InstalledTemplate } from '../src/template-package/merge'
import { withUpdate, type StoredInstall } from '../src/template-package/install-store'
import {
  NOTE_MAX,
  checkChangeNote,
  generatedSummary,
  noteContradictions,
  readChangeLog,
  touchesLearnerData,
} from '../src/template-package/change-log'
import {
  CHECK_WINDOW_MS,
  EMPTY_CHECK_STATE,
  STALE_AFTER_MS,
  conditionalHeaders,
  dueForCheck,
  isStale,
  lastCheckedLabel,
  noteStaleNotified,
  readCheckResponse,
  shouldNotifyStale,
  skipForConnection,
} from '../src/template-package/update-check'
import {
  SNAPSHOT_DAYS,
  SNAPSHOT_DAY_MS,
  canRollback,
  pinAfterRollback,
  isPinnedTo,
  pruneSnapshots,
  restoreSnapshot,
  takeSnapshot,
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
      [N2]: { id: N2, kind: 'shortText', lock: 'input', label: l9CoursesSocialEn['l9.buddies.check.answer'] },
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
  next.nodes[N3] = { id: N3, kind: 'text', lock: 'locked', label: s6mInboxEn['s6m.inbox.tabNew'], props: {}, children: [], styleRefs: [], hidden: {} } as never
  next.nodes[R].children.push(N3)
  return { stored: { id: 'copy-1', installedAt: 0, install, updates: [] }, next }
}

describe('change log (VTB-520 rules 1-3)', () => {
  const from = doc()
  const to = doc()
  to.nodes[N2].props.placeholder = 'type here'
  const diff = diffReleases(from, to)

  it('requires a note of 10 to 600 characters', () => {
    expect(checkChangeNote({ note: '', diff })).toMatchObject({ ok: false, code: 'note-required' })
    expect(checkChangeNote({ note: 'short', diff })).toMatchObject({ ok: false, code: 'note-too-short' })
    expect(checkChangeNote({ note: 'x'.repeat(NOTE_MAX + 1), diff })).toMatchObject({
      ok: false,
      code: 'note-too-long',
    })
    const ok = checkChangeNote({ note: 'Adds a hint to the answer box.', diff, language: 'ar' })
    expect(ok.ok).toBe(true)
    if (ok.ok) expect(ok.log.language).toBe('ar')
  })

  it('tags every change line and refuses an unknown tag', () => {
    const ok = checkChangeNote({
      note: 'Adds a hint to the answer box.',
      changes: [{ tag: 'added', text: 'hint on the answer' }],
      diff,
    })
    expect(ok.ok).toBe(true)
    if (ok.ok) expect(ok.log.changes[0]).toEqual({ tag: 'added', text: 'hint on the answer' })
    expect(
      checkChangeNote({
        note: 'Adds a hint to the answer box.',
        changes: [{ tag: 'tweak', text: 'x' }],
        diff,
      }),
    ).toMatchObject({ ok: false, code: 'bad-tag' })
  })

  it('generates a summary from the diff beside the note', () => {
    expect(generatedSummary(diff)).toMatchObject({ widgets: 0, total: diff.total })
    const added = diffReleases(from, installed().next)
    expect(generatedSummary(added).widgets).toBe(1)
  })

  it('flags a note that contradicts its diff', () => {
    const styled = doc({
      nodes: {
        [R]: { id: R, kind: 'stack', children: [N1, N2] },
        [N1]: {
          id: N1,
          kind: 'text',
          lock: 'open',
          label: 'Intro',
          props: { text: 'hello' },
          styleRefs: ['l1'],
        },
        [N2]: { id: N2, kind: 'shortText', lock: 'input', label: l9CoursesSocialEn['l9.buddies.check.answer'] },
      },
      styleLayers: {
        l1: {
          id: 'l1',
          type: 'local',
          nodeId: N1,
          declarations: [{ property: 'padding', value: { type: 'number', number: 8 } }],
        },
      },
    })
    const layout = diffReleases(from, styled)
    expect(noteContradictions('Fixes a typo. No layout changes.', layout)).toContainEqual({
      code: 'claims-no-layout-changes',
      detail: expect.any(String),
    })
    const removals = diffReleases(from, doc({ nodes: { [R]: { id: R, kind: 'stack', children: [N1] }, [N1]: from.nodes[N1] } }))
    expect(noteContradictions('Nothing was removed this time.', removals)).toContainEqual({
      code: 'claims-nothing-removed',
      detail: expect.any(String),
    })
    expect(noteContradictions('Fixes a typo in the intro.', diff)).toEqual([])
  })

  it('says whether a release can reach what the learner typed', () => {
    expect(touchesLearnerData(diffReleases(from, doc()))).toBe(false)
    const retyped = doc()
    retyped.nodes[N2].kind = 'longText'
    expect(touchesLearnerData(diffReleases(from, retyped))).toBe(true)
  })

  it('reads a published note back and refuses a damaged one', () => {
    const log = checkChangeNote({ note: 'Adds a hint to the answer box.', diff })
    if (!log.ok) throw new Error('expected ok')
    expect(readChangeLog(log.log)).toMatchObject({ note: 'Adds a hint to the answer box.' })
    expect(readChangeLog({ note: 'x' })).toBeNull()
    expect(readChangeLog(null)).toBeNull()
  })
})

describe('update checking (VTB-521)', () => {
  const now = 1_000_000_000
  const checked = { ...EMPTY_CHECK_STATE, lastCheckedAt: now - 1000, hostAnsweredAt: now - 1000 }

  it('checks an automatic run at most once per six hours, and always on a manual one', () => {
    expect(dueForCheck(checked, now, 'open')).toBe(false)
    expect(dueForCheck(checked, now, 'app-start')).toBe(false)
    expect(dueForCheck(checked, now, 'manual')).toBe(true)
    expect(dueForCheck(checked, now + CHECK_WINDOW_MS, 'open')).toBe(true)
    expect(dueForCheck(EMPTY_CHECK_STATE, now, 'open')).toBe(true)
  })

  it('skips an automatic check on a metered connection when saving data', () => {
    expect(skipForConnection({ trigger: 'open', saveData: true, metered: true })).toBe(true)
    expect(skipForConnection({ trigger: 'manual', saveData: true, metered: true })).toBe(false)
    expect(skipForConnection({ trigger: 'open', saveData: true, metered: false })).toBe(false)
  })

  it('sends the stored ETag and downloads nothing on a 304', () => {
    const state = { ...checked, etag: 'W/"v3"' }
    expect(conditionalHeaders(state)).toEqual({ 'If-None-Match': 'W/"v3"' })
    const r = readCheckResponse(state, { status: 304 }, now)
    expect(r).toMatchObject({ outcome: 'not-modified', download: false })
    expect(r.state.etag).toBe('W/"v3"')
    expect(r.state.lastCheckedAt).toBe(now)
  })

  it('takes a 200 as a new release and keeps its ETag', () => {
    const r = readCheckResponse(EMPTY_CHECK_STATE, { status: 200, etag: 'W/"v4"' }, now)
    expect(r).toMatchObject({ outcome: 'updated', download: true })
    expect(r.state).toMatchObject({ etag: 'W/"v4"', hostAnsweredAt: now })
  })

  it('leaves the state alone when the request failed', () => {
    const r = readCheckResponse(checked, { status: null }, now)
    expect(r.outcome).toBe('failed')
    expect(r.state).toBe(checked)
  })

  it('marks a host stale after 30 days and says so once', () => {
    const late = now + STALE_AFTER_MS + 1
    expect(isStale(checked, late)).toBe(true)
    expect(shouldNotifyStale(checked, late)).toBe(true)
    const told = noteStaleNotified(checked, late)
    expect(shouldNotifyStale(told, late + 1)).toBe(false)
    expect(lastCheckedLabel(checked, late)).toBe('stale')
    expect(lastCheckedLabel(EMPTY_CHECK_STATE, now)).toBe('never')
  })
})

describe('snapshots and rollback (VTB-530)', () => {
  const { stored } = installed()

  it('restores both halves of the copy exactly', () => {
    const snap = takeSnapshot({ installId: 'copy-1', install: stored.install, at: 5, id: 's1' })
    const back = restoreSnapshot(snap)
    expect(back).toEqual(stored.install)
    back.doc.nodes[N1].props.text = 'changed'
    expect(snap.install.doc.nodes[N1].props.text).toBe('mine')
  })

  it('keeps three and drops anything older than 30 days', () => {
    const now = 100 * SNAPSHOT_DAY_MS
    const snaps = [0, 1, 2, 3].map((i) =>
      takeSnapshot({
        installId: 'copy-1',
        install: stored.install,
        at: now - i * SNAPSHOT_DAY_MS,
        id: `s${i}`,
      }),
    )
    expect(pruneSnapshots(snaps, now).map((s) => s.id)).toEqual(['s0', 's1', 's2'])
    const old = takeSnapshot({ installId: 'copy-1', install: stored.install, at: 0, id: 'old' })
    expect(canRollback(old, now)).toBe(false)
    expect(pruneSnapshots([old, ...snaps], now).some((s) => s.id === 'old')).toBe(false)
  })

  it('stops at three times the package size', () => {
    const now = 100
    const snaps = [0, 1, 2].map((i) =>
      takeSnapshot({ installId: 'copy-1', install: stored.install, at: now - i, id: `s${i}` }),
    )
    const one = JSON.stringify(snaps[0]).length
    expect(pruneSnapshots(snaps, now, Math.floor(one / 2)).length).toBe(1)
    expect(pruneSnapshots(snaps, now, one * 3).length).toBe(3)
  })

  it('pins the copy to the version it rolled back to', () => {
    const pin = pinAfterRollback({ id: 's', installId: 'c', version: '1.0.0', at: 0, install: stored.install }, 10)
    expect(isPinnedTo(pin, '1.0.0')).toBe(true)
    expect(isPinnedTo(pin, '1.1.0')).toBe(false)
  })
})

describe('the apply gate (VTB-520 rules 5-6)', () => {
  const gate = { level: 'minor' as const, autoApply: false, templateOpen: false, pinned: false, tapped: false }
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
  function store(overrides: Partial<UpdateStorePort> = {}): UpdateStorePort & { saved: StoredInstall[]; snaps: string[] } {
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
    const back = rollbackToSnapshot({ stored: out.install, snapshot: out.snapshot, now: 200, store: port })
    expect(back.ok).toBe(true)
    expect(back.install.install).toEqual(stored.install)
    // The history is the log of what happened; a rollback moves the copy back, not the log.
    expect(back.install.updates).toHaveLength(1)
    expect(back.install.updates[0]).toMatchObject({ from: '1.0.0', to: '1.1.0' })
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
