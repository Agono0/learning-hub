/**
 * Note templates: the picker model and the insert-template command.
 *
 * A template is a page with `kind: 'template'`. The daily template already
 * works through `pages/daily.ts` (four variables). This module is the general
 * form: any template page can be picked and inserted into the open note at the
 * cursor, and a periodic note starts from the template of its kind.
 *
 * Variables, all written `{{name}}`:
 *   date, weekday, time, title            the four that daily notes use
 *   year, month, monthName, day           parts of the date
 *   quarter, week                         for the date (week follows the week start)
 *   periodKey, periodStart, periodEnd     only inside a periodic note
 *   previous, next                        neighbouring period keys (for links)
 *   cursor                                where the cursor lands, never written out
 * and the formatted forms `{{date:YYYY-MM-DD}}` and `{{time:HH:mm}}`.
 *
 * A name that is not known stays visible as `[name]`, the same rule as the
 * daily template, so the author sees what is missing. Values are inserted as
 * plain text in one pass, so a value containing `{{...}}` is never expanded.
 * Pure: no clock, no locale tables beyond Intl, no storage.
 */
import { isDailyDate, MAX_TEMPLATE_LENGTH } from '../pages/daily'
import { PageError, type Page } from '../pages/types'
import {
  DEFAULT_WEEK_START,
  PERIODIC_TEMPLATE_ROLES,
  parsePeriodKey,
  periodKeyFor,
  periodNeighbours,
  weekdayIndex,
  type PeriodicKind,
  type WeekStart,
} from './periodic'
import { isSystemProperty, propertyKey } from './properties'

/** Every plain variable name a template may use. */
export const NOTE_TEMPLATE_VARIABLES = [
  'date',
  'weekday',
  'time',
  'title',
  'year',
  'month',
  'monthName',
  'day',
  'quarter',
  'week',
  'periodKey',
  'periodStart',
  'periodEnd',
  'previous',
  'next',
  'cursor',
] as const
export type NoteTemplateVariable = (typeof NOTE_TEMPLATE_VARIABLES)[number]

/** Where a template is being used. */
export interface NoteTemplateContext {
  /** The note's local calendar date, `YYYY-MM-DD`. */
  date: string
  /** The moment of insertion, for `{{time}}`. Only its local clock is read. */
  now: Date
  /** BCP 47 tag for weekday and month names. */
  locale?: string
  /** Title of the note receiving the template. */
  title: string
  /** Present inside a periodic note. */
  period?: { kind: PeriodicKind; key: string }
  weekStart?: WeekStart
}

function pad(n: number, w = 2): string {
  return String(n).padStart(w, '0')
}

function intlName(
  locale: string | undefined,
  date: string,
  opts: Intl.DateTimeFormatOptions,
): string {
  const [y, m, d] = date.split('-').map(Number)
  const t = new Date(Date.UTC(2000, m - 1, d))
  t.setUTCFullYear(y)
  try {
    return new Intl.DateTimeFormat(locale ?? 'en', { ...opts, timeZone: 'UTC' }).format(t)
  } catch {
    return new Intl.DateTimeFormat('en', { ...opts, timeZone: 'UTC' }).format(t)
  }
}

/** The plain variable values for one context. Throws on a date that is not real. */
export function noteTemplateValues(ctx: NoteTemplateContext): Record<string, string> {
  if (!isDailyDate(ctx.date)) throw new PageError('invalid_date', 'A date is written YYYY-MM-DD')
  const [y, m, d] = ctx.date.split('-').map(Number)
  const weekStart = ctx.weekStart ?? DEFAULT_WEEK_START
  const values: Record<string, string> = {
    date: ctx.date,
    weekday: intlName(ctx.locale, ctx.date, { weekday: 'long' }),
    time: `${pad(ctx.now.getHours())}:${pad(ctx.now.getMinutes())}`,
    title: ctx.title,
    year: pad(y, 4),
    month: pad(m),
    monthName: intlName(ctx.locale, ctx.date, { month: 'long' }),
    day: pad(d),
    quarter: `Q${Math.floor((m - 1) / 3) + 1}`,
    week: periodKeyFor('weekly', ctx.date, weekStart).split('-W')[1],
  }
  if (ctx.period) {
    const range = parsePeriodKey(ctx.period.kind, ctx.period.key, weekStart)
    if (!range) throw new PageError('invalid_period', 'The period key is not valid')
    const near = periodNeighbours(ctx.period.kind, ctx.period.key, weekStart)
    values.periodKey = ctx.period.key
    values.periodStart = range.start
    values.periodEnd = range.end
    values.previous = near.previous
    values.next = near.next
  }
  return values
}

/**
 * Formats a date and time with a small token set: YYYY, YY, MMMM, MMM, MM, M,
 * DD, D, dddd, ddd, HH, H, mm. Anything else is copied. Text in square
 * brackets is copied as it is (`[Week] W`).
 */
export function formatNoteDate(
  format: string,
  ctx: Pick<NoteTemplateContext, 'date' | 'now' | 'locale'>,
): string {
  if (!isDailyDate(ctx.date)) throw new PageError('invalid_date', 'A date is written YYYY-MM-DD')
  const [y, m, d] = ctx.date.split('-').map(Number)
  const tokens: Record<string, () => string> = {
    YYYY: () => pad(y, 4),
    YY: () => pad(y % 100),
    MMMM: () => intlName(ctx.locale, ctx.date, { month: 'long' }),
    MMM: () => intlName(ctx.locale, ctx.date, { month: 'short' }),
    MM: () => pad(m),
    M: () => String(m),
    dddd: () => intlName(ctx.locale, ctx.date, { weekday: 'long' }),
    ddd: () => intlName(ctx.locale, ctx.date, { weekday: 'short' }),
    DD: () => pad(d),
    D: () => String(d),
    HH: () => pad(ctx.now.getHours()),
    H: () => String(ctx.now.getHours()),
    mm: () => pad(ctx.now.getMinutes()),
  }
  return format.replace(
    /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|dddd|ddd|DD|D|HH|H|mm/g,
    (hit: string, literal: string | undefined) => (literal !== undefined ? literal : tokens[hit]()),
  )
}

const TOKEN = /\{\{\s*([A-Za-z][A-Za-z0-9_-]{0,31})(?::([^{}\n]{1,40}))?\s*\}\}/g

/** The result of filling a template. */
export interface RenderedTemplate {
  /** The text to insert, with the cursor marker removed. */
  text: string
  /** Offset in `text` where the cursor should land, or null when the template has no marker. */
  cursor: number | null
  /** Names that are not variables; they stay in the text as `[name]`. */
  unknown: string[]
}

/** Fills a template. Throws on a template that is too long or not text. */
export function renderNoteTemplate(source: string, ctx: NoteTemplateContext): RenderedTemplate {
  if (typeof source !== 'string' || source.length > MAX_TEMPLATE_LENGTH)
    throw new PageError('invalid_template', 'A template must be text within the size limit')
  const values = noteTemplateValues(ctx)
  const unknown = new Set<string>()
  const MARK = '\u0000'
  const replaced = source
    .split(MARK)
    .join('')
    .replace(TOKEN, (_all, name: string, format?: string) => {
      if (name === 'cursor' && format === undefined) return MARK
      if ((name === 'date' || name === 'time') && format !== undefined)
        return formatNoteDate(format, ctx)
      if (format === undefined && name in values) return values[name]
      // A known name that needs a period but has none (previous, next, ...) stays visible too.
      unknown.add(name)
      return `[${name}]`
    })
  const at = replaced.indexOf(MARK)
  // Only the first marker counts. Any other is dropped.
  const text = replaced.split(MARK).join('')
  return { text, cursor: at === -1 ? null : at, unknown: [...unknown] }
}

/** Names used in a template, split into known variables and unknown ones. */
export function noteTemplateNames(source: string): { known: string[]; unknown: string[] } {
  const known = new Set<string>()
  const unknown = new Set<string>()
  for (const m of source.matchAll(TOKEN)) {
    const ok =
      (m[2] === undefined && (NOTE_TEMPLATE_VARIABLES as readonly string[]).includes(m[1])) ||
      ((m[1] === 'date' || m[1] === 'time') && m[2] !== undefined)
    ;(ok ? known : unknown).add(m[1])
  }
  return { known: [...known], unknown: [...unknown] }
}

// ---------------------------------------------------------------------------
// Picker
// ---------------------------------------------------------------------------

/** One entry of the template picker. */
export interface TemplateChoice {
  id: string
  title: string
  icon: string | null
  /** The periodic kind this template serves, or null for a general template. */
  role: PeriodicKind | 'daily' | null
  /** Variables the template uses, for the preview line. */
  variables: string[]
}

function roleOf(page: Page): TemplateChoice['role'] {
  const role = page.properties.role
  if (role === 'daily-template') return 'daily'
  for (const [kind, name] of Object.entries(PERIODIC_TEMPLATE_ROLES))
    if (role === name) return kind as PeriodicKind
  return null
}

function foldText(s: string): string {
  return s.normalize('NFKC').toLocaleLowerCase('en').replace(/\s+/g, ' ').trim()
}

/**
 * The templates of a workspace for the picker. Live template pages only.
 * With a query, titles that start with it come first, then titles that
 * contain it. With no query the list is alphabetical, general templates
 * before periodic ones, so the common choice is on top.
 */
export function templateChoices(
  pages: Iterable<Page>,
  workspaceId: string,
  query = '',
  bodies: ReadonlyMap<string, string> = new Map(),
): TemplateChoice[] {
  const q = foldText(query)
  const rows: { choice: TemplateChoice; rank: number }[] = []
  for (const p of pages) {
    if (p.workspaceId !== workspaceId || p.kind !== 'template' || p.deletedAt !== null) continue
    const title = foldText(p.title)
    let rank = 2
    if (q) {
      if (title.startsWith(q)) rank = 0
      else if (title.includes(q)) rank = 1
      else continue
    }
    const role = roleOf(p)
    rows.push({
      rank: q ? rank : role === null ? 0 : 1,
      choice: {
        id: p.id,
        title: p.title,
        icon: p.icon,
        role,
        variables: noteTemplateNames(bodies.get(p.id) ?? '').known,
      },
    })
  }
  rows.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.choice.title.localeCompare(b.choice.title) ||
      a.choice.id.localeCompare(b.choice.id),
  )
  return rows.map((r) => r.choice)
}

// ---------------------------------------------------------------------------
// Insert
// ---------------------------------------------------------------------------

/** What the editor needs after an insert. */
export interface InsertResult {
  markdown: string
  /** Offset where the cursor goes. */
  cursor: number
  /** Characters written: the template plus any line breaks added around it. */
  added: number
}

/**
 * Inserts rendered template text into a note at `at` (the cursor, or the end
 * when `at` is null). The template goes on its own lines: a newline is added
 * before it when the cursor is mid line, and after it when text follows on the
 * same line. The cursor lands on the template's `{{cursor}}` marker when it
 * has one, else at the end of the inserted text. `replaceRange` swaps a
 * selection (start, end) for the template instead.
 */
export function insertTemplateText(
  markdown: string,
  rendered: Pick<RenderedTemplate, 'text' | 'cursor'>,
  at: number | null,
  replaceRange?: { start: number; end: number },
): InsertResult {
  const clamp = (n: number) => Math.max(0, Math.min(markdown.length, Math.trunc(n)))
  let start = at === null ? markdown.length : clamp(at)
  let end = start
  if (replaceRange) {
    start = clamp(Math.min(replaceRange.start, replaceRange.end))
    end = clamp(Math.max(replaceRange.start, replaceRange.end))
  }
  const before = markdown.slice(0, start)
  const after = markdown.slice(end)
  const lead = before.length > 0 && !before.endsWith('\n') ? '\n' : ''
  const tail = after.length > 0 && !after.startsWith('\n') ? '\n' : ''
  const body = rendered.text
  const next = before + lead + body + tail + after
  const base = before.length + lead.length
  const cursor = base + (rendered.cursor ?? body.length)
  return { markdown: next, cursor, added: lead.length + body.length + tail.length }
}

/**
 * Properties a template page hands to the note it is inserted into. The
 * template's own `role` and the app's system names never travel. Existing
 * values on the note win (inserting a template must not overwrite what a person
 * wrote), except lists, which are joined without repeats, so `tags` from the
 * template are added to the note's tags.
 */
export function mergeTemplateProperties(
  note: Record<string, unknown>,
  template: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...note }
  for (const [name, value] of Object.entries(template)) {
    if (name === 'role' || isSystemProperty(name)) continue
    const key = propertyKey(name)
    const existing = Object.keys(out).find((n) => propertyKey(n) === key)
    if (!existing) {
      out[name] = value
      continue
    }
    const cur = out[existing]
    if (Array.isArray(cur) && Array.isArray(value)) {
      const seen = new Set(cur.map((v) => String(v)))
      out[existing] = [...cur, ...value.filter((v) => !seen.has(String(v)))]
    } else if ((cur === '' || cur === null || cur === undefined) && value !== undefined) {
      out[existing] = value
    }
  }
  return out
}

/** The weekday number (0 = Sunday) of the context date, for templates that branch on it in the UI. */
export function contextWeekday(ctx: Pick<NoteTemplateContext, 'date'>): number {
  return weekdayIndex(ctx.date)
}
