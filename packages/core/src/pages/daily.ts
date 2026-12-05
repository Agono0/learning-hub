import { PageError, type Page } from './types'

/**
 * Daily notes (bundle 8a). A daily note is an ordinary `doc` page whose
 * `properties.daily` holds a local calendar date `YYYY-MM-DD`. No table or
 * migration is involved: identity lives in the page record, so trash, restore,
 * links and search behave like every other page.
 *
 * The date is the device-local calendar day the caller supplies. This module
 * never reads the clock or the time zone by itself, so every function is
 * deterministic and testable.
 */
export const DAILY_PROPERTY = 'daily'
/** `properties.role` of the single page that supplies the daily template body. */
export const DAILY_TEMPLATE_ROLE = 'daily-template'
export const DAILY_TEMPLATE_TITLE = 'Daily template'
/** Template and rendered output are bounded like any other page body. */
export const MAX_TEMPLATE_LENGTH = 500_000

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** True only for a real calendar date in the proleptic Gregorian calendar. */
export function isDailyDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const m = DATE.exec(value)
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (y < 1 || mo < 1 || mo > 12 || d < 1) return false
  const probe = new Date(Date.UTC(2000, mo - 1, d))
  probe.setUTCFullYear(y)
  return probe.getUTCMonth() === mo - 1 && probe.getUTCDate() === d
}
export function requireDailyDate(value: unknown): asserts value is string {
  if (!isDailyDate(value))
    throw new PageError('invalid_date', 'A daily note needs a real date as YYYY-MM-DD')
}

/** The local calendar day of `now`, from the runtime's own time zone. */
export function localDateKey(now: Date): string {
  const p = (n: number, w: number) => String(n).padStart(w, '0')
  return `${p(now.getFullYear(), 4)}-${p(now.getMonth() + 1, 2)}-${p(now.getDate(), 2)}`
}

/** The four template variables. Nothing else is expanded. */
export interface TemplateVariables {
  /** `YYYY-MM-DD` of the note. */
  date: string
  /** Long weekday name of `date` in the requested locale. */
  weekday: string
  /** Local wall-clock time as 24-hour `HH:mm`, taken from the caller's `now`. */
  time: string
  /** Title the page is created with. */
  title: string
}
export const TEMPLATE_VARIABLE_NAMES = ['date', 'weekday', 'time', 'title'] as const

/**
 * Builds the variables for one daily note. `date` may differ from today (a
 * note opened for another day), while `time` is always the moment of opening.
 * The weekday is computed from the date itself so it stays right across zones.
 */
export function templateVariables(input: {
  date: string
  now: Date
  locale?: string
  title?: string
}): TemplateVariables {
  requireDailyDate(input.date)
  const [y, m, d] = input.date.split('-').map(Number)
  const day = new Date(Date.UTC(2000, m - 1, d))
  day.setUTCFullYear(y)
  let weekday: string
  try {
    weekday = new Intl.DateTimeFormat(input.locale ?? 'en', {
      weekday: 'long',
      timeZone: 'UTC',
    }).format(day)
  } catch {
    weekday = new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(day)
  }
  const p = (n: number) => String(n).padStart(2, '0')
  return {
    date: input.date,
    weekday,
    time: `${p(input.now.getHours())}:${p(input.now.getMinutes())}`,
    title: input.title ?? input.date,
  }
}

const TOKEN = /\{\{\s*([A-Za-z][A-Za-z0-9_-]{0,31})\s*\}\}/g

/**
 * Replaces `{{date}}`, `{{weekday}}`, `{{time}}` and `{{title}}`. An unknown
 * name is left visible as `[name]` so the author sees what is missing, the same
 * rule the template-variable spec gives for unfilled variables (PGS-123).
 * Values are inserted as plain text in a single pass: a value that itself
 * contains `{{...}}` is not expanded again.
 */
export function renderTemplate(source: string, vars: TemplateVariables): string {
  if (typeof source !== 'string' || source.length > MAX_TEMPLATE_LENGTH)
    throw new PageError('invalid_template', 'A template must be text within the size limit')
  const known = vars as unknown as Record<string, string>
  return source.replace(TOKEN, (_all, name: string) =>
    (TEMPLATE_VARIABLE_NAMES as readonly string[]).includes(name) ? known[name] : `[${name}]`,
  )
}

/** Names used in a template, without duplicates, in order of first use. */
export function templateNames(source: string): { known: string[]; unknown: string[] } {
  const known = new Set<string>(),
    unknown = new Set<string>()
  for (const m of source.matchAll(TOKEN))
    ((TEMPLATE_VARIABLE_NAMES as readonly string[]).includes(m[1]) ? known : unknown).add(m[1])
  return { known: [...known], unknown: [...unknown] }
}

function dailyOf(page: Page): string | null {
  const v = page.properties[DAILY_PROPERTY]
  return page.kind === 'doc' && isDailyDate(v) ? v : null
}

/**
 * The daily page for `date` in one workspace. A live page wins. Otherwise the
 * most recently trashed one is returned so opening the day restores it instead
 * of creating a second note. Ties resolve by oldest creation, then id, so the
 * answer never depends on map order.
 */
export function findDailyPage(
  pages: Iterable<Page>,
  workspaceId: string,
  date: string,
): Page | null {
  requireDailyDate(date)
  const live: Page[] = [],
    trashed: Page[] = []
  for (const p of pages)
    if (p.workspaceId === workspaceId && dailyOf(p) === date)
      (p.deletedAt === null ? live : trashed).push(p)
  const byAge = (a: Page, b: Page) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)
  if (live.length) return live.sort(byAge)[0]
  return trashed.sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0) || byAge(a, b))[0] ?? null
}

/** The live template page of a workspace, if any. */
export function findDailyTemplate(pages: Iterable<Page>, workspaceId: string): Page | null {
  const found = [...pages]
    .filter(
      (p) =>
        p.workspaceId === workspaceId &&
        p.kind === 'template' &&
        p.deletedAt === null &&
        p.properties.role === DAILY_TEMPLATE_ROLE,
    )
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
  return found[0] ?? null
}

/** Daily pages of a month, oldest first, for a month list in the UI. */
export function dailyPagesInMonth(
  pages: Iterable<Page>,
  workspaceId: string,
  month: string,
): Page[] {
  if (!/^\d{4}-\d{2}$/.test(month))
    throw new PageError('invalid_date', 'A month is written YYYY-MM')
  return [...pages]
    .filter((p) => p.workspaceId === workspaceId && p.deletedAt === null)
    .filter((p) => dailyOf(p)?.startsWith(month + '-'))
    .sort((a, b) => dailyOf(a)!.localeCompare(dailyOf(b)!))
}
