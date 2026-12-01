/**
 * Resolve and reopen a thread (spec 18/22 ARV-006).
 *
 * Any participant can resolve a thread, which collapses it without deleting anything, and the resolver is shown so
 * the record says who called it done. A new reply reopens it, because someone answering means the conversation was
 * not finished after all. Resolved threads are hidden by default and available through a filter, the header counts
 * the open ones, and resolve is undoable for the session. Resolving never touches the annotation itself.
 */

export interface ThreadState {
  annotationId: string
  resolvedAt: string | null
  resolvedBy: string | null
}

export interface ResolveTransition {
  next: ThreadState
  /** What the session undo restores. */
  undo: ThreadState
}

export function openThread(annotationId: string): ThreadState {
  return { annotationId, resolvedAt: null, resolvedBy: null }
}

export function resolveThread(state: ThreadState, actorId: string, at: string): ResolveTransition {
  if (state.resolvedAt !== null) return { next: state, undo: state }
  return { next: { ...state, resolvedAt: at, resolvedBy: actorId }, undo: state }
}

export function reopenThread(state: ThreadState): ResolveTransition {
  if (state.resolvedAt === null) return { next: state, undo: state }
  return { next: { ...state, resolvedAt: null, resolvedBy: null }, undo: state }
}

/** A reply reopens the thread: answering is not something a resolved thread should hide. */
export function onReply(state: ThreadState): ResolveTransition {
  return reopenThread(state)
}

export function isResolved(state: ThreadState): boolean {
  return state.resolvedAt !== null
}

/** The number in the header: threads still open. */
export function openThreadCount(states: readonly ThreadState[]): number {
  return states.filter((s) => s.resolvedAt === null).length
}

/** Resolved threads are hidden by default and shown when the filter asks for them. */
export function visibleThreads(
  states: readonly ThreadState[],
  opts: { showResolved?: boolean } = {},
): ThreadState[] {
  if (opts.showResolved === true) return [...states]
  return states.filter((s) => s.resolvedAt === null)
}
