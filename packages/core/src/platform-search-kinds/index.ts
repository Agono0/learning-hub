/**
 * @file index.ts
 * @description Search kind union and display labels (spec 25, PLAT-967).
 *
 * Pure, no I/O. The union is restated here rather than imported, because importing the db package
 * would pull a native addon into the client bundle (rule 1). Every kind has exactly one label, and
 * the label map's order is the display order (rules 2, 4-5). The client carries one kind beyond
 * the db's seventeen: `task`, which the API's task search adds (rule 3).
 */

/** Display order: palette chips, page chips and tests all read it from here (rules 4-5). */
export const SEARCH_HIT_KINDS = [
  'task',
  'note',
  'card',
  'lesson',
  'highlight',
  'idea',
  'journal',
  'quote',
  'source',
  'project',
  'mindmap',
  'canvas',
  'palace',
  'goal',
  'habit',
  'capture',
  'sq3r',
  'chat',
] as const
export type SearchHitKind = (typeof SEARCH_HIT_KINDS)[number]

/** The db repo's kinds, in its order; the client's superset is this plus `task` (rule 3). */
export const DB_SEARCH_KINDS = [
  'note',
  'card',
  'lesson',
  'highlight',
  'idea',
  'journal',
  'quote',
  'source',
  'project',
  'mindmap',
  'canvas',
  'palace',
  'goal',
  'habit',
  'capture',
  'sq3r',
  'chat',
] as const

/** The one kind the client adds today, and the only allowed drift (rule 3). */
export const CLIENT_ONLY_KINDS = ['task'] as const

export const SEARCH_KIND_LABELS: Record<SearchHitKind, string> = {
  task: 'Tasks',
  note: 'Notes',
  card: 'Cards',
  lesson: 'Lessons',
  highlight: 'Highlights',
  idea: 'Ideas',
  journal: 'Journal',
  quote: 'Quotes',
  source: 'Reading',
  project: 'Projects',
  mindmap: 'Mind Maps',
  canvas: 'Canvases',
  palace: 'Palaces',
  goal: 'Goals',
  habit: 'Habits',
  capture: 'Captures',
  sq3r: 'SQ3R',
  chat: 'Tutor chats',
}

/** The label for a kind; the map is complete, so this never needs a fallback (rule 2). */
export function searchKindLabel(kind: SearchHitKind): string {
  return SEARCH_KIND_LABELS[kind]
}

/** Kinds in display order, for chips and tests (rules 4-5). */
export function searchKindOrder(): readonly SearchHitKind[] {
  return SEARCH_HIT_KINDS
}

export interface KindDrift {
  /** Kinds the client carries and the db does not. */
  extra: string[]
  /** Kinds the db carries and the client does not. */
  missing: string[]
}

/** Drift between the db union and the client mirror; only `CLIENT_ONLY_KINDS` is acceptable (rule 3). */
export function kindDrift(
  dbKinds: readonly string[],
  clientKinds: readonly string[] = SEARCH_HIT_KINDS,
): KindDrift {
  return {
    extra: clientKinds.filter((kind) => !dbKinds.includes(kind)),
    missing: dbKinds.filter((kind) => !clientKinds.includes(kind)),
  }
}

/** True when the only drift is the documented client-only superset (acceptance 1). */
export function driftIsDocumented(
  dbKinds: readonly string[],
  clientKinds: readonly string[] = SEARCH_HIT_KINDS,
): boolean {
  const drift = kindDrift(dbKinds, clientKinds)
  if (drift.missing.length > 0) return false
  return drift.extra.every((kind) => (CLIENT_ONLY_KINDS as readonly string[]).includes(kind))
}
