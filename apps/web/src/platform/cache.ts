/**
 * @file apps/web/src/platform/cache.ts
 * @description Marking what came from a cache as cached (spec 16.15 ODN-008).
 *
 * A reader who opens a page offline sees the last copy the app kept. Nothing on that screen said so,
 * so old numbers read as current ones: a due count from three days ago, a document that had been
 * edited since, a shelf that looked live because it rendered.
 *
 * This module owns the decision and the line: whether a read came from a cache, how old the copy is
 * in relative words, whether it is old enough to ask the reader to refresh, and whether refresh can
 * be offered right now. It formats nothing itself beyond the relative phrase: the wording is the
 * message catalog's (`createTranslator` in `packages/core/src/i18n/index.ts`, keys in
 * `packages/core/src/i18n/catalogs/lanes/a16-offline-stale.ts`), the date is `formatDate` from the
 * same owner, and the count is `formatNumber`, so a cached screen reads in the reader's language.
 *
 * Two rules live in the shape rather than in prose. Cached data is for reads only: `mayReplayWrite`
 * is false whatever the source, because a write belongs to the offline queue
 * (`packages/core/src/offline/queue.ts`, ODN-004) which owns its id and idempotency key. And the
 * relative phrase is `Intl.RelativeTimeFormat` behind `ageWords`, the same thing
 * `apps/web/src/components/pages/DiscussionFooter.tsx` does privately for comment times; when a core
 * i18n relative-time owner lands, both should call it and this keeps only the decisions.
 */

import { formatDate, formatNumber, type Translator } from '@learning-hub/core/i18n/index'
import { withNumberingSystem } from '@learning-hub/core/i18n/format-options'
import type { ConnectivityState } from '@learning-hub/core/platform-network/network'
import { readStoredSetting } from '@/lib/settings-store'
import { createAppTranslator } from '@/lib/app-translator'
import './platform-lane-catalogs'
import { currentNumerals } from '@/lib/format'

/** Where a value came from. The read path sets this; nothing else may guess it. */
export type ReadSource = 'live' | 'cache'

/** One read and its provenance. `cachedAtMs` is when the cached copy was written, not when it was read. */
export interface CachedRead<T> {
  value: T
  source: ReadSource
  cachedAtMs: number
}

/** Past a week, a cached copy gets the stronger line that asks the reader to refresh (rule 7). */
export const STALE_AFTER_DAYS = 7

const MS_PER_DAY = 86_400_000

export interface StaleNoticeOptions {
  /** The clock, passed in so a test needs no waiting. */
  nowMs: number
  /** The connection, because refresh is only offered when it can work (rule 4). */
  connection: ConnectivityState
  /** The reader's translator, which carries the language of the line. */
  t: Translator
}

/** The line a cached view shows, or nothing when the data is fresh. */
export interface StaleNotice {
  /** The sentence the reader sees, such as "Updated 2 hours ago". */
  text: string
  /** How old the copy is, in milliseconds. */
  ageMs: number
  /** True past {@link STALE_AFTER_DAYS}, when the line asks the reader to refresh. */
  strong: boolean
  /** True when refresh may be offered now, which is only while the connection is online. */
  canRefresh: boolean
}

/**
 * A relative phrase for an age, in the reader's language: "now", "5 minutes ago", "yesterday".
 *
 * Digits follow the stored `language.numerals` preference (Latin by default, spec 13.11), the same
 * source every other formatter reads. The caller never picks a numbering system.
 */
export function ageWords(ageMs: number, locale = 'en'): string {
  const format = new Intl.RelativeTimeFormat(
    withNumberingSystem(locale, readStoredSetting<string>('language.numerals')),
    { numeric: 'auto' },
  )
  const minutes = Math.max(0, ageMs) / 60_000
  if (minutes < 1) return format.format(0, 'second')
  if (minutes < 60) return format.format(-Math.round(minutes), 'minute')
  const hours = minutes / 60
  if (hours < 24) return format.format(-Math.round(hours), 'hour')
  const days = hours / 24
  if (days < 30) return format.format(-Math.round(days), 'day')
  return format.format(-Math.round(days / 30), 'month')
}

/**
 * The line a cached view shows, or null when the value is fresh (rules 1, 2 and 7).
 *
 * A live read says nothing at all: the line exists to tell a reader that what they are looking at is
 * a copy, and saying it over live data would train them to ignore it.
 */
export function staleNotice<T>(
  read: CachedRead<T>,
  options: StaleNoticeOptions,
): StaleNotice | null {
  if (read.source === 'live') return null
  const ageMs = Math.max(0, options.nowMs - read.cachedAtMs)
  const strong = ageMs > STALE_AFTER_DAYS * MS_PER_DAY
  const when = ageWords(ageMs, options.t.locale)
  const text = options.t.t(strong ? 'offline.stale.updatedStrong' : 'offline.stale.updated', {
    when,
  })
  return { text, ageMs, strong, canRefresh: refreshEnabled(options.connection) }
}

/** True when a stale view may offer refresh, which needs a connection that can answer (rule 4). */
export function refreshEnabled(connection: ConnectivityState): boolean {
  return connection === 'online'
}

/** A count that says whether it is current. */
export interface MarkedCount {
  value: number
  /** True when the number came from a cached copy and is marked rather than shown as current (rule 3). */
  stale: boolean
  /** The number as the reader sees it, marked when it is cached. */
  text: string
}

/** A count, marked when it is not current, so a due count never reads as live (rule 3). */
export function markedCount<T>(
  count: number,
  read: CachedRead<T>,
  t: Translator = createAppTranslator('en', 'latn'),
): MarkedCount {
  const value = formatNumber(count, t.locale, undefined, currentNumerals())
  if (read.source === 'live') return { value: count, stale: false, text: value }
  return { value: count, stale: true, text: t.t('offline.stale.count', { count: value }) }
}

/**
 * The line that marks a cached document as a downloaded copy with the date it was saved (rule 6).
 * A copy has no connection behind it, so its date is the only thing that says how current it is.
 */
export function documentCopy<T>(
  read: CachedRead<T>,
  t: Translator = createAppTranslator('en', 'latn'),
): string {
  const date = formatDate(new Date(read.cachedAtMs), t.locale, { dateStyle: 'medium' })
  return t.t('offline.stale.copy', { date })
}

/**
 * Whether a cached read may be sent back as a write (rule 5). Never: a write goes through the offline
 * queue, which owns its id and idempotency key, and replaying one from a cached response is how the
 * same change lands twice.
 */
export function mayReplayWrite<T>(_read: CachedRead<T>): boolean {
  return false
}
