/**
 * A deck's change log (spec 10.52, CHS-001 to CHS-003).
 *
 * What happened to *this deck*, in the deck's own words, for the person who studies it. Not the
 * workspace audit log (PRM-040, area 15): that answers who did what across the workspace. This
 * answers "why does my deck look different than last week", and it is deliberately blind to
 * study behaviour.
 *
 * The rules that matter, in one place:
 * - A line is written for a change to the deck's *shape*: an import, an applied source update,
 *   cards moved in or out, a copy, a reset, a bulk edit, a rename, a scheduling setting.
 * - Reviews, grades, streaks, time spent and per-card study state never write a line. That is not
 *   a convention to remember: `NEVER_LOGGED` names them and `assertLoggable` refuses them, so a
 *   later feature cannot quietly add one.
 * - The actor is named only where the workspace has more than one member. A log that reports a
 *   solo learner back to themselves is surveillance of an audience of one (CHS-001 rule 3).
 * - Lines are plain words, translated, with plural forms: "182 cards imported from biology.apkg".
 *   The reader is a learner, not an operator, so no event names and no ids.
 */

import { createTranslator, type Translator } from '../i18n'
import { CATALOGS } from '../i18n/catalogs/registry'
import { en as enHistoryWords } from '../i18n/catalogs/lanes/l11b-deck-history'
import { ar as arHistoryWords } from '../i18n/catalogs/lanes/l11b-deck-history.ar'
import { encodeCursor, pageAfter } from '../publicapi/cursor'

/** The kinds of change that get a line. Each maps to one catalog template. */
export const DECK_CHANGE_KINDS = [
  'import',
  'source-update',
  'move-in',
  'move-out',
  'copy',
  'reset',
  'bulk-edit',
  'rename',
  'settings',
] as const

export type DeckChangeKind = (typeof DECK_CHANGE_KINDS)[number]

const KIND_KEY: Record<DeckChangeKind, string> = {
  import: 'l11b.history.import',
  'source-update': 'l11b.history.sourceUpdate',
  'move-in': 'l11b.history.moveIn',
  'move-out': 'l11b.history.moveOut',
  copy: 'l11b.history.copy',
  reset: 'l11b.history.reset',
  'bulk-edit': 'l11b.history.bulkEdit',
  rename: 'l11b.history.rename',
  settings: 'l11b.history.settings',
}

/**
 * Events the log refuses, named so the refusal is testable (CHS-002 rule 1).
 * Anything about a person studying belongs here, not in a deck's history.
 */
export const NEVER_LOGGED = [
  'review',
  'grade',
  'rating',
  'answer',
  'streak',
  'study-time',
  'session',
  'card-state',
  'due-date',
  'snooze',
] as const

export type NeverLogged = (typeof NEVER_LOGGED)[number]

/** True for an event that must never produce a deck history line. */
export function isNeverLogged(event: string): boolean {
  return (NEVER_LOGGED as readonly string[]).includes(event)
}

/** Throws when asked to log something the log refuses. Callers pass the event they are about to write. */
export function assertLoggable(event: string): void {
  if (isNeverLogged(event)) {
    throw new Error(
      `deck history never records ${event}: it is about studying, not the deck's shape`,
    )
  }
}

/** Facts a line may name. There is no field for a grade or a review, by design. */
export interface DeckChangeFacts {
  /** Cards the change touched. Zero is legal (a settings change touches none). */
  count?: number
  /** Where it came from: a file name, a deck name, a channel title. */
  source?: string
  /** Where it went, for a move out. */
  target?: string
  /** Rename: the name before and after. */
  from?: string
  to?: string
  /** Settings: the catalog key of the field, already translated by the caller. */
  field?: string
}

/** A stored line. `summary` is the rendered plain-words text, frozen at write time. */
export interface DeckChangeRow {
  id: number
  deckId: number
  kind: DeckChangeKind
  summary: string
  count: number
  actorId: string | null
  /** ISO 8601, UTC. */
  createdAt: string
}

/** A line as the view reads it, with the actor already resolved to a display name or null. */
export interface DeckChangeLine {
  id: number
  kind: DeckChangeKind
  summary: string
  count: number
  actor: string | null
  at: string
}

/**
 * The words of this log, carried by this module (#3332). The lane that holds them is registered
 * for the decks surface and loaded on demand elsewhere, so a caller that writes a line without
 * either (the db layer, an import handler) got the key back from `t.t` and stored it as the
 * summary. The row is frozen at write time, so a key stored once stays a key. Handing the
 * translator exactly these two maps makes the sentence independent of what happens to be loaded.
 */
const HISTORY_WORDS: Record<string, Record<string, string>> = {
  en: enHistoryWords,
  ar: arHistoryWords,
}

function translator(locale: string): Translator {
  // The summary is frozen into the row at write time, so the lane must resolve here even when
  // the caller never loaded it: layer this lane under whatever the registry already holds.
  return createTranslator(locale, {
    en: { ...HISTORY_WORDS.en, ...(CATALOGS.en ?? {}) },
    ar: { ...HISTORY_WORDS.ar, ...(CATALOGS.ar ?? {}) },
  })
}

/**
 * The kind a stored summary is a key for, or null when the stored value is already a sentence.
 *
 * Rows written before this module carried its own words stored the catalog key instead of the
 * rendered line (#3332). The row keeps `kind`, so the display can still say what kind of change it
 * was - but it cannot rebuild the sentence: `deck_change_log` stores no `from`, `to`, `source` or
 * `target`, so the facts the template interpolated are gone. A backfill cannot recover them either.
 */
export function storedSummaryKind(summary: string): DeckChangeKind | null {
  for (const kind of DECK_CHANGE_KINDS) if (KIND_KEY[kind] === summary) return kind
  return null
}

/**
 * Renders one plain-words line. `count` defaults to 0, which reads as "no cards" for the kinds
 * that count cards and is simply unused by rename and settings.
 */
export function changeLine(
  kind: DeckChangeKind,
  facts: DeckChangeFacts = {},
  locale = 'en',
): string {
  assertLoggable(kind)
  const t = translator(locale)
  return t.t(KIND_KEY[kind], {
    n: facts.count ?? 0,
    source: facts.source ?? '',
    target: facts.target ?? '',
    from: facts.from ?? '',
    to: facts.to ?? '',
    field: facts.field ?? '',
  })
}

/** How a deck came to exist (CHS-003 rule 2): the honest first line. */
export type DeckOrigin = 'import' | 'copy' | 'fresh' | 'shared'

const ORIGIN_KEY: Record<DeckOrigin, string> = {
  import: 'l11b.history.originImport',
  copy: 'l11b.history.originCopy',
  fresh: 'l11b.history.originFresh',
  shared: 'l11b.history.originShared',
}

export function originLine(origin: DeckOrigin, facts: DeckChangeFacts = {}, locale = 'en'): string {
  const t = translator(locale)
  return t.t(ORIGIN_KEY[origin], { source: facts.source ?? '', count: facts.count ?? 0 })
}

/** The actor column exists only where there is more than one person to distinguish. */
export function shouldShowActor(memberCount: number): boolean {
  return Number.isFinite(memberCount) && memberCount > 1
}

/** The line's actor suffix, or null when the workspace is a solo learner's. */
export function actorSuffix(
  actorName: string | null,
  memberCount: number,
  locale = 'en',
): string | null {
  if (!actorName || !shouldShowActor(memberCount)) return null
  return translator(locale).t('l11b.history.actorLabel', { actor: actorName })
}

/** The date on a line, in the reader's locale. Day precision: a history is not a stopwatch. */
export function formatChangeDate(iso: string, locale = 'en'): string {
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms)) return iso
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString().slice(0, 10)
  }
}

/**
 * Retention (CHS-003 rule 1). The log ages with the workspace's operational records; until the
 * retention settings and their job exist (RET-001 is not built), the period is fixed and stated
 * in the view's footer, because a history that silently truncates is a history that lies.
 */
export const DECK_HISTORY_RETENTION_DAYS = 365
export const DECK_HISTORY_RETENTION_MIN_DAYS = 30
export const DECK_HISTORY_RETENTION_MAX_DAYS = 1825

export function clampHistoryRetentionDays(days: number | null | undefined): number {
  if (days === null || days === undefined || !Number.isFinite(days)) {
    return DECK_HISTORY_RETENTION_DAYS
  }
  return Math.min(
    DECK_HISTORY_RETENTION_MAX_DAYS,
    Math.max(DECK_HISTORY_RETENTION_MIN_DAYS, Math.round(days)),
  )
}

/** The footer's own words, so the view never invents the number. */
export function retentionFooter(days: number, locale = 'en'): string {
  return translator(locale).t('l11b.history.retention', { days: clampHistoryRetentionDays(days) })
}

export const DECK_HISTORY_PAGE_DEFAULT = 25
export const DECK_HISTORY_PAGE_MAX = 100

/**
 * Pages the log newest first, by the shared cursor contract (PAPI-006). The cursor is opaque and
 * encodes the last line seen, so an old deck's history never arrives as one endless page.
 *
 * Rows are expected newest first. The cursor works on negated time so that "ascending" in cursor
 * space is "newest first" on screen; a bad cursor is a 422 at the route, never a strange page.
 */
export function pageDeckChanges(
  rows: readonly DeckChangeRow[],
  cursor: string | undefined,
  limit: number = DECK_HISTORY_PAGE_DEFAULT,
): { items: DeckChangeRow[]; next: string | null } | { error: 'bad_cursor' } {
  const ordered = [...rows]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
    .map((row) => ({ row, id: String(row.id), t: -Date.parse(row.createdAt) }))
  const n = Math.min(DECK_HISTORY_PAGE_MAX, Math.max(1, Math.floor(limit)))
  const page = pageAfter(ordered, cursor, n)
  if ('error' in page) return { error: 'bad_cursor' }
  return { items: page.items.map((p) => p.row), next: page.next }
}

/** Cursor for a line, for callers that page by hand. */
export function changeCursor(row: Pick<DeckChangeRow, 'id' | 'createdAt'>): string {
  return encodeCursor({ t: -Date.parse(row.createdAt), id: String(row.id) })
}
