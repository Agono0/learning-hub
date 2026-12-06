/**
 * Rules for the two pages a share-link recipient sees (spec 52): the channel detail page and the
 * join page. Pure functions, so the caps, the version diff and the link parsing are tested without
 * a browser and the pages only render what these return.
 */

export interface RecipientItem {
  id: string
  content: Record<string, unknown>
  revision: number
}

export interface RecipientVersion {
  version: number
  items: RecipientItem[]
}

/** Longest item title the detail page shows (SLK-102 rule 1). */
export const DETAIL_TITLE_MAX = 120
/** Longest value shown per field in an item preview. */
export const PREVIEW_VALUE_MAX = 60
/** Fields joined into one preview line. */
export const PREVIEW_FIELD_COUNT = 4
/** Items shown in the current-items panel before the "first N of M" note. */
export const CURRENT_ITEMS_CAP = 100
/** Items shown in one expanded version row before the "and N more" line. */
export const VERSION_ITEMS_CAP = 50

/**
 * The first non-empty string among front, title, name and question, cut to `max`, or null when the
 * item has none. The caller words the "untitled" fallback so it can be translated.
 */
export function recipientItemTitle(
  content: Record<string, unknown>,
  max: number = DETAIL_TITLE_MAX,
): string | null {
  for (const key of ['front', 'title', 'name', 'question']) {
    const v = content[key]
    if (typeof v === 'string' && v.length > 0) return v.slice(0, max)
  }
  return null
}

/** The first four string fields as `key: value`, each value cut at 60 chars. */
export function recipientItemPreview(content: Record<string, unknown>): string {
  return Object.entries(content)
    .filter(([, v]) => typeof v === 'string')
    .slice(0, PREVIEW_FIELD_COUNT)
    .map(([k, v]) => `${k}: ${String(v).slice(0, PREVIEW_VALUE_MAX)}`)
    .join(' · ')
}

/** Cap a list and say how many were left out. */
export function capList<T>(items: readonly T[], cap: number): { shown: T[]; hidden: number } {
  return { shown: items.slice(0, cap), hidden: Math.max(0, items.length - cap) }
}

export interface VersionDiffRow {
  version: number
  isCurrent: boolean
  added: number
  removed: number
  changed: number
  itemCount: number
}

/**
 * Per-version added / removed / changed counts against the version before it in the manifest's
 * array, newest first. Added and removed are id-set differences; changed is a different `content`
 * for an id present in both. The first version reports everything as added and nothing removed.
 */
export function diffRecipientVersions(
  versions: readonly RecipientVersion[],
  currentVersion: number,
): VersionDiffRow[] {
  const rows = versions.map((v, index) => {
    const prev = index > 0 ? versions[index - 1] : undefined
    const prevById = new Map((prev?.items ?? []).map((i) => [i.id, i]))
    const nextIds = new Set(v.items.map((i) => i.id))
    const added = v.items.filter((i) => !prevById.has(i.id)).length
    const removed = prev ? prev.items.filter((i) => !nextIds.has(i.id)).length : 0
    const changed = v.items.filter((i) => {
      const p = prevById.get(i.id)
      return p !== undefined && JSON.stringify(p.content) !== JSON.stringify(i.content)
    }).length
    return {
      version: v.version,
      isCurrent: v.version === currentVersion,
      added,
      removed,
      changed,
      itemCount: v.items.length,
    }
  })
  return rows.reverse()
}

/** True when a followed copy is behind what the manifest now publishes. */
export function isLocalBehind(localVersion: number, currentVersion: number): boolean {
  return localVersion < currentVersion
}

export interface ParsedJoinLink {
  channelId: string
  /** Null when the link carries no host, so the flow falls back to this origin. */
  host: string | null
  /** From the fragment only; a `t` in the query string is ignored. */
  token: string | null
}

/**
 * Read a share link: `?v=2&c=<channel>&h=<host>#t=<token>`. The token is taken from the fragment
 * alone because the fragment never leaves the browser in a request URL.
 */
export function parseJoinLink(search: string, hash: string): ParsedJoinLink {
  const query = new URLSearchParams(search.replace(/^\?/, ''))
  const fragment = new URLSearchParams(hash.replace(/^#/, ''))
  return {
    channelId: (query.get('c') ?? '').trim(),
    host: (query.get('h') ?? '').trim() || null,
    token: (fragment.get('t') ?? '').trim() || null,
  }
}
