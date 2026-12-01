/**
 * Spec 04.39 PGS-503 and PGS-500: the change summary sentence and the
 * "since you last viewed" banner decision. Fixed templates only, never generated text.
 */
import type { ChangeCounts } from './change-count'

export const SUMMARY_MAX_CLAUSES = 3
export const SUMMARY_MAX_CHARS = 140
export const SUMMARY_MAX_EDITORS = 2
export const BANNER_MIN_BLOCKS = 3
export const BANNER_MIN_VIEW_MS = 3000

export type SummaryLocale = 'en' | 'ar'
export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'

export type SummaryClause =
  | { kind: 'added'; count: number }
  | { kind: 'edited'; count: number }
  | { kind: 'removed'; count: number }
  | { kind: 'renamed'; title: string }
  | { kind: 'moved'; parent: string }

export function pluralCategory(locale: SummaryLocale, n: number): PluralCategory {
  if (locale === 'en') return n === 1 ? 'one' : 'other'
  if (n === 0) return 'zero'
  if (n === 1) return 'one'
  if (n === 2) return 'two'
  const m = n % 100
  if (m >= 3 && m <= 10) return 'few'
  if (m >= 11 && m <= 99) return 'many'
  return 'other'
}

type Forms = Partial<Record<PluralCategory, string>> & { other: string }

const BLOCK_WORD: Record<SummaryLocale, Forms> = {
  en: { one: 'block', other: 'blocks' },
  ar: { zero: 'كتل', one: 'كتلة', two: 'كتلتين', few: 'كتل', many: 'كتلة', other: 'كتلة' },
}

const VERB: Record<SummaryLocale, Record<'added' | 'edited' | 'removed', string>> = {
  en: { added: 'Added', edited: 'Edited', removed: 'Removed' },
  ar: { added: 'أضاف', edited: 'عدّل', removed: 'حذف' },
}

const TEXT = {
  en: {
    renamed: 'Renamed to',
    moved: 'Moved to',
    more: 'and more',
    by: 'by',
    others: 'others',
    join: ', ',
  },
  ar: {
    renamed: 'أعيدت تسميتها إلى',
    moved: 'نُقلت إلى',
    more: 'والمزيد',
    by: 'بواسطة',
    others: 'آخرين',
    join: '، ',
  },
} as const

const digits = (n: number, locale: SummaryLocale, arabicIndic: boolean): string =>
  locale === 'ar' && arabicIndic
    ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)] as string)
    : String(n)

export interface SummaryOptions {
  locale: SummaryLocale
  /** The digit setting: Arabic-Indic digits when true (Arabic only). */
  arabicIndicDigits?: boolean
  /** Display names of editors; at most two are named, the rest are counted. */
  editors?: readonly string[]
}

export function clauseText(c: SummaryClause, o: SummaryOptions): string {
  const l = o.locale
  if (c.kind === 'renamed') return `${TEXT[l].renamed} ${c.title}`
  if (c.kind === 'moved') return `${TEXT[l].moved} ${c.parent}`
  const forms = BLOCK_WORD[l]
  const word = forms[pluralCategory(l, c.count)] ?? forms.other
  const n = digits(c.count, l, o.arabicIndicDigits === true)
  return `${VERB[l][c.kind]} ${n} ${word}`
}

/** Build clauses from counts plus an optional rename and move, in a fixed order. */
export function clausesFromCounts(
  counts: { added: number; edited: number; removed: number },
  extra: { renamedTo?: string; movedTo?: string } = {},
): SummaryClause[] {
  const out: SummaryClause[] = []
  if (counts.added > 0) out.push({ kind: 'added', count: counts.added })
  if (counts.edited > 0) out.push({ kind: 'edited', count: counts.edited })
  if (counts.removed > 0) out.push({ kind: 'removed', count: counts.removed })
  if (extra.renamedTo) out.push({ kind: 'renamed', title: extra.renamedTo })
  if (extra.movedTo) out.push({ kind: 'moved', parent: extra.movedTo })
  return out
}

export function editorsText(editors: readonly string[], o: SummaryOptions): string {
  if (editors.length === 0) return ''
  const named = editors.slice(0, SUMMARY_MAX_EDITORS)
  const rest = editors.length - named.length
  const tail =
    rest > 0
      ? ` +${digits(rest, o.locale, o.arabicIndicDigits === true)} ${TEXT[o.locale].others}`
      : ''
  return `${TEXT[o.locale].by} ${named.join(TEXT[o.locale].join)}${tail}`
}

/** At most 3 clauses then "and more"; at most 140 characters. */
export function buildSummary(clauses: readonly SummaryClause[], o: SummaryOptions): string {
  if (clauses.length === 0) return ''
  const shown = clauses.slice(0, SUMMARY_MAX_CLAUSES).map((c) => clauseText(c, o))
  if (clauses.length > SUMMARY_MAX_CLAUSES) shown.push(TEXT[o.locale].more)
  let text = shown.join(TEXT[o.locale].join)
  const who = editorsText(o.editors ?? [], o)
  if (who) text = `${text} ${who}`
  const chars = Array.from(text)
  if (chars.length <= SUMMARY_MAX_CHARS) return text
  return `${chars.slice(0, SUMMARY_MAX_CHARS - 1).join('')}…`
}

export interface BannerInput {
  /** Last time the person viewed the page for over 3 seconds; null on a first view. */
  lastViewedAt: number | null
  dismissedAt?: number | null
  /** Counts of changes made after the baseline, from stored version metadata. */
  counts: ChangeCounts & { added?: number; removed?: number }
  headingChanged: boolean
  editorCount: number
  latestChangeAt: number
}

export interface BannerDecision {
  show: boolean
  reason: 'first-view' | 'dismissed' | 'below-threshold' | 'blocks' | 'heading'
}

/** Rules 1, 3, 5 and 8: first view none, 3 blocks or a heading, dismissed until the next change. */
export function shouldShowBanner(i: BannerInput): BannerDecision {
  if (i.lastViewedAt === null) return { show: false, reason: 'first-view' }
  if (i.dismissedAt != null && i.latestChangeAt <= i.dismissedAt)
    return { show: false, reason: 'dismissed' }
  if (i.headingChanged) return { show: true, reason: 'heading' }
  if (i.counts.blocks >= BANNER_MIN_BLOCKS) return { show: true, reason: 'blocks' }
  return { show: false, reason: 'below-threshold' }
}

/** Rule 1: a view counts as a baseline only after 3 seconds. */
export const countsAsView = (visibleMs: number): boolean => visibleMs > BANNER_MIN_VIEW_MS
