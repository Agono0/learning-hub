/**
 * Data source registry (VTB-340): the closed list of values a template can
 * read from the learner's own data, and the only door from a template to that
 * data. First-wave sources are aggregates. A template cannot add a source.
 */
export type ValueType = 'text' | 'number' | 'boolean' | 'date' | 'list'
export type SourceCost = 'cheap' | 'indexed' | 'scan'
export type SourcePrivacy = 'aggregate' | 'item' | 'content'

export interface DataSourceDef {
  id: string
  label: string
  /** Typed arguments; every argument is required. */
  args: Readonly<Record<string, ValueType>>
  result: ValueType
  cost: SourceCost
  privacy: SourcePrivacy
  /** Capability a widget must declare to bind this source (VTB-300 rule 5). */
  capability: 'readLearnerData'
  /** Plain-words privacy label for the binding picker. */
  privacyLabel: string
}

const agg = 'Reads a count or average from your own study data. Nothing leaves this device.'

export const DATA_SOURCES: Readonly<Record<string, DataSourceDef>> = {
  'reviews.dueToday': {
    id: 'reviews.dueToday',
    label: 'Cards due today',
    args: {},
    result: 'number',
    cost: 'indexed',
    privacy: 'aggregate',
    capability: 'readLearnerData',
    privacyLabel: agg,
  },
  'streak.current': {
    id: 'streak.current',
    label: 'Current streak in days',
    args: {},
    result: 'number',
    cost: 'cheap',
    privacy: 'aggregate',
    capability: 'readLearnerData',
    privacyLabel: agg,
  },
  'deck.accuracy': {
    id: 'deck.accuracy',
    label: 'Accuracy of a deck (0 to 1)',
    args: { deckRef: 'text' },
    result: 'number',
    cost: 'scan',
    privacy: 'aggregate',
    capability: 'readLearnerData',
    privacyLabel: agg,
  },
  'study.minutesToday': {
    id: 'study.minutesToday',
    label: 'Minutes studied today',
    args: {},
    result: 'number',
    cost: 'indexed',
    privacy: 'aggregate',
    capability: 'readLearnerData',
    privacyLabel: agg,
  },
  'exam.date': {
    id: 'exam.date',
    label: 'Exam date',
    args: {},
    result: 'date',
    cost: 'cheap',
    privacy: 'aggregate',
    capability: 'readLearnerData',
    privacyLabel: agg,
  },
}

export const DATA_SOURCE_IDS = Object.keys(DATA_SOURCES).sort()

/** A page with more than this many distinct source calls fails the budget (VTB-340 rule 4). */
export const MAX_SOURCE_CALLS_PER_PAGE = 20
/** A `scan` source runs at most once per this many ms (proposal). */
export const SCAN_MIN_INTERVAL_MS = 5000

export type SourceResult =
  | { status: 'ok'; value: string | number | boolean | unknown[] }
  | { status: 'empty' }
  | { status: 'error' }

/** Check a call against the registry: known id, exact typed args. */
export function checkSourceCall(
  id: string,
  args: Record<string, unknown> | undefined,
): string | null {
  const def = DATA_SOURCES[id]
  if (!def) return `unknown data source "${id}"`
  const given = args ?? {}
  for (const k of Object.keys(given))
    if (!Object.hasOwn(def.args, k)) return `${id} has no argument "${k}"`
  for (const [k, t] of Object.entries(def.args)) {
    if (!Object.hasOwn(given, k)) return `${id} needs argument "${k}"`
    const v = given[k]
    const ok =
      (t === 'text' && typeof v === 'string') ||
      (t === 'number' && typeof v === 'number') ||
      (t === 'boolean' && typeof v === 'boolean') ||
      (t === 'date' && typeof v === 'string') ||
      (t === 'list' && Array.isArray(v))
    if (!ok) return `${id} argument "${k}" must be ${t}`
  }
  return null
}
