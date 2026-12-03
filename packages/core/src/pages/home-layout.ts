/**
 * Spec 04.44 PGS-550 to PGS-555: the pure rules around the home page that `home.ts` does not
 * cover: per-person layout, landing choice, pinned cards, the workspace note, the cache and
 * the guest home. No storage, no clock reads.
 */
import { HOME_SECTION_ORDER, MAX_HOME_SECTIONS, type HomeSectionKind } from './home'

/* PGS-550: per person, per workspace order and visibility. */
export interface HomeLayoutEntry {
  kind: HomeSectionKind
  visible: boolean
}

export function defaultHomeLayout(): HomeLayoutEntry[] {
  return HOME_SECTION_ORDER.map((kind) => ({ kind, visible: true }))
}

/** Repair a stored layout: drop unknown or duplicate kinds, append missing ones, cap at 7. */
export function normalizeHomeLayout(
  stored: readonly { kind: string; visible?: boolean }[] | null | undefined,
): HomeLayoutEntry[] {
  const known = new Set<string>(HOME_SECTION_ORDER)
  const seen = new Set<string>()
  const out: HomeLayoutEntry[] = []
  for (const e of stored ?? []) {
    if (!known.has(e.kind) || seen.has(e.kind)) continue
    seen.add(e.kind)
    out.push({ kind: e.kind as HomeSectionKind, visible: e.visible !== false })
  }
  for (const kind of HOME_SECTION_ORDER) if (!seen.has(kind)) out.push({ kind, visible: true })
  return out.slice(0, MAX_HOME_SECTIONS)
}

export function moveHomeSection(
  layout: readonly HomeLayoutEntry[],
  kind: HomeSectionKind,
  to: number,
): HomeLayoutEntry[] {
  const from = layout.findIndex((e) => e.kind === kind)
  if (from < 0) return [...layout]
  const next = [...layout]
  const [item] = next.splice(from, 1)
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item as HomeLayoutEntry)
  return next
}

export function setHomeSectionVisible(
  layout: readonly HomeLayoutEntry[],
  kind: HomeSectionKind,
  visible: boolean,
): HomeLayoutEntry[] {
  return layout.map((e) => (e.kind === kind ? { ...e, visible } : e))
}

/** Order and filter built sections by the layout. Unknown sections keep their relative order at the end. */
export function applyHomeLayout<T extends { kind: HomeSectionKind }>(
  sections: readonly T[],
  layout: readonly HomeLayoutEntry[],
): T[] {
  const hidden = new Set(layout.filter((e) => !e.visible).map((e) => e.kind))
  const rank = new Map(layout.map((e, i) => [e.kind, i]))
  return sections
    .filter((s) => !hidden.has(s.kind))
    .map((s, i) => ({ s, i }))
    .sort((a, b) => (rank.get(a.s.kind) ?? 99) - (rank.get(b.s.kind) ?? 99) || a.i - b.i)
    .map((x) => x.s)
}

/* PGS-551: landing choice. */
export type LandingChoice =
  { kind: 'home' } | { kind: 'last' } | { kind: 'daily' } | { kind: 'page'; pageId: string }

export interface LandingInput {
  /** A deep link or a notification target; always wins (rules 3 and 6). */
  deepLink?: string | null
  choice?: LandingChoice | null
  /** A space landing page, when the person is inside a space (rule 8). */
  spaceChoice?: LandingChoice | null
  lastPageId?: string | null
  dailyPageId?: string | null
  pageExists: (id: string) => boolean
}

export interface LandingResult {
  target: { type: 'home' } | { type: 'page'; pageId: string } | { type: 'url'; url: string }
  /** True when a chosen page is gone and the person falls back to Home (shown once). */
  fellBack: boolean
}

export function resolveLanding(i: LandingInput): LandingResult {
  if (i.deepLink) return { target: { type: 'url', url: i.deepLink }, fellBack: false }
  const c = i.spaceChoice ?? i.choice ?? { kind: 'home' }
  const home: LandingResult = { target: { type: 'home' }, fellBack: false }
  switch (c.kind) {
    case 'home':
      return home
    case 'last':
      return i.lastPageId && i.pageExists(i.lastPageId)
        ? { target: { type: 'page', pageId: i.lastPageId }, fellBack: false }
        : home
    case 'daily':
      return i.dailyPageId && i.pageExists(i.dailyPageId)
        ? { target: { type: 'page', pageId: i.dailyPageId }, fellBack: false }
        : home
    case 'page':
      return i.pageExists(c.pageId)
        ? { target: { type: 'page', pageId: c.pageId }, fellBack: false }
        : { target: { type: 'home' }, fellBack: true }
  }
}

/* PGS-552: pinned cards. */
export const PINNED_CARD_LIMIT = 12
export const CARD_LINE_MAX = 100

export interface CardSource {
  id: string
  title: string
  icon?: string | null
  cover?: string | null
  readable: boolean
  /** First line of public text. Private blocks must already be excluded by the caller. */
  firstLine?: string | null
}

export interface PinnedCard {
  id: string
  title: string
  icon: string | null
  cover: string | null
  line: string
}

/** Plain text, one line, at most 100 code points. */
export function cardLine(text: string | null | undefined): string {
  const plain = (text ?? '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~>#]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const chars = Array.from(plain)
  return chars.length <= CARD_LINE_MAX ? plain : `${chars.slice(0, CARD_LINE_MAX - 1).join('')}…`
}

/** Up to 12 cards; unreadable pages are dropped and counted for a one-time notice. */
export function buildPinnedCards(pins: readonly CardSource[]): {
  cards: PinnedCard[]
  removed: number
  overLimit: number
} {
  const readable = pins.filter((p) => p.readable)
  const cards = readable.slice(0, PINNED_CARD_LIMIT).map((p) => ({
    id: p.id,
    title: p.title,
    icon: p.icon ?? null,
    cover: p.cover ?? null,
    line: cardLine(p.firstLine),
  }))
  return {
    cards,
    removed: pins.length - readable.length,
    overLimit: Math.max(0, readable.length - PINNED_CARD_LIMIT),
  }
}

export function reorderCards<T extends { id: string }>(
  cards: readonly T[],
  id: string,
  to: number,
): T[] {
  const from = cards.findIndex((c) => c.id === id)
  if (from < 0) return [...cards]
  const next = [...cards]
  const [item] = next.splice(from, 1)
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item as T)
  return next
}

/* PGS-553: workspace note. */
export const NOTE_MAX_CHARS = 300

export interface WorkspaceNote {
  id: string
  text: string
  link?: string | null
  authorId: string
  createdAt: number
  expiresAt?: number | null
  showToGuests?: boolean
}

export type NoteCheck =
  { ok: true } | { ok: false; reason: 'admin-only' | 'too-long' | 'empty' | 'bad-link' }

export function validateNote(
  n: { text: string; link?: string | null },
  actorIsAdmin: boolean,
): NoteCheck {
  if (!actorIsAdmin) return { ok: false, reason: 'admin-only' }
  const text = n.text.trim()
  if (text === '') return { ok: false, reason: 'empty' }
  if (Array.from(text).length > NOTE_MAX_CHARS) return { ok: false, reason: 'too-long' }
  if (n.link != null && n.link !== '' && !/^https?:\/\//i.test(n.link))
    return { ok: false, reason: 'bad-link' }
  return { ok: true }
}

/** Dismissal is per person and per note id, so a new note shows again for everyone. */
export function noteVisible(
  note: WorkspaceNote | null,
  o: { now: number; dismissedIds: readonly string[]; isGuest: boolean },
): boolean {
  if (!note) return false
  if (note.expiresAt != null && o.now >= note.expiresAt) return false
  if (o.dismissedIds.includes(note.id)) return false
  if (o.isGuest && !note.showToGuests) return false
  return true
}

/* PGS-554: home cache and offline. */
export const HOME_CACHE_DAYS = 30
export const STALE_AFTER_MS = 5000
const DAY = 86_400_000

export interface CachedSection {
  kind: HomeSectionKind
  fetchedAt: number
  needsNetwork?: boolean
}

export interface SectionView {
  kind: HomeSectionKind
  state: 'fresh' | 'stale' | 'hidden'
}

/** Cache entries older than 30 days are dropped. */
export const pruneHomeCache = <T extends { fetchedAt: number }>(
  entries: readonly T[],
  now: number,
): T[] => entries.filter((e) => now - e.fetchedAt <= HOME_CACHE_DAYS * DAY)

/**
 * Decide what each section shows. Offline hides network-only sections and the caller shows one line.
 * A section whose fresh load has failed or run over 5 seconds shows cached data with a stale label.
 */
export function sectionViews(
  cached: readonly CachedSection[],
  o: {
    online: boolean
    loadingSinceMs: Readonly<Partial<Record<HomeSectionKind, number>>>
    failed: ReadonlySet<HomeSectionKind>
  },
): { views: SectionView[]; offlineLine: boolean } {
  let offlineLine = false
  const views = cached.map<SectionView>((c) => {
    if (!o.online) {
      if (c.needsNetwork) {
        offlineLine = true
        return { kind: c.kind, state: 'hidden' }
      }
      return { kind: c.kind, state: 'stale' }
    }
    const waited = o.loadingSinceMs[c.kind] ?? 0
    return {
      kind: c.kind,
      state: o.failed.has(c.kind) || waited > STALE_AFTER_MS ? 'stale' : 'fresh',
    }
  })
  return { views, offlineLine }
}

/* PGS-555: guests and new members. */
export const GUIDE_DAYS = 7

export const showGuideCard = (o: { joinedAt: number; now: number; dismissed: boolean }): boolean =>
  !o.dismissed && o.now - o.joinedAt < GUIDE_DAYS * DAY

export interface GuestHomeInput {
  isGuest: boolean
  sharedPageIds: readonly string[]
  /** Pages pinned in spaces the person belongs to, for suggestions. */
  spacePinnedIds: readonly string[]
  recentCount: number
}

export interface GuestHomePlan {
  sections: ('shared' | 'suggested')[]
  shared: string[]
  suggested: string[]
  showNote: boolean
  showMemberCount: boolean
}

export function planGuestHome(i: GuestHomeInput): GuestHomePlan {
  if (i.isGuest) {
    return {
      sections: ['shared'],
      shared: [...i.sharedPageIds],
      suggested: [],
      showNote: false,
      showMemberCount: false,
    }
  }
  const suggested = i.recentCount === 0 ? [...i.spacePinnedIds] : []
  return {
    sections: suggested.length ? ['suggested'] : [],
    shared: [],
    suggested,
    showNote: true,
    showMemberCount: true,
  }
}
