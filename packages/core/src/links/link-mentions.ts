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
import { rangeHasMark, toPlainText } from '../blocks/text'
import type { Runs } from '../blocks/text'
import type { MentionFinding } from './unlinked-scan'

export type LinkSkipReason =
  'no-rights' | 'moved' | 'already-linked' | 'overlap' | 'not-a-candidate'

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

export interface MentionLinkPlan {
  /** One batch: the caller applies it in one transaction, which is one undo step. */
  edits: MentionLinkEdit[]
  skipped: MentionLinkSkip[]
  counts: { linked: number; skipped: number }
}

/**
 * Plan the edits for a set of mention link requests. Nothing is written here:
 * the plan is the record of what a link or link-all action would change.
 */
export function planMentionLinks(input: MentionLinkPlanInput): MentionLinkPlan {
  const edits: MentionLinkEdit[] = []
  const skipped: MentionLinkSkip[] = []
  // Ranges already taken in a block, by block id, so two mentions never nest.
  const taken = new Map<string, [number, number][]>()
  for (const request of input.requests) {
    const { finding } = request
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
    counts: { linked: edits.length, skipped: skipped.length },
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
  for (const [a, b] of taken.get(finding.blockId) ?? []) {
    if (from < b && a < to) return 'overlap'
  }
  return null
}
