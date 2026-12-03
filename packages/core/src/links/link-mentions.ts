/**
 * Link it action for unlinked mentions (spec 05.17, KNW-311).
 *
 * The scan (`scanUnlinkedMentions`, KNW-310) finds a mention and the pages that
 * answer to its name. This module turns a person's choice into edits: it rechecks
 * each mention against the block as it reads now, skips the ones the actor cannot
 * edit, the ones that moved since the scan and the ones already inside a link,
 * and returns the edits for one batch so a link-all run is a single undo step.
 *
 * A page link in block text is a run carrying `href`, so the typed text stays
 * exactly as written and becomes the alias by construction (rule 1).
 */
import { canAddLink } from '../blocks/links'
import { applyMark, rangeHasMark, toPlainText } from '../blocks/text'
import type { Runs } from '../blocks/text'
import { foldName } from './unlinked-scan'
import type { MentionFinding, MentionIgnore } from './unlinked-scan'

export type LinkSkipReason =
  'no-rights' | 'moved' | 'already-linked' | 'overlap' | 'not-a-candidate' | 'link-cap'

/** Why a match is left out because someone ignored it (rules 4 and 5). */
export type IgnoreReason = 'ignored-match' | 'ignored-target'

/** One mention and the target the person chose for it. */
export interface MentionLinkRequest {
  finding: MentionFinding
  targetPageId: string
}

export interface MentionLinkPlanInput {
  requests: readonly MentionLinkRequest[]
  /** Block runs read fresh at the moment of the action, by block id. */
  blocks: ReadonlyMap<string, Runs>
  /** Edit rights on the source page (rule 3). */
  canEdit: (sourcePageId: string) => boolean
  /** Where a target page lives, `/p/<id>` (KNW-001). */
  hrefFor: (targetPageId: string) => string
  /** Target titles, so an alias is kept only when the typed text differs (rule 1). */
  titleFor?: (targetPageId: string) => string | undefined
  /** Remembered ignores, from `MentionIgnore` (rules 4 and 5). */
  ignores?: readonly MentionIgnore[]
}

export interface MentionLinkEdit {
  blockId: string
  /** Offsets in the block's plain text, before any edit in this batch. */
  from: number
  to: number
  href: string
  /** The typed text when it differs from the target title, else null. */
  alias: string | null
}

export interface MentionLinkSkip {
  finding: MentionFinding
  reason: LinkSkipReason
}

export interface MentionLinkIgnored {
  finding: MentionFinding
  reason: IgnoreReason
}

export interface MentionLinkPlan {
  /** One batch: the caller applies it in one transaction, which is one undo step. */
  edits: MentionLinkEdit[]
  skipped: MentionLinkSkip[]
  /** Ignored matches, kept apart so the result can say linked, skipped and ignored. */
  ignored: MentionLinkIgnored[]
  counts: { linked: number; skipped: number; ignored: number }
}

/**
 * Plan the edits for a set of mention link requests. Nothing is written here:
 * the plan is the record of what a link or link-all action would change.
 */
export function planMentionLinks(input: MentionLinkPlanInput): MentionLinkPlan {
  const edits: MentionLinkEdit[] = []
  const skipped: MentionLinkSkip[] = []
  const ignored: MentionLinkIgnored[] = []
  // Ranges already taken in a block, by block id, so two mentions never nest.
  const taken = new Map<string, [number, number][]>()
  for (const request of input.requests) {
    const { finding } = request
    const ignore = ignoreReason(request, input.ignores ?? [])
    if (ignore) {
      ignored.push({ finding, reason: ignore })
      continue
    }
    const reason = skipReason(request, input, taken)
    if (reason) {
      skipped.push({ finding, reason })
      continue
    }
    const from = finding.index
    const to = from + finding.match.length
    const title = input.titleFor?.(request.targetPageId)
    edits.push({
      blockId: finding.blockId,
      from,
      to,
      href: input.hrefFor(request.targetPageId),
      alias: title !== undefined && title === finding.match ? null : finding.match,
    })
    const list = taken.get(finding.blockId)
    if (list) list.push([from, to])
    else taken.set(finding.blockId, [[from, to]])
  }
  return {
    edits,
    skipped,
    ignored,
    counts: { linked: edits.length, skipped: skipped.length, ignored: ignored.length },
  }
}

/**
 * Whether a remembered ignore covers this match: `target` hides every match of
 * that target on the page, `match` hides only the text that was ignored (rule 4).
 */
export function ignoreReason(
  request: MentionLinkRequest,
  ignores: readonly MentionIgnore[],
): IgnoreReason | null {
  const { finding } = request
  const folded = foldName(finding.match)
  for (const ignore of ignores) {
    if (ignore.sourcePageId !== finding.sourcePageId) continue
    if (ignore.targetPageId !== request.targetPageId) continue
    if (ignore.scope === 'target') return 'ignored-target'
    if (foldName(ignore.matchText) === folded) return 'ignored-match'
  }
  return null
}

/**
 * The ignore record to remember when a person ignores one match (scope `match`)
 * or a whole target on a page (scope `target`). Source, target and the folded
 * text are all that is kept, so the rule survives a rescan (rules 4 and 5).
 */
export function ignoreRuleFor(
  finding: MentionFinding,
  targetPageId: string,
  scope: MentionIgnore['scope'],
): MentionIgnore {
  return {
    sourcePageId: finding.sourcePageId,
    targetPageId,
    scope,
    matchText: scope === 'match' ? foldName(finding.match) : '',
  }
}

function skipReason(
  request: MentionLinkRequest,
  input: MentionLinkPlanInput,
  taken: Map<string, [number, number][]>,
): LinkSkipReason | null {
  const { finding } = request
  if (!input.canEdit(finding.sourcePageId)) return 'no-rights'
  if (!finding.candidates.some((c) => c.pageId === request.targetPageId)) return 'not-a-candidate'
  const runs = input.blocks.get(finding.blockId)
  if (!runs) return 'moved'
  const from = finding.index
  const to = from + finding.match.length
  // Rule 6: the text at the scanned offset must still be the text that was matched.
  if (toPlainText(runs).slice(from, to) !== finding.match) return 'moved'
  if (rangeHasMark(runs, from, to, 'href')) return 'already-linked'
  // A block holds a bounded number of links (BLK-021); past that, a link would be refused anyway.
  if (!canAddLink(runs)) return 'link-cap'
  for (const [a, b] of taken.get(finding.blockId) ?? []) {
    if (from < b && a < to) return 'overlap'
  }
  return null
}

/**
 * Apply a plan's edits to the blocks they name. Every edit in the batch is one
 * change set, so a link-all run reaches storage as a single transaction and one
 * undo step (rule 2). Edits are applied right to left inside a block so the
 * offsets a plan recorded stay true for every later edit in that block.
 */
export function applyMentionLinkEdits(
  blocks: ReadonlyMap<string, Runs>,
  edits: readonly MentionLinkEdit[],
): Map<string, Runs> {
  const byBlock = new Map<string, MentionLinkEdit[]>()
  for (const edit of edits) {
    const list = byBlock.get(edit.blockId)
    if (list) list.push(edit)
    else byBlock.set(edit.blockId, [edit])
  }
  const out = new Map<string, Runs>()
  for (const [blockId, list] of byBlock) {
    const runs = blocks.get(blockId)
    if (!runs) continue
    let next: Runs = runs
    for (const edit of [...list].sort((a, b) => b.from - a.from)) {
      next = applyMark(next, edit.from, edit.to, 'href', edit.href)
    }
    out.set(blockId, next)
  }
  return out
}

/** What a link-all action asks a person to confirm, per target (rule 2). */
export interface LinkAllConfirmation {
  targetPageId: string
  /** How many mentions would link right now, which is the number the dialog shows. */
  count: number
  /** Source pages the actor cannot edit: listed, never linked (rule 3). */
  pagesWithoutRights: string[]
  /** Matches left out for other reasons, counted by reason. */
  skippedByReason: Partial<Record<LinkSkipReason, number>>
  ignored: number
}

/**
 * Group a plan's outcome by target for the link-all confirmation. One entry per
 * target, busiest first, each carrying the count to show and the pages that will
 * be skipped for want of edit rights.
 */
export function linkAllConfirmations(
  requests: readonly MentionLinkRequest[],
  plan: MentionLinkPlan,
): LinkAllConfirmation[] {
  const byTarget = new Map<string, LinkAllConfirmation>()
  const targetOf = new Map<string, string>()
  for (const request of requests) {
    targetOf.set(`${request.finding.blockId}:${request.finding.index}`, request.targetPageId)
    if (!byTarget.has(request.targetPageId)) {
      byTarget.set(request.targetPageId, {
        targetPageId: request.targetPageId,
        count: 0,
        pagesWithoutRights: [],
        skippedByReason: {},
        ignored: 0,
      })
    }
  }
  for (const edit of plan.edits) {
    const entry = byTarget.get(targetOf.get(`${edit.blockId}:${edit.from}`) ?? '')
    if (entry) entry.count++
  }
  for (const skip of plan.skipped) {
    const target = targetOf.get(`${skip.finding.blockId}:${skip.finding.index}`)
    const entry = target ? byTarget.get(target) : undefined
    if (!entry) continue
    entry.skippedByReason[skip.reason] = (entry.skippedByReason[skip.reason] ?? 0) + 1
    if (
      skip.reason === 'no-rights' &&
      !entry.pagesWithoutRights.includes(skip.finding.sourcePageId)
    ) {
      entry.pagesWithoutRights.push(skip.finding.sourcePageId)
    }
  }
  for (const ignored of plan.ignored) {
    const target = targetOf.get(`${ignored.finding.blockId}:${ignored.finding.index}`)
    const entry = target ? byTarget.get(target) : undefined
    if (entry) entry.ignored++
  }
  return [...byTarget.values()].sort(
    (a, b) => b.count - a.count || a.targetPageId.localeCompare(b.targetPageId),
  )
}

/**
 * The findings that stay on screen after a run (rule 8): a linked mention and an
 * ignored one leave the list at once, while a skipped one stays with its reason
 * so a person can act on it.
 */
export function remainingMentions(
  findings: readonly MentionFinding[],
  plan: MentionLinkPlan,
): MentionFinding[] {
  const gone = new Set<string>()
  for (const edit of plan.edits) gone.add(`${edit.blockId}:${edit.from}`)
  for (const ignored of plan.ignored) {
    gone.add(`${ignored.finding.blockId}:${ignored.finding.index}`)
  }
  return findings.filter((finding) => !gone.has(`${finding.blockId}:${finding.index}`))
}
