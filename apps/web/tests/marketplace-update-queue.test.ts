import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { MAX_APPLIES_PER_OPEN, type QueuedUpdate } from '@learning-hub/core/marketplace/offline-ops'
import {
  clearQueuedUpdate,
  loadUpdates,
  markApplied,
  planUpdates,
  pruneRemoved,
  queueFromCatalog,
  saveUpdates,
  skipUpdate,
  updateCandidates,
  type CatalogSnapshot,
} from '../src/lib/marketplace-update-queue'
import { UpdateQueueView, type UpdateRow } from '../src/components/marketplace/UpdateQueuePanel'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

/**
 * The update queue's surface (MKT-903). The rules are tested in `packages/core`; what is tested here
 * is the half a person meets: what gets queued from the catalog, what survives a refresh, what the
 * panel offers, and that nothing applies over local edits or beyond the per-visit budget.
 */
function fakeStore() {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

const snapshot = (
  items: Array<[string, number]>,
  installs: Record<string, number>,
): CatalogSnapshot => ({
  items: items.map(([id, version]) => ({ id, version })),
  installs,
})

const entry = (over: Partial<QueuedUpdate> = {}): QueuedUpdate => ({
  themeId: 'dusk',
  fromVersion: '1',
  toVersion: '2',
  major: false,
  queuedAt: '2026-12-03T06:00:00Z',
  ...over,
})

describe('the update queue the app keeps', () => {
  it('queues only installed themes whose published version is newer', () => {
    const candidates = updateCandidates(
      snapshot(
        [
          ['dusk', 3],
          ['dawn', 2],
          ['noon', 1],
        ],
        { dusk: 2, dawn: 2 },
      ),
      0,
    )
    expect(candidates.map((c) => [c.themeId, c.fromVersion, c.toVersion])).toEqual([
      ['dusk', '2', '3'],
    ])
    // A catalog that says nothing about majors reads as 1 on both sides, so this is ordinary.
    expect(candidates[0]!.major).toBe(false)
  })

  it('marks an entry major when the installed and published majors differ, and only then', () => {
    const withMajors = (installedMajor: number, targetMajor: number): CatalogSnapshot => ({
      items: [{ id: 'dusk', version: 4, major: targetMajor }],
      installs: { dusk: 3 },
      installMajors: { dusk: installedMajor },
    })
    const bumped = updateCandidates(withMajors(1, 2), 0)
    expect(bumped).toHaveLength(1)
    expect(bumped[0]!.major).toBe(true)

    // A counter bump inside the same major is an ordinary update, whatever the numbers are.
    expect(updateCandidates(withMajors(2, 2), 0)[0]!.major).toBe(false)
    expect(updateCandidates(withMajors(2, 3), 0)[0]!.major).toBe(true)
  })

  it('keeps one entry per theme and version across two refreshes', () => {
    const store = fakeStore()
    const catalog = snapshot([['dusk', 2]], { dusk: 1 })
    queueFromCatalog(catalog, store, 0)
    const after = queueFromCatalog(catalog, store, 1000)
    expect(after).toHaveLength(1)
    expect(loadUpdates(store)).toHaveLength(1)
  })

  it('drops an entry whose target version is no longer published, and keeps the rest', () => {
    const store = fakeStore()
    saveUpdates(
      [entry({ themeId: 'dusk', toVersion: '2' }), entry({ themeId: 'dawn', toVersion: '4' })],
      store,
    )
    const pruned = pruneRemoved(loadUpdates(store), snapshot([['dawn', 4]], { dusk: 1, dawn: 3 }))
    expect(pruned.queue.map((q) => q.themeId)).toEqual(['dawn'])
    expect(pruned.dropped.map((q) => q.themeId)).toEqual(['dusk'])
  })

  it('applies nothing offline and holds an edited theme out of the plan', () => {
    const queue = [entry({ themeId: 'clean' }), entry({ themeId: 'edited' })]
    const offline = planUpdates(queue, { online: false, editedThemeIds: ['edited'] })
    expect(offline.apply).toEqual([])
    expect(offline.needsConnection).toBe(true)
    const online = planUpdates(queue, { online: true, editedThemeIds: ['edited'] })
    expect(online.apply.map((q) => q.themeId)).toEqual(['clean'])
    expect(online.waitingForEdits.map((q) => q.themeId)).toEqual(['edited'])
  })

  it('never plans more than the per-visit budget', () => {
    const queue = Array.from({ length: 6 }, (_, i) => entry({ themeId: `t${i}` }))
    const plan = planUpdates(queue, { online: true, editedThemeIds: [] })
    expect(plan.apply).toHaveLength(MAX_APPLIES_PER_OPEN)
    expect(plan.deferred).toHaveLength(3)
  })

  it('takes an applied or skipped entry out of storage, and a rollback clears the theme', () => {
    const store = fakeStore()
    saveUpdates(
      [entry({ themeId: 'dusk', toVersion: '2' }), entry({ themeId: 'dawn', toVersion: '4' })],
      store,
    )
    saveUpdates(markApplied(loadUpdates(store), 'dusk', '2'), store)
    expect(loadUpdates(store).map((q) => q.themeId)).toEqual(['dawn'])
    saveUpdates(skipUpdate(loadUpdates(store), 'dawn', '4'), store)
    expect(loadUpdates(store)).toEqual([])
    saveUpdates([entry({ themeId: 'dusk' })], store)
    expect(clearQueuedUpdate('dusk', store)).toEqual([])
  })
})

describe('the updates panel', () => {
  const rows: UpdateRow[] = [
    {
      update: entry({ themeId: 'dusk', fromVersion: '1', toVersion: '2' }),
      edited: false,
      name: 'Dusk',
    },
    {
      update: entry({ themeId: 'dawn', fromVersion: '3', toVersion: '4' }),
      edited: true,
      name: 'Dawn',
    },
  ]
  const render = (over: Partial<Parameters<typeof UpdateQueueView>[0]> = {}) => {
    const { t } = createTranslator('en')
    return renderToStaticMarkup(
      createElement(UpdateQueueView, {
        t,
        rows,
        dropped: [],
        online: true,
        budgetLeft: 3,
        busy: false,
        onApply: () => {},
        onKeepBoth: () => {},
        onKeepMine: () => {},
        onSkip: () => {},
        ...over,
      }),
    )
  }

  it('offers update and skip on a clean row, and the two choices on an edited one', () => {
    const html = render()
    expect(html).toContain('Updates waiting')
    expect(html).toContain('Dusk')
    expect(html).toContain('Version 1 to 2')
    expect(html).toContain('Update')
    expect(html).toContain('Skip')
    expect(html).toContain('Your version has changes')
    expect(html).toContain('Keep my version')
    expect(html).toContain('Save as new design')
    expect(html.match(/data-testid="update-row"/g)).toHaveLength(2)
  })

  it('says it is waiting for a connection and disables the apply button offline', () => {
    const html = render({ online: false })
    expect(html).toContain('No connection: updates wait for one.')
    expect(html).toContain('disabled')
  })

  it('reports a dropped update with the version that is gone', () => {
    const html = render({ dropped: ['7'] })
    expect(html).toContain('Version 7 is no longer published')
  })

  it('renders nothing when the queue is empty and nothing was dropped', () => {
    expect(render({ rows: [] })).toBe('')
  })

  it('speaks Arabic in Arabic', () => {
    const { t } = createTranslator('ar')
    const html = renderToStaticMarkup(
      createElement(UpdateQueueView, {
        t,
        rows,
        dropped: [],
        online: true,
        budgetLeft: 3,
        busy: false,
        onApply: () => {},
        onKeepBoth: () => {},
        onKeepMine: () => {},
        onSkip: () => {},
      }),
    )
    expect(html).toContain('تحديثات في الانتظار')
    expect(html).toContain('نسختك عليها تعديلات')
    // The translator wraps each interpolated value in bidi isolates; read the sentence without them.
    expect(stripIsolates(html)).toContain('الإصدار 1 إلى 2')
  })
})
