import { describe, expect, it } from 'vitest'
import {
  applyHomeLayout,
  buildPinnedCards,
  cardLine,
  defaultHomeLayout,
  moveHomeSection,
  noteVisible,
  normalizeHomeLayout,
  planGuestHome,
  pruneHomeCache,
  reorderCards,
  resolveLanding,
  sectionViews,
  setHomeSectionVisible,
  showGuideCard,
  validateNote,
  type CardSource,
} from '../src/pages/home-layout'

const DAY = 86_400_000

describe('home layout (PGS-550)', () => {
  it('repairs stored layouts and caps at 7', () => {
    const l = normalizeHomeLayout([
      { kind: 'recent' },
      { kind: 'recent' },
      { kind: 'nope' },
      { kind: 'today', visible: false },
    ])
    expect(l.map((e) => e.kind).slice(0, 2)).toEqual(['recent', 'today'])
    expect(l).toHaveLength(7)
    expect(l[1]?.visible).toBe(false)
  })
  it('reorders, hides and applies', () => {
    let l = moveHomeSection(defaultHomeLayout(), 'reminders', 0)
    l = setHomeSectionVisible(l, 'today', false)
    const out = applyHomeLayout(
      [{ kind: 'today' as const }, { kind: 'continue' as const }, { kind: 'reminders' as const }],
      l,
    )
    expect(out.map((s) => s.kind)).toEqual(['reminders', 'continue'])
  })
})

describe('landing (PGS-551)', () => {
  const base = { pageExists: (id: string) => id !== 'gone' }
  it('defaults to home and lets a deep link win', () => {
    expect(resolveLanding(base).target).toEqual({ type: 'home' })
    expect(
      resolveLanding({ ...base, deepLink: '/p?pageId=x', choice: { kind: 'last' } }).target,
    ).toEqual({ type: 'url', url: '/p?pageId=x' })
  })
  it('falls back once when the chosen page is gone', () => {
    expect(resolveLanding({ ...base, choice: { kind: 'page', pageId: 'gone' } })).toEqual({
      target: { type: 'home' },
      fellBack: true,
    })
    expect(resolveLanding({ ...base, choice: { kind: 'page', pageId: 'ok' } }).target).toEqual({
      type: 'page',
      pageId: 'ok',
    })
  })
  it('lets a space choice differ and handles last/daily', () => {
    expect(
      resolveLanding({
        ...base,
        choice: { kind: 'home' },
        spaceChoice: { kind: 'daily' },
        dailyPageId: 'd1',
      }).target,
    ).toEqual({ type: 'page', pageId: 'd1' })
    expect(resolveLanding({ ...base, choice: { kind: 'last' }, lastPageId: null }).target).toEqual({
      type: 'home',
    })
  })
})

describe('pinned cards (PGS-552)', () => {
  const src = (i: number, readable = true): CardSource => ({
    id: `p${i}`,
    title: `T${i}`,
    readable,
    firstLine: '**Hi** [link](http://x) there',
  })
  it('caps at 12 and counts unreadable removals', () => {
    const r = buildPinnedCards([...Array.from({ length: 14 }, (_, i) => src(i)), src(99, false)])
    expect(r.cards).toHaveLength(12)
    expect(r.removed).toBe(1)
    expect(r.overLimit).toBe(2)
  })
  it('makes a plain one-line text of at most 100 characters', () => {
    expect(cardLine('**Hi** [link](http://x)\n\nthere')).toBe('Hi link there')
    expect(Array.from(cardLine('م'.repeat(300))).length).toBe(100)
  })
  it('reorders by drag', () => {
    expect(reorderCards([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 'a', 2).map((c) => c.id)).toEqual([
      'b',
      'c',
      'a',
    ])
  })
})

describe('workspace note (PGS-553)', () => {
  const note = { id: 'n1', text: 'hi', authorId: 'u', createdAt: 0, expiresAt: 100 }
  it('is admin only, 300 characters, http links', () => {
    expect(validateNote({ text: 'x' }, false)).toEqual({ ok: false, reason: 'admin-only' })
    expect(validateNote({ text: 'x'.repeat(301) }, true)).toEqual({ ok: false, reason: 'too-long' })
    expect(validateNote({ text: 'x', link: 'javascript:alert(1)' }, true)).toEqual({
      ok: false,
      reason: 'bad-link',
    })
    expect(validateNote({ text: 'x', link: 'https://a.b' }, true).ok).toBe(true)
  })
  it('hides when expired, dismissed or for guests; a new id shows again', () => {
    const o = { now: 50, dismissedIds: [] as string[], isGuest: false }
    expect(noteVisible(note, o)).toBe(true)
    expect(noteVisible(note, { ...o, now: 100 })).toBe(false)
    expect(noteVisible(note, { ...o, dismissedIds: ['n1'] })).toBe(false)
    expect(noteVisible({ ...note, id: 'n2' }, { ...o, dismissedIds: ['n1'] })).toBe(true)
    expect(noteVisible(note, { ...o, isGuest: true })).toBe(false)
    expect(noteVisible({ ...note, showToGuests: true }, { ...o, isGuest: true })).toBe(true)
  })
})

describe('home cache (PGS-554)', () => {
  it('keeps 30 days', () => {
    expect(pruneHomeCache([{ fetchedAt: 0 }, { fetchedAt: 31 * DAY }], 31 * DAY + 1)).toEqual([
      { fetchedAt: 31 * DAY },
    ])
  })
  it('labels stale sections and hides network-only ones offline', () => {
    const cached = [
      { kind: 'recent' as const, fetchedAt: 0 },
      { kind: 'reminders' as const, fetchedAt: 0, needsNetwork: true },
    ]
    const off = sectionViews(cached, { online: false, loadingSinceMs: {}, failed: new Set() })
    expect(off.views.map((v) => v.state)).toEqual(['stale', 'hidden'])
    expect(off.offlineLine).toBe(true)
    const on = sectionViews(cached, {
      online: true,
      loadingSinceMs: { recent: 6000 },
      failed: new Set(['reminders']),
    })
    expect(on.views.map((v) => v.state)).toEqual(['stale', 'stale'])
    expect(
      sectionViews(cached, { online: true, loadingSinceMs: {}, failed: new Set() }).views[0]?.state,
    ).toBe('fresh')
  })
})

describe('guests and new members (PGS-555)', () => {
  it('shows the guide for 7 days unless dismissed', () => {
    expect(showGuideCard({ joinedAt: 0, now: 6 * DAY, dismissed: false })).toBe(true)
    expect(showGuideCard({ joinedAt: 0, now: 7 * DAY, dismissed: false })).toBe(false)
    expect(showGuideCard({ joinedAt: 0, now: 1, dismissed: true })).toBe(false)
  })
  it('gives guests only shared pages and no note or counts', () => {
    const p = planGuestHome({
      isGuest: true,
      sharedPageIds: ['a'],
      spacePinnedIds: ['z'],
      recentCount: 0,
    })
    expect(p).toEqual({
      sections: ['shared'],
      shared: ['a'],
      suggested: [],
      showNote: false,
      showMemberCount: false,
    })
  })
  it('suggests space pins to members with no recent pages', () => {
    expect(
      planGuestHome({ isGuest: false, sharedPageIds: [], spacePinnedIds: ['z'], recentCount: 0 })
        .suggested,
    ).toEqual(['z'])
    expect(
      planGuestHome({ isGuest: false, sharedPageIds: [], spacePinnedIds: ['z'], recentCount: 2 })
        .suggested,
    ).toEqual([])
  })
})
