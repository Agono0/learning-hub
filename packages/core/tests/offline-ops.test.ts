/** Offline update queue, integrity, error states and cache controls (MKT-903..906). */
import { describe, expect, it } from 'vitest'
import {
  CACHE_CATEGORIES,
  EDITED_THEME_CHOICES,
  MAX_APPLIES_PER_OPEN,
  MAX_QUEUED_UPDATES,
  appStartThemes,
  afterClear,
  cacheBreakdown,
  clearAction,
  createVerifier,
  dropRemovedTargets,
  editedUpdateView,
  enqueueUpdate,
  isMajorUpdate,
  offlineCopyIsSafe,
  offlineState,
  queueReinstall,
  queuedUpdate,
  rollbackClearsUpdate,
  storagePressureNotice,
  themeRenderState,
  updateApplyPlan,
  updatesOverEdits,
  verifyIntegrity,
  type QueuedUpdate,
} from '../src/marketplace/offline-ops'
import type { QueuedInstall } from '../src/marketplace/offline'

const update = (over: Partial<QueuedUpdate> = {}): QueuedUpdate => ({
  themeId: 't1',
  fromVersion: '1.0.0',
  toVersion: '1.1.0',
  major: false,
  queuedAt: '2026-12-01T10:00:00Z',
  ...over,
})

describe('offline update queue', () => {
  it('applies at most three updates per open, in queue order', () => {
    const queue = Array.from({ length: 6 }, (_, i) =>
      update({ themeId: `t${i}`, queuedAt: `2026-12-01T10:0${i}:00Z` }),
    )
    const plan = updateApplyPlan(queue, { online: true })
    expect(plan.apply).toHaveLength(MAX_APPLIES_PER_OPEN)
    expect(plan.apply.map((u) => u.themeId)).toEqual(['t0', 't1', 't2'])
    expect(plan.deferred.map((u) => u.themeId)).toEqual(['t3', 't4', 't5'])
  })

  it('never auto applies a major update', () => {
    const plan = updateApplyPlan([update({ major: true }), update({ themeId: 't2' })], {
      online: true,
    })
    expect(plan.waitingForUser.map((u) => u.themeId)).toEqual(['t1'])
    expect(plan.apply.map((u) => u.themeId)).toEqual(['t2'])
  })

  it('applies nothing offline, because the package is not fetched yet', () => {
    const plan = updateApplyPlan([update()], { online: false })
    expect(plan.apply).toEqual([])
    expect(plan.needsConnection).toBe(true)
  })

  it('caps the queue at 20 and drops the oldest non-major first', () => {
    const full = Array.from({ length: MAX_QUEUED_UPDATES }, (_, i) =>
      update({ themeId: `t${i}`, queuedAt: `2026-12-01T09:${String(i).padStart(2, '0')}:00Z` }),
    )
    const withMajorOldest = [{ ...full[0], major: true }, ...full.slice(1)]
    const result = enqueueUpdate(
      withMajorOldest,
      update({ themeId: 'new', queuedAt: '2026-12-01T11:00:00Z' }),
    )
    expect(result.queue).toHaveLength(MAX_QUEUED_UPDATES)
    expect(result.dropped.map((u) => u.themeId)).toEqual(['t1'])
    expect(result.queue.some((u) => u.themeId === 't0' && u.major)).toBe(true)
  })

  it('drops an update whose target version was removed, with a notice', () => {
    const result = dropRemovedTargets(
      [update(), update({ themeId: 't2' })],
      [{ themeId: 't1', version: '1.1.0' }],
    )
    expect(result.queue.map((u) => u.themeId)).toEqual(['t2'])
    expect(result.notices[0]).toContain('no longer available')
  })

  it('clears a queued update when the theme is rolled back', () => {
    expect(
      rollbackClearsUpdate([update(), update({ themeId: 't2' })], 't1').map((u) => u.themeId),
    ).toEqual(['t2'])
  })
})

describe('offline integrity checks', () => {
  const record = [
    { path: 'theme.json', hash: 'aaa' },
    { path: 'tokens.css', hash: 'bbb' },
  ]

  it('verifies against the install record with no network', () => {
    expect(verifyIntegrity(record, record)).toEqual({ ok: true })
  })

  it('names the failing file and keeps the expected and actual hashes', () => {
    const result = verifyIntegrity(
      [
        { path: 'theme.json', hash: 'aaa' },
        { path: 'tokens.css', hash: 'zzz' },
      ],
      record,
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.failedFile).toBe('tokens.css')
      expect(result.expected).toBe('bbb')
      expect(result.actual).toBe('zzz')
    }
  })

  it('reports a missing file rather than passing it', () => {
    const result = verifyIntegrity([{ path: 'theme.json', hash: 'aaa' }], record)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.actual).toBe('missing')
  })

  it('hashes each theme once per session', () => {
    const verifier = createVerifier()
    const first = verifier.verify('t1', record, record)
    const second = verifier.verify('t1', [{ path: 'theme.json', hash: 'broken' }], record)
    expect(first).toEqual({ ok: true })
    expect(second).toEqual({ ok: true })
    expect(verifier.verifiedThisSession('t1')).toBe(true)
    expect(verifier.verifiedThisSession('t2')).toBe(false)
  })

  it('disables rendering but keeps the record and marks needs reinstall', () => {
    const state = themeRenderState('t1', {
      ok: false,
      failedFile: 'tokens.css',
      expected: 'b',
      actual: 'z',
    })
    expect(state.renderDisabled).toBe(true)
    expect(state.recordKept).toBe(true)
    expect(state.status).toBe('needs-reinstall')
    expect(state.failedFile).toBe('tokens.css')
  })

  it('never blocks app start: the default theme renders instead', () => {
    const failing = themeRenderState('t1', {
      ok: false,
      failedFile: 'x',
      expected: 'a',
      actual: 'b',
    })
    expect(
      appStartThemes({ activeThemeId: 't1', activeState: failing, defaultThemeId: 'default' }),
    ).toEqual({
      renderThemeId: 'default',
      fellBack: true,
    })
  })

  it('queues a reinstall like an install', () => {
    const result = queueReinstall([] as QueuedInstall[], {
      themeId: 't1',
      version: '1.0.0',
      queuedAt: '2026-12-01T10:00:00Z',
    })
    expect(result.ok).toBe(true)
  })
})

describe('offline error states', () => {
  it('gives every surface its own state', () => {
    const kinds = new Set([
      offlineState({
        surface: 'browse',
        online: false,
        hasCache: true,
        cacheAgeLabel: '2 hours ago',
      }).kind,
      offlineState({ surface: 'browse', online: false, hasCache: false }).kind,
      offlineState({ surface: 'detail', online: false, hasCache: true }).kind,
      offlineState({ surface: 'detail', online: false, hasCache: false, themeName: 'Calm' }).kind,
      offlineState({ surface: 'install', online: false, hasCache: false, installPending: true })
        .kind,
      offlineState({ surface: 'search', online: false, hasCache: true }).kind,
    ])
    expect(kinds.size).toBe(6)
  })

  it('queues an install instead of erroring', () => {
    const state = offlineState({ surface: 'install', online: false, hasCache: false })
    expect(state.kind).toBe('install-queued')
    expect(state.action).toBe('queue')
    expect(state.actionEnabled).toBe(true)
  })

  it('says search is showing saved results', () => {
    expect(offlineState({ surface: 'search', online: false, hasCache: true }).headline).toContain(
      'saved search results',
    )
  })

  it('never says not found anywhere offline', () => {
    const copies = [
      offlineState({ surface: 'browse', online: false, hasCache: false }).headline,
      offlineState({ surface: 'detail', online: false, hasCache: false, themeName: 'Calm' })
        .headline,
      offlineState({ surface: 'detail', online: false, hasCache: true }).headline,
      offlineState({ surface: 'search', online: false, hasCache: true }).headline,
    ]
    for (const copy of copies) expect(offlineCopyIsSafe(copy)).toBe(true)
    expect(offlineCopyIsSafe('Theme not found')).toBe(false)
  })

  it('enables retry only when the connection is back', () => {
    const offline = offlineState({ surface: 'browse', online: false, hasCache: false })
    expect(offline.actionEnabled).toBe(false)
    const online = offlineState({ surface: 'browse', online: true, hasCache: true })
    expect(online.action).toBe('none')
  })
})

describe('cache size controls', () => {
  const bytes = {
    listings: 1.4 * 1024 * 1024,
    thumbnails: 3.6 * 1024 * 1024,
    packages: 24 * 1024 * 1024,
    'queued-installs': 0,
  }

  it('breaks the cache down per category in whole MB', () => {
    const rows = cacheBreakdown(bytes)
    expect(rows.map((r) => r.category)).toEqual([...CACHE_CATEGORIES])
    expect(rows.map((r) => r.label)).toEqual(['1 MB', '4 MB', '24 MB', '0 MB'])
  })

  it('never uninstalls a theme when packages are cleared, and says so', () => {
    const action = clearAction('packages', { queuedInstalls: 0 })
    expect(action.uninstallsThemes).toBe(false)
    expect(action.explanation).toContain('stay installed')
  })

  it('confirms the queued install count before cancelling', () => {
    const action = clearAction('queued-installs', { queuedInstalls: 3 })
    expect(action.requiresCountConfirmation).toBe(true)
    expect(action.explanation).toContain('3 queued installs')
  })

  it('never counts user documents or pages', () => {
    expect(CACHE_CATEGORIES).not.toContain('documents' as never)
    expect(CACHE_CATEGORIES).toHaveLength(4)
  })

  it('updates the numbers immediately after a clear', () => {
    expect(afterClear(bytes, 'packages')).toEqual({
      listings: bytes.listings,
      thumbnails: bytes.thumbnails,
      'queued-installs': 0,
    })
    expect(afterClear(bytes, 'all')).toEqual({})
  })

  it('offers a one click clear of the largest category under storage pressure', () => {
    const notice = storagePressureNotice(cacheBreakdown(bytes), { underPressure: true })
    expect(notice?.largest).toBe('packages')
    expect(notice?.notice).toContain('24 MB')
    expect(storagePressureNotice(cacheBreakdown(bytes), { underPressure: false })).toBeNull()
  })
})

describe("MKT-903 rule 8: an update over the person's own edits", () => {
  it('keeps an edited theme out of the apply plan, however old its queue entry is', () => {
    const edited = update({ themeId: 'edited', queuedAt: '2026-01-01T00:00:00Z' })
    const clean = update({ themeId: 'clean', queuedAt: '2026-12-01T10:00:00Z' })
    const plan = updateApplyPlan([edited, clean], { online: true, editedThemeIds: ['edited'] })
    expect(plan.apply.map((u) => u.themeId)).toEqual(['clean'])
    expect(plan.waitingForEdits.map((u) => u.themeId)).toEqual(['edited'])
    expect(plan.deferred).toEqual([])
  })

  it('never pushes an edited theme into the deferred list, where a later open would apply it', () => {
    const queue = Array.from({ length: 6 }, (_, i) =>
      update({ themeId: `t${i}`, queuedAt: `2026-12-01T10:0${i}:00Z` }),
    )
    const plan = updateApplyPlan(queue, {
      online: true,
      editedThemeIds: ['t0', 't1', 't2', 't3'],
    })
    expect(plan.waitingForEdits.map((u) => u.themeId)).toEqual(['t0', 't1', 't2', 't3'])
    expect(plan.apply.map((u) => u.themeId)).toEqual(['t4', 't5'])
    expect(plan.deferred).toEqual([])
  })

  it('holds an edited theme offline too, so connectivity alone never applies it', () => {
    const plan = updateApplyPlan([update({ themeId: 'edited' })], {
      online: false,
      editedThemeIds: ['edited'],
    })
    expect(plan.apply).toEqual([])
    expect(plan.waitingForEdits.map((u) => u.themeId)).toEqual(['edited'])
    expect(plan.needsConnection).toBe(true)
  })

  it('shows the person their version, the incoming one, and keep both as a choice', () => {
    const view = editedUpdateView(update({ toVersion: '2.0.0' }), '1.0.0-mine')
    expect(view.localVersion).toBe('1.0.0-mine')
    expect(view.update.toVersion).toBe('2.0.0')
    expect(view.choices).toEqual(['keep-mine', 'take-update', 'keep-both'])
    expect(EDITED_THEME_CHOICES).toHaveLength(3)
  })

  it('leaves the update in the queue after planning, so doing nothing is not an overwrite', () => {
    const queue = [update({ themeId: 'edited' })]
    const plan = updateApplyPlan(queue, { online: true, editedThemeIds: ['edited'] })
    expect(plan.apply).toEqual([])
    expect(queue).toHaveLength(1)
    expect(queue[0]!.toVersion).toBe('1.1.0')
  })

  it('derives the major flag from the two majors, never from the version counter', () => {
    expect(isMajorUpdate(1, 1)).toBe(false)
    expect(isMajorUpdate(1, 2)).toBe(true)
    const ordinary = queuedUpdate({
      themeId: 'dusk',
      fromVersion: '9',
      toVersion: '10',
      installedMajor: 2,
      targetMajor: 2,
      queuedAt: '2026-12-01T10:00:00Z',
    })
    expect(ordinary.major).toBe(false)
    const major = queuedUpdate({
      themeId: 'dawn',
      fromVersion: '3',
      toVersion: '4',
      installedMajor: 1,
      targetMajor: 2,
      queuedAt: '2026-12-01T10:00:00Z',
    })
    expect(major.major).toBe(true)
  })

  it('fails if a major update is ever applied on its own', () => {
    const major = queuedUpdate({
      themeId: 'dawn',
      fromVersion: '3',
      toVersion: '4',
      installedMajor: 1,
      targetMajor: 2,
      queuedAt: '2026-12-01T10:00:00Z',
    })
    const plan = updateApplyPlan([major], { online: true })
    expect(plan.apply).toEqual([])
    expect(plan.deferred).toEqual([])
    expect(plan.waitingForUser.map((u) => u.themeId)).toEqual(['dawn'])
  })

  it('splits the queue by which themes carry edits, and nothing else', () => {
    const queue = [update({ themeId: 'edited' }), update({ themeId: 'clean' })]
    const split = updatesOverEdits(queue, ['edited'])
    expect(split.waitingForPerson.map((u) => u.themeId)).toEqual(['edited'])
    expect(split.automatic.map((u) => u.themeId)).toEqual(['clean'])
  })
})
