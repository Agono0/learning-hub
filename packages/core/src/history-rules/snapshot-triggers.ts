/**
 * Learning HUB: when a page version snapshot is taken, and who it is
 * attributed to (HIS-020, HIS-023). Pure decisions; the snapshot codec lives
 * in the history module.
 */

export const CONTINUOUS_EDIT_MS = 10 * 60 * 1000
export const BURST_COLLAPSE_MS = 60 * 1000

export type SnapshotEvent =
  'continuous-edit' | 'page-close' | 'before-bulk-operation' | 'before-import' | 'before-restore'

export interface PageState {
  /** The page changed since the last snapshot. */
  dirty: boolean
  editingSinceMs: number | null
}

/** A page with no edits since the last snapshot produces no snapshot. */
export function shouldSnapshot(event: SnapshotEvent, page: PageState, nowMs: number): boolean {
  if (!page.dirty && event !== 'before-restore') return false
  if (event === 'continuous-edit')
    return page.editingSinceMs !== null && nowMs - page.editingSinceMs >= CONTINUOUS_EDIT_MS
  return true
}

/** Two snapshots within 60 seconds collapse into the later one. */
export function collapseWith(previousAt: number | null, nowMs: number): 'collapse' | 'new' {
  return previousAt !== null && nowMs - previousAt < BURST_COLLAPSE_MS ? 'collapse' : 'new'
}

export type Scope =
  'body' | 'properties' | 'comments' | 'drafts' | 'pending-suggestions' | 'presence'

export const SNAPSHOT_SCOPE: readonly Scope[] = ['body', 'properties']

export function inSnapshotScope(s: Scope): boolean {
  return SNAPSHOT_SCOPE.includes(s)
}

/** The UI says what is excluded, so it is part of the rule. */
export function excludedFromSnapshot(): Scope[] {
  return ['comments', 'drafts', 'pending-suggestions', 'presence']
}

export type AttributionSource = 'edit' | 'assistant' | 'import' | 'offline' | 'legacy'

export interface Attribution {
  actors: string[]
  source: AttributionSource
  acceptedBy?: string
  /** A device-local snapshot stays marked until the device syncs. */
  madeOffline: boolean
}

/** The label for a snapshot. Unknown actors are never guessed from the device name. */
export function attributionLabel(a: Attribution): {
  key: string
  params: Record<string, string | number>
} {
  if (a.source === 'legacy' || a.actors.length === 0)
    return { key: 'history.author.unknown', params: {} }
  if (a.source === 'assistant')
    return { key: 'history.author.assistant', params: { acceptedBy: a.acceptedBy ?? '' } }
  if (a.source === 'import')
    return { key: 'history.author.import', params: { actor: a.actors[0]! } }
  if (a.actors.length === 1) return { key: 'history.author.one', params: { actor: a.actors[0]! } }
  return {
    key: 'history.author.many',
    params: { first: a.actors[0]!, others: a.actors.length - 1 },
  }
}

export function markedOffline(a: Attribution, syncedSince: boolean): boolean {
  return a.madeOffline && !syncedSince
}
