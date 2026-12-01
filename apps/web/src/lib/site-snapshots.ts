/**
 * Save for later on a published page (spec 14.4 SIT-009 rules 4 to 7).
 *
 * A saved copy lives in the browser's own storage, keyed by the site's public id and the page slug,
 * and holds the rendered page HTML with the date it was taken. There is no server account and no
 * server table: the copy keeps opening after the site is unpublished, and it never gains data the
 * reader could not see at save time because it only ever holds the page as it was rendered for them.
 */
export type SiteSnapshot = {
  publicId: string
  slug: string | null
  siteTitle: string
  pageTitle: string
  html: string
  savedAt: string
  language: 'en' | 'ar'
}

/** The minimum of the Storage interface this module needs, so a test can pass a plain fake. */
export type SnapshotStore = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const SNAPSHOTS_KEY = 'lh.site.snapshots.v1'

/** One key per page: the root page and each slug of the same site are separate copies. */
export function snapshotKey(publicId: string, slug: string | null): string {
  return slug ? `${publicId}/${slug}` : publicId
}

function resolveStore(store?: SnapshotStore): SnapshotStore | null {
  if (store) return store
  try {
    return typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage
  } catch {
    // A browser with storage blocked (private mode, a hardened setting) still reads the site.
    return null
  }
}

/** Every saved copy, newest first. A corrupt entry is skipped rather than breaking the list. */
export function listSnapshots(store?: SnapshotStore): SiteSnapshot[] {
  const s = resolveStore(store)
  if (!s) return []
  const raw = s.getItem(SNAPSHOTS_KEY)
  if (!raw) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (!parsed || typeof parsed !== 'object') return []
  const items = Object.values(parsed as Record<string, unknown>)
  return items
    .filter((item): item is SiteSnapshot => {
      if (!item || typeof item !== 'object') return false
      const c = item as Partial<SiteSnapshot>
      return (
        typeof c.publicId === 'string' &&
        typeof c.html === 'string' &&
        typeof c.savedAt === 'string'
      )
    })
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}

export function readSnapshot(
  publicId: string,
  slug: string | null,
  store?: SnapshotStore,
): SiteSnapshot | null {
  const s = resolveStore(store)
  if (!s) return null
  const raw = s.getItem(SNAPSHOTS_KEY)
  if (!raw) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object') return null
  const item = (parsed as Record<string, unknown>)[snapshotKey(publicId, slug)]
  if (!item || typeof item !== 'object') return null
  const c = item as Partial<SiteSnapshot>
  if (typeof c.html !== 'string' || typeof c.savedAt !== 'string') return null
  return c as SiteSnapshot
}

/** Save (or replace) the copy of one page. Returns the stored snapshot, or null when storage is off. */
export function saveSnapshot(snapshot: SiteSnapshot, store?: SnapshotStore): SiteSnapshot | null {
  const s = resolveStore(store)
  if (!s) return null
  const raw = s.getItem(SNAPSHOTS_KEY)
  let all: Record<string, unknown> = {}
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') all = parsed as Record<string, unknown>
    } catch {
      all = {}
    }
  }
  all[snapshotKey(snapshot.publicId, snapshot.slug)] = snapshot
  s.setItem(SNAPSHOTS_KEY, JSON.stringify(all))
  return snapshot
}

export function removeSnapshot(publicId: string, slug: string | null, store?: SnapshotStore): void {
  const s = resolveStore(store)
  if (!s) return
  const raw = s.getItem(SNAPSHOTS_KEY)
  if (!raw) return
  let all: Record<string, unknown>
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return
    all = parsed as Record<string, unknown>
  } catch {
    return
  }
  delete all[snapshotKey(publicId, slug)]
  if (Object.keys(all).length === 0) s.removeItem(SNAPSHOTS_KEY)
  else s.setItem(SNAPSHOTS_KEY, JSON.stringify(all))
}

/** A saved copy says so on its face: the live page can have changed since it was taken. */
export function snapshotNotice(snapshot: SiteSnapshot): string {
  return `snapshot:${snapshot.savedAt}`
}
