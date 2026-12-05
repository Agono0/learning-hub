/**
 * The marking queue (spec 20.04 LMS-051).
 *
 * A teacher grades one submission at a time: the submission, the rubric, the
 * learner and the attempt number, with the count of what is left. Saving a
 * grade moves to the next item and offers an undo. A submission a co-teacher
 * already graded is skipped unless the teacher asked to review it. A grade can
 * be saved as a draft that only teachers see, and the draft of the item in
 * progress survives a closed tab. An item that fails to load stays in the
 * queue with an error instead of blocking the rest.
 *
 * Pure: the caller stores drafts and grades.
 */

export interface QueueItem {
  submissionId: string
  assignmentId: string
  learnerName: string
  attempt: number
  dueAt: number
  submittedAt: number
  gradedBy?: string
  /** Set when the item could not be loaded; it stays in the queue with this. */
  loadError?: string
}

export interface QueueEntry {
  item: QueueItem
  /** True when a co-teacher graded it and the teacher did not ask to review. */
  skipped: boolean
}

/** Due date first, then submission time, so the oldest work is marked first. */
export function orderQueue(items: readonly QueueItem[]): QueueItem[] {
  return [...items].sort((a, b) => a.dueAt - b.dueAt || a.submittedAt - b.submittedAt)
}

export function buildQueue(input: {
  items: readonly QueueItem[]
  teacherId: string
  reviewOthers: boolean
}): { entries: QueueEntry[]; remaining: number } {
  const entries = orderQueue(input.items).map((item) => ({
    item,
    skipped: Boolean(item.gradedBy && item.gradedBy !== input.teacherId && !input.reviewOthers),
  }))
  return { entries, remaining: entries.filter((e) => !e.skipped && !e.item.gradedBy).length }
}

/** Saving a grade takes the next item that is neither skipped nor graded. */
export function nextAfterSave(queue: readonly QueueEntry[], currentId: string): QueueEntry | null {
  const at = queue.findIndex((e) => e.item.submissionId === currentId)
  const rest = at < 0 ? queue : queue.slice(at + 1)
  return rest.find((e) => !e.skipped && !e.item.gradedBy) ?? null
}

export interface MarkingDraft {
  submissionId: string
  marks: Record<string, number>
  comment: string
  updatedAt: number
}

/** Drafts are keyed by submission so a closed tab restores the item in progress. */
export function saveDraft(drafts: readonly MarkingDraft[], draft: MarkingDraft): MarkingDraft[] {
  const others = drafts.filter((d) => d.submissionId !== draft.submissionId)
  return [...others, draft].sort((a, b) => b.updatedAt - a.updatedAt)
}

export function restoreDraft(
  drafts: readonly MarkingDraft[],
  submissionId: string,
): MarkingDraft | null {
  return drafts.find((d) => d.submissionId === submissionId) ?? null
}
