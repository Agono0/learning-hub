/**
 * Spec 04.31 PGS-421, PGS-422 and PGS-423: plan a bulk action before any write.
 * Pure: input is the tree facts, output is who is acted on, who is skipped and why.
 */
export const BULK_JOB_THRESHOLD = 200
export const BULK_UNDO_MS = 10 * 60 * 1000
export const BULK_TYPED_CONFIRM_OVER = 100

export interface BulkPage {
  id: string
  parentId: string | null
  position: number
  locked?: boolean
  held?: boolean
  access: 'full' | 'edit' | 'comment' | 'view' | 'none'
}

export type SkipReason =
  'target-in-selection' | 'locked-target' | 'held' | 'comment-only' | 'no-access' | 'missing'
export interface Skipped {
  id: string
  reason: SkipReason
}

export interface MovePlan {
  /** Top level pages to move, in their original relative order. */
  moves: string[]
  skipped: Skipped[]
  /** Pages that move with a selected ancestor, not on their own. */
  carried: string[]
  /** True when the job should run with progress and a cancel button. */
  asJob: boolean
  undoMs: number
}

const byId = (pages: readonly BulkPage[]) => new Map(pages.map((p) => [p.id, p]))

/** Is `id` equal to or below any of `roots`? */
function underAny(map: Map<string, BulkPage>, id: string, roots: ReadonlySet<string>): boolean {
  const seen = new Set<string>()
  let cur: string | null = id
  while (cur && !seen.has(cur)) {
    if (roots.has(cur)) return true
    seen.add(cur)
    cur = map.get(cur)?.parentId ?? null
  }
  return false
}

/** Bulk move: a target inside the selection is refused (returns null). */
export function planBulkMove(
  pages: readonly BulkPage[],
  selected: readonly string[],
  targetId: string | null,
): MovePlan | null {
  const map = byId(pages)
  const sel = new Set(selected)
  if (targetId !== null && underAny(map, targetId, sel)) return null
  const skipped: Skipped[] = []
  const carried: string[] = []
  const tops: BulkPage[] = []
  const target = targetId === null ? null : (map.get(targetId) ?? null)
  for (const id of selected) {
    const p = map.get(id)
    if (!p) {
      skipped.push({ id, reason: 'missing' })
      continue
    }
    const parent = p.parentId
    if (parent && underAny(map, parent, sel)) {
      carried.push(id)
      continue
    }
    if (target?.locked) {
      skipped.push({ id, reason: 'locked-target' })
      continue
    }
    if (p.access !== 'full' && p.access !== 'edit') {
      skipped.push({ id, reason: p.access === 'comment' ? 'comment-only' : 'no-access' })
      continue
    }
    tops.push(p)
  }
  tops.sort((a, b) => (a.parentId ?? '').localeCompare(b.parentId ?? '') || a.position - b.position)
  return {
    moves: tops.map((p) => p.id),
    skipped,
    carried,
    asJob: selected.length > BULK_JOB_THRESHOLD,
    undoMs: BULK_UNDO_MS,
  }
}

export interface StatePlan {
  act: string[]
  skipped: Skipped[]
  /** Pages with incoming links from outside the selection, named in the confirm. */
  externalLinked: number
}

/** Bulk trash or archive: held and comment-only pages are skipped and listed (rules 5, 6). */
export function planBulkState(
  pages: readonly BulkPage[],
  selected: readonly string[],
  incoming: (id: string) => readonly string[],
): StatePlan {
  const map = byId(pages)
  const sel = new Set(selected)
  const act: string[] = []
  const skipped: Skipped[] = []
  for (const id of selected) {
    const p = map.get(id)
    if (!p) skipped.push({ id, reason: 'missing' })
    else if (p.held) skipped.push({ id, reason: 'held' })
    else if (p.access === 'comment') skipped.push({ id, reason: 'comment-only' })
    else if (p.access === 'view' || p.access === 'none') skipped.push({ id, reason: 'no-access' })
    else act.push(id)
  }
  const externalLinked = act.filter((id) => incoming(id).some((from) => !sel.has(from))).length
  return { act, skipped, externalLinked }
}

/** Restore each page to its parent if it exists, else the space root; count the fallbacks. */
export function planBulkRestore(
  items: readonly { id: string; parentId: string | null }[],
  existing: ReadonlySet<string>,
): { id: string; parentId: string | null; fallback: boolean }[] {
  return items.map((i) => {
    const ok = i.parentId === null || existing.has(i.parentId)
    return { id: i.id, parentId: ok ? i.parentId : null, fallback: !ok }
  })
}

export type ShareLevel = 'view' | 'comment' | 'edit' | 'full'
const LEVEL_RANK: Record<ShareLevel, number> = { view: 1, comment: 2, edit: 3, full: 4 }

export interface SharePlan {
  add: string[]
  skippedHigher: string[]
  skippedNoAccess: string[]
  needsTypedConfirm: boolean
}

/**
 * Bulk add one person at one level. Higher levels are never lowered and only pages where the
 * actor has full access change. Link access is never touched (rule 6).
 */
export function planBulkShare(
  pages: readonly { id: string; actorAccess: BulkPage['access']; existing: ShareLevel | null }[],
  level: ShareLevel,
): SharePlan {
  const plan: SharePlan = {
    add: [],
    skippedHigher: [],
    skippedNoAccess: [],
    needsTypedConfirm: false,
  }
  for (const p of pages) {
    if (p.actorAccess !== 'full') plan.skippedNoAccess.push(p.id)
    else if (p.existing && LEVEL_RANK[p.existing] >= LEVEL_RANK[level])
      plan.skippedHigher.push(p.id)
    else plan.add.push(p.id)
  }
  plan.needsTypedConfirm = plan.add.length > BULK_TYPED_CONFIRM_OVER
  return plan
}

/** Typed confirm compares normalized text (case, accents, Arabic digits, and diacritics). */
export function normalizeConfirm(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0300-\u036F]/g, '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .trim()
    .toLowerCase()
}
