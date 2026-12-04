/**
 * The change digest (spec 04.39 PGS-500, PGS-503 and PGS-505): what one stored version changed,
 * counted once when the version is written, and the "since you last viewed" banner that reads those
 * counts back.
 *
 * `change-count` owns the rules for what counts as a change and `change-summary` owns the sentence
 * and the banner decision; this module is the join between them and the history table, so the
 * writer (one count per version, stored) and the reader (one sentence from the stored counts) agree
 * by construction. Nothing here reads a clock or touches storage.
 */
import type { StoredBlock } from '../history/snapshots'
import { EMPTY_COUNTS, countChanges, type BlockEdit, type ChangeCounts } from './change-count'
import {
  buildSummary,
  clausesFromCounts,
  shouldShowBanner,
  type BannerDecision,
  type SummaryLocale,
} from './change-summary'

/**
 * The counts stored on one version. `blocks` is every counted block-level change (adds, removes and
 * edits) under the change-count rules, so `edited` is what is left after the adds and removes.
 */
export interface StoredChangeCounts extends ChangeCounts {
  added: number
  removed: number
}

export const EMPTY_STORED_COUNTS: StoredChangeCounts = { ...EMPTY_COUNTS, added: 0, removed: 0 }

/** A block's visible text: its runs joined. A block with no runs is an empty string. */
export function blockText(block: StoredBlock): string {
  const runs = (block as { text?: unknown }).text
  if (typeof runs === 'string') return runs
  if (!Array.isArray(runs)) return ''
  return runs
    .map((run) =>
      run && typeof run === 'object' && typeof (run as { text?: unknown }).text === 'string'
        ? ((run as { text: string }).text ?? '')
        : '',
    )
    .join('')
}

/** One block as the change rules see it: its type and the props that change its rendering. */
function blockSignature(block: StoredBlock): string {
  return JSON.stringify({ type: block.type ?? '', props: block.props ?? {} })
}

/**
 * The edits between two versions of a page body. A block that appears is a structure edit, one that
 * goes is a structure edit, one whose text moved is a text edit and one whose text is the same but
 * whose type or props moved is a format edit. Nothing is invented for a block that did not change.
 */
export function editsBetween(
  previous: readonly StoredBlock[],
  next: readonly StoredBlock[],
  at: number,
): BlockEdit[] {
  const before = new Map(previous.map((b) => [b.id, b]))
  const after = new Map(next.map((b) => [b.id, b]))
  const edits: BlockEdit[] = []
  for (const block of next) {
    const old = before.get(block.id)
    if (!old) {
      edits.push({ blockId: block.id, kind: 'structure', at })
      continue
    }
    const textBefore = blockText(old)
    const textAfter = blockText(block)
    if (textBefore !== textAfter) {
      edits.push({ blockId: block.id, kind: 'text', before: textBefore, after: textAfter, at })
      continue
    }
    if (blockSignature(old) !== blockSignature(block))
      edits.push({
        blockId: block.id,
        kind: 'format',
        before: blockSignature(old),
        after: blockSignature(block),
        at,
      })
  }
  for (const block of previous)
    if (!after.has(block.id)) edits.push({ blockId: block.id, kind: 'structure', at })
  return edits
}

/** Property keys whose value moved between two versions, as property edits. */
function propertyEdits(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  at: number,
): BlockEdit[] {
  const edits: BlockEdit[] = []
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const a = JSON.stringify(before[key] ?? null)
    const b = JSON.stringify(after[key] ?? null)
    if (a !== b)
      edits.push({ blockId: `property:${key}`, kind: 'property', before: a, after: b, at })
  }
  return edits
}

/**
 * The counts one version stores: the change-count rules over the edits the version made, plus the
 * two numbers the banner sentence needs (blocks added, blocks removed). A format-only edit inside
 * the same hour on the same block counts once, because `countChanges` decides that, not this file.
 */
export function countsForVersion(input: {
  previous: readonly StoredBlock[]
  next: readonly StoredBlock[]
  propsBefore: Record<string, unknown>
  propsAfter: Record<string, unknown>
  at: number
}): StoredChangeCounts {
  const edits = [
    ...editsBetween(input.previous, input.next, input.at),
    ...propertyEdits(input.propsBefore, input.propsAfter, input.at),
  ]
  const counts = countChanges(edits)
  const beforeIds = new Set(input.previous.map((b) => b.id))
  const afterIds = new Set(input.next.map((b) => b.id))
  const added = input.next.filter((b) => !beforeIds.has(b.id)).length
  const removed = input.previous.filter((b) => !afterIds.has(b.id)).length
  return { ...counts, added, removed }
}

/** One stored version as the digest reads it. `counts` is null on a version written before counts. */
export interface VersionDigestEntry {
  version: number
  createdAt: number
  authorId: string
  title: string
  counts: StoredChangeCounts | null
}

export interface ChangeDigestInput {
  /** Epoch ms of the last counted view; null when the person has never opened the page. */
  lastViewedAt: number | null
  dismissedAt?: number | null
  /** Newest first is fine: the digest sorts by time. */
  versions: readonly VersionDigestEntry[]
  /** The page's title now, so a rename inside the window is noticed. */
  currentTitle: string
  locale: SummaryLocale
  arabicIndicDigits?: boolean
  /** Display names for the editors, by actor id. An unknown actor is left unnamed. */
  nameOf?: (actorId: string) => string | null
}

export interface ChangeDigest {
  decision: BannerDecision
  counts: StoredChangeCounts
  /** The sentence, from fixed templates. Empty when there is nothing to count. */
  summary: string
  editorCount: number
  latestChangeAt: number
  /** Versions inside the window whose counts were never stored, so the numbers are a floor. */
  uncountedVersions: number
  /** True when the title changed inside the window. */
  headingChanged: boolean
}

/** Sum the stored counts of the versions after the baseline, in time order. */
export function digestSince(input: ChangeDigestInput): ChangeDigest {
  const baseline = input.lastViewedAt
  // No baseline means no "since": a first view has nothing to be told about, and a sentence built
  // from every version the page ever had would be about its whole life rather than the gap.
  if (baseline === null)
    return {
      decision: { show: false, reason: 'first-view' },
      counts: { ...EMPTY_STORED_COUNTS },
      summary: '',
      editorCount: 0,
      latestChangeAt: 0,
      uncountedVersions: 0,
      headingChanged: false,
    }
  const inWindow = [...input.versions]
    .filter((v) => v.createdAt > baseline)
    .sort((a, b) => a.createdAt - b.createdAt || a.version - b.version)
  let counts: StoredChangeCounts = { ...EMPTY_STORED_COUNTS }
  let uncounted = 0
  for (const entry of inWindow) {
    if (!entry.counts) {
      uncounted += 1
      continue
    }
    counts = {
      blocks: counts.blocks + entry.counts.blocks,
      properties: counts.properties + entry.counts.properties,
      bot: counts.bot + entry.counts.bot,
      added: counts.added + entry.counts.added,
      removed: counts.removed + entry.counts.removed,
    }
  }
  const editors = [...new Set(inWindow.map((v) => v.authorId))]
  const named = editors
    .map((id) => input.nameOf?.(id) ?? null)
    .filter((name): name is string => name !== null && name !== '')
  // A rename shows as a heading change only when the title inside the window differs from now.
  const oldestTitle = inWindow.find((v) => v.title !== '')?.title ?? ''
  const headingChanged = oldestTitle !== '' && oldestTitle !== input.currentTitle
  const latestChangeAt = inWindow.reduce((max, v) => Math.max(max, v.createdAt), 0)
  const decision = shouldShowBanner({
    lastViewedAt: input.lastViewedAt,
    dismissedAt: input.dismissedAt ?? null,
    counts,
    headingChanged,
    editorCount: editors.length,
    latestChangeAt,
  })
  const edited = Math.max(0, counts.blocks - counts.added - counts.removed)
  const summary = buildSummary(
    clausesFromCounts(
      { added: counts.added, edited, removed: counts.removed },
      { ...(headingChanged ? { renamedTo: input.currentTitle } : {}) },
    ),
    { locale: input.locale, arabicIndicDigits: input.arabicIndicDigits, editors: named },
  )
  return {
    decision,
    counts,
    summary,
    editorCount: editors.length,
    latestChangeAt,
    uncountedVersions: uncounted,
    headingChanged,
  }
}
