/**
 * PWS-003: the whole decision, as a table.
 *
 * `decideUpdate` and `canReloadNow` take two small pieces of state, so the
 * honest test is every combination of them, not the three cases someone thought
 * of. Eight rows: a waiting worker or not, and what is in flight (nothing, a
 * dirty draft, an open reading session, both). The table is the spec — a row
 * that changes has to be argued for here.
 */
import { describe, expect, it } from 'vitest'
import { canReloadNow, decideUpdate, updateAnnouncement } from '../src/platform/sw-update'

interface Row {
  waiting: boolean
  dirtyDraft: boolean
  readingSessionOpen: boolean
  banner: boolean
  reloadDeferred: boolean
  reloadNow: boolean
}

const TABLE: Row[] = [
  // A waiting worker is always announced. Nothing in flight: the reader may reload at once.
  {
    waiting: true,
    dirtyDraft: false,
    readingSessionOpen: false,
    banner: true,
    reloadDeferred: false,
    reloadNow: true,
  },
  // Something in flight defers the reload, and never suppresses the notice.
  {
    waiting: true,
    dirtyDraft: true,
    readingSessionOpen: false,
    banner: true,
    reloadDeferred: true,
    reloadNow: false,
  },
  {
    waiting: true,
    dirtyDraft: false,
    readingSessionOpen: true,
    banner: true,
    reloadDeferred: true,
    reloadNow: false,
  },
  {
    waiting: true,
    dirtyDraft: true,
    readingSessionOpen: true,
    banner: true,
    reloadDeferred: true,
    reloadNow: false,
  },
  // Nothing waiting: no banner, no deferred reload, whatever is in flight.
  {
    waiting: false,
    dirtyDraft: false,
    readingSessionOpen: false,
    banner: false,
    reloadDeferred: false,
    reloadNow: true,
  },
  {
    waiting: false,
    dirtyDraft: true,
    readingSessionOpen: false,
    banner: false,
    reloadDeferred: false,
    reloadNow: false,
  },
  {
    waiting: false,
    dirtyDraft: false,
    readingSessionOpen: true,
    banner: false,
    reloadDeferred: false,
    reloadNow: false,
  },
  {
    waiting: false,
    dirtyDraft: true,
    readingSessionOpen: true,
    banner: false,
    reloadDeferred: false,
    reloadNow: false,
  },
]

describe('service worker update decision table (PWS-003)', () => {
  it.each(TABLE)(
    'waiting=$waiting draft=$dirtyDraft session=$readingSessionOpen',
    ({ waiting, dirtyDraft, readingSessionOpen, banner, reloadDeferred, reloadNow }) => {
      const session = { dirtyDraft, readingSessionOpen }
      expect(decideUpdate({ waiting }, session)).toEqual({
        banner,
        bannerKey: 'pws.update.ready',
        // Never true: only the reader reloads.
        autoReload: false,
        reloadDeferred,
      })
      expect(canReloadNow(session)).toBe(reloadNow)
      expect(updateAnnouncement({ waiting })).toBe(waiting ? 'pws.update.announced' : undefined)
    },
  )

  it('covers every combination of the two pieces of state', () => {
    const keys = new Set(TABLE.map((r) => `${r.waiting}/${r.dirtyDraft}/${r.readingSessionOpen}`))
    expect(keys.size).toBe(8)
  })
})
