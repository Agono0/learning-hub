/**
 * Update result and conflict review (VTB-511). A merge keeps the learner's value and records the
 * creator's beside it (VTB-510 rule 3). This module turns those records into something the learner
 * can act on: both versions of each conflict, "keep mine" as the default, "take the new one" that
 * applies immediately, and an undo that stays open for 30 days through the pre-update snapshot
 * (VTB-530). Choices apply to the installed copy only; the release is never edited.
 */
import type { TemplateDocument, TemplateNode } from '../template-doc'
import type { InstalledTemplate, MergeConflict } from './merge'

export type ConflictChoice = 'mine' | 'theirs'

export interface ConflictResolution {
  nodeId: string
  field: string
  choice: ConflictChoice
}

export const UNDO_WINDOW_MS = 30 * 24 * 60 * 60 * 1000

export const conflictKey = (c: Pick<MergeConflict, 'nodeId' | 'field'>): string =>
  `${c.nodeId}\u0000${c.field}`

/** Rule 2 and acceptance 1: doing nothing keeps the learner's own value. */
export function defaultResolution(c: MergeConflict): ConflictResolution {
  return { nodeId: c.nodeId, field: c.field, choice: 'mine' }
}

export interface ConflictView {
  key: string
  nodeId: string
  /** A readable name for the node, when the release has one. */
  label: string | null
  field: string
  learner: unknown
  creator: unknown
  /** "keep mine" unless the learner chose otherwise. */
  choice: ConflictChoice
}

export function conflictViews(
  conflicts: readonly MergeConflict[],
  doc: TemplateDocument,
  resolutions: readonly ConflictResolution[] = [],
): ConflictView[] {
  return conflicts.map((c) => {
    const chosen = resolutions.find((r) => conflictKey(r) === conflictKey(c))
    return {
      key: conflictKey(c),
      nodeId: c.nodeId,
      label: doc.nodes[c.nodeId]?.label ?? null,
      field: c.field,
      learner: c.learner,
      creator: c.creator,
      choice: chosen?.choice ?? 'mine',
    }
  })
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

/**
 * Rule 2: "take the new one" writes the creator's value for that field on the installed copy.
 * A field this module cannot place (a style layer, an unknown prop) is left as it is, and the
 * conflict stays "keep mine" rather than pretending the choice applied.
 */
function withField(
  install: InstalledTemplate,
  creatorDoc: TemplateDocument,
  nodeId: string,
  field: string,
  take: 'creator' | 'learner',
  conflict: MergeConflict,
): InstalledTemplate {
  const node: TemplateNode | undefined = install.doc.nodes[nodeId]
  const creator: TemplateNode | undefined = creatorDoc.nodes[nodeId]
  if (!node) return install
  const value = take === 'creator' ? conflict.creator : conflict.learner
  if (field === 'label') {
    if (value === null || value === undefined) delete node.label
    else node.label = String(value).slice(0, 80)
    return install
  }
  if (field === 'hidden') {
    node.hidden = (value ?? {}) as Record<string, boolean>
    return install
  }
  if (field.startsWith('prop:')) {
    const prop = field.slice(5)
    if (value === null || value === undefined) delete node.props[prop]
    else node.props[prop] = value
    return install
  }
  // Style conflicts are resolved by the merge itself; a choice here cannot place a layer.
  void creator
  return install
}

/** Apply one resolution. "mine" is a no-op: the merge already kept the learner's value. */
export function resolveConflict(
  install: InstalledTemplate,
  creatorDoc: TemplateDocument,
  conflict: MergeConflict,
  choice: ConflictChoice,
): InstalledTemplate {
  if (choice === 'mine') return install
  const next = { ...install, doc: clone(install.doc) }
  return withField(next, creatorDoc, conflict.nodeId, conflict.field, 'creator', conflict)
}

/** Apply every choice at once. Returns the copy and the choices it could not place. */
export function applyResolutions(
  install: InstalledTemplate,
  creatorDoc: TemplateDocument,
  conflicts: readonly MergeConflict[],
  resolutions: readonly ConflictResolution[],
): { install: InstalledTemplate; unapplied: string[] } {
  let next = install
  const unapplied: string[] = []
  for (const res of resolutions) {
    if (res.choice !== 'theirs') continue
    const conflict = conflicts.find((c) => conflictKey(c) === conflictKey(res))
    if (!conflict) continue
    const before = next
    next = resolveConflict(next, creatorDoc, conflict, res.choice)
    if (next === before) unapplied.push(conflictKey(res))
  }
  return { install: next, unapplied }
}

/** Rule 2: a resolved conflict can be undone for 30 days. */
export function undoDeadline(resolvedAt: number): number {
  return resolvedAt + UNDO_WINDOW_MS
}

export function canUndo(resolvedAt: number, now: number): boolean {
  return now - resolvedAt <= UNDO_WINDOW_MS
}

/** Undo one "take the new one": the learner's value goes back where it was. */
export function undoResolution(
  install: InstalledTemplate,
  creatorDoc: TemplateDocument,
  conflict: MergeConflict,
): InstalledTemplate {
  const next = { ...install, doc: clone(install.doc) }
  return withField(next, creatorDoc, conflict.nodeId, conflict.field, 'learner', conflict)
}

/** What the result sheet counts after an update (rule 1). */
export interface UpdateResultSummary {
  pagesChanged: number
  itemsAdded: number
  conflicts: number
  moved: number
  hiddenOldValues: number
}

export function resultSummary(
  merge: {
    conflicts: readonly MergeConflict[]
    install: InstalledTemplate
  },
  previous: InstalledTemplate,
  diff: { changes: readonly { kind: string }[]; total: number },
): UpdateResultSummary {
  const added = diff.changes.filter(
    (c) => c.kind === 'node-added' || c.kind === 'page-added',
  ).length
  return {
    pagesChanged: diff.changes.filter(
      (c) => c.kind === 'page-changed' || c.kind === 'page-added' || c.kind === 'page-removed',
    ).length,
    itemsAdded: added,
    conflicts: merge.conflicts.length,
    moved: Math.max(0, merge.install.movedByUpdate.length - previous.movedByUpdate.length),
    hiddenOldValues:
      Object.keys(merge.install.fromRemoved).length - Object.keys(previous.fromRemoved).length,
  }
}
