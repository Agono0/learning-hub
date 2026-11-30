/**
 * New page rules (spec 04 PGS-122, PGS-870, PGS-871).
 *
 * Where a new page goes and what it is called, in one place: a default parent that falls back to
 * Inbox when it was deleted or cannot be edited, a title template whose tokens are date, time and
 * counter (an unknown token stays text), a numeric suffix instead of a collision error, the localized
 * "Untitled" word when the template is empty, the focus plan, the one-time automatic cards question,
 * and the parent an offline page reconciles to on sync.
 *
 * The route applies these rules server side, so a client that forgets them cannot bypass them.
 */
import { formatNoteDate } from '../note-system/templates'

/** The workspace settings these rules read. Stored as workspace settings rows. */
export const NEW_PAGE_SETTING_KEYS = {
  defaultParent: 'pages.new.default-parent',
  titleTemplate: 'pages.new.title-template',
  defaultTemplate: 'pages.new.default-template',
  autofocusTitle: 'pages.new.autofocus-title',
  autoCards: 'pages.new.auto-cards',
} as const

export interface NewPageSettings {
  defaultParentId: string | null
  /** Date, time and counter tokens only. Empty means the localized Untitled word. */
  titleTemplate: string
  defaultTemplateId: string | null
  autofocusTitle: boolean
  /** Null until the workspace answers the automatic cards question once. */
  autoCards: boolean | null
}

export const DEFAULT_NEW_PAGE_SETTINGS: NewPageSettings = {
  defaultParentId: null,
  titleTemplate: '',
  defaultTemplateId: null,
  autofocusTitle: true,
  autoCards: null,
}

/** Read the rules out of stored workspace settings, falling back per key on anything unusable. */
export function readNewPageSettings(
  rows: readonly { key: string; value: unknown }[],
): NewPageSettings {
  const settings = { ...DEFAULT_NEW_PAGE_SETTINGS }
  for (const row of rows) {
    if (row.key === NEW_PAGE_SETTING_KEYS.defaultParent) {
      if (typeof row.value === 'string' && row.value.length > 0)
        settings.defaultParentId = row.value
      else if (row.value === null) settings.defaultParentId = null
    } else if (row.key === NEW_PAGE_SETTING_KEYS.titleTemplate) {
      if (typeof row.value === 'string') settings.titleTemplate = row.value.slice(0, 200)
    } else if (row.key === NEW_PAGE_SETTING_KEYS.defaultTemplate) {
      if (typeof row.value === 'string' && row.value.length > 0)
        settings.defaultTemplateId = row.value
      else if (row.value === null) settings.defaultTemplateId = null
    } else if (row.key === NEW_PAGE_SETTING_KEYS.autofocusTitle) {
      if (typeof row.value === 'boolean') settings.autofocusTitle = row.value
    } else if (row.key === NEW_PAGE_SETTING_KEYS.autoCards) {
      if (typeof row.value === 'boolean') settings.autoCards = row.value
    }
  }
  return settings
}

/** Why a parent was not the one the settings named. */
export type ParentFallback = 'deleted' | 'not-editable' | null

export interface ParentChoice {
  parentId: string | null
  /** Set when the settings named a parent that could not be used. */
  fallback: ParentFallback
  /** The Inbox page this workspace falls back to, when it has one. */
  inboxId: string | null
}

/**
 * The parent a new page gets. A parent the caller names always wins (a page menu child belongs to
 * that page); otherwise the workspace default; otherwise Inbox; otherwise the root. A default parent
 * that was deleted, or that the user cannot edit, falls back to Inbox and says why.
 */
export function resolveNewPageParent(input: {
  requestedParentId?: string | null
  settings: NewPageSettings
  /** Pages that exist and are not trashed. */
  liveIds: ReadonlySet<string>
  /** Pages this user can edit. */
  editableIds: ReadonlySet<string>
  inboxId: string | null
}): ParentChoice {
  const inboxId = input.inboxId && input.liveIds.has(input.inboxId) ? input.inboxId : null
  if (input.requestedParentId) {
    const usable =
      input.liveIds.has(input.requestedParentId) && input.editableIds.has(input.requestedParentId)
    return {
      parentId: usable ? input.requestedParentId : null,
      fallback: usable ? null : 'deleted',
      inboxId,
    }
  }
  const wanted = input.settings.defaultParentId
  if (!wanted) return { parentId: inboxId, fallback: null, inboxId }
  if (!input.liveIds.has(wanted)) return { parentId: inboxId, fallback: 'deleted', inboxId }
  if (!input.editableIds.has(wanted))
    return { parentId: inboxId, fallback: 'not-editable', inboxId }
  return { parentId: wanted, fallback: null, inboxId }
}

/** How a date token writes its digits. */
export type Numerals = 'latn' | 'arab'
/** The calendars a date token can be written in. */
export type TitleCalendar = 'gregory' | 'islamic'

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

/** Rewrite ASCII digits as Arabic-Indic ones, for a title in a workspace that writes them so. */
export function arabicDigits(text: string): string {
  return text.replace(/[0-9]/g, (digit) => ARABIC_DIGITS[Number(digit)]!)
}

/** `YYYY-MM-DD` in the requested calendar, so a Hijri workspace sees a Hijri date. */
export function calendarDate(
  now: number,
  calendar: TitleCalendar,
  locale: string,
  timeZone?: string,
): string {
  const parts = new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en-CA', {
    calendar: calendar === 'islamic' ? 'islamic-umalqura' : 'gregory',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(timeZone ? { timeZone } : {}),
    numberingSystem: 'latn',
  }).formatToParts(new Date(now))
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${get('year').padStart(4, '0')}-${get('month')}-${get('day')}`
}

const TITLE_TOKEN = /\{\{\s*([A-Za-z][A-Za-z0-9_-]{0,31})(?::([^{}\n]{1,40}))?\s*\}\}/g

export interface TitleContext {
  now: number
  /** BCP 47 tag, so a weekday or month name reads in the interface language. */
  locale: string
  calendar?: TitleCalendar
  numerals?: Numerals
  timeZone?: string
  /** The counter a `{{counter}}` token writes. Defaults to 1. */
  counter?: number
  /** The localized word for a page with no title. */
  untitled: string
  /** Titles already used in the workspace, compared case-insensitively. */
  taken?: Iterable<string>
}

/**
 * The title of a new page: the template with its date, time and counter tokens filled, a numeric
 * suffix when the result is already used, and the localized Untitled word when the template is
 * empty. A token this build does not know stays in the title as it was written, so an old template
 * never loses text.
 */
export function titleFromTemplate(template: string, ctx: TitleContext): string {
  const numerals = ctx.numerals ?? 'latn'
  const localDate = new Date(ctx.now)
  const pad = (n: number) => String(n).padStart(2, '0')
  const dateValue = calendarDate(ctx.now, ctx.calendar ?? 'gregory', ctx.locale, ctx.timeZone)
  const filled = template.replace(TITLE_TOKEN, (token, name: string, format?: string) => {
    if (name === 'date' || name === 'time') {
      if (format !== undefined) {
        const date = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
          ? dateValue
          : calendarDate(ctx.now, 'gregory', 'en-CA', ctx.timeZone)
        return formatNoteDate(format, { date, now: localDate, locale: ctx.locale })
      }
      return name === 'date'
        ? dateValue
        : `${pad(localDate.getHours())}:${pad(localDate.getMinutes())}`
    }
    if (name === 'counter') return String(ctx.counter ?? 1)
    return token
  })
  const base = filled.trim().length > 0 ? filled.trim() : ctx.untitled
  const taken = new Set<string>()
  for (const title of ctx.taken ?? []) taken.add(title.trim().toLowerCase())
  let title = base
  let n = 2
  while (taken.has(title.toLowerCase())) title = `${base} ${n++}`
  return numerals === 'arab' ? arabicDigits(title) : title
}

/** Where the caret goes when the page opens (PGS-122 rule 4). */
export function newPageFocus(autofocusTitle: boolean): {
  focus: 'title' | 'body'
  selectAll: boolean
} {
  return autofocusTitle ? { focus: 'title', selectAll: true } : { focus: 'body', selectAll: false }
}

/** What happens about a default template that would create cards (PGS-122 rule 6). */
export function autoCardsDecision(
  settings: NewPageSettings,
  template: { hasLearningBlocks: boolean } | null,
): 'ask' | 'auto' | 'skip' {
  if (!template || !template.hasLearningBlocks) return 'skip'
  if (settings.autoCards === null) return 'ask'
  return settings.autoCards ? 'auto' : 'skip'
}

/** Where an offline-created page belongs once the sync says what happened to its parent. */
export function reconcileOfflineParent(input: {
  localParentId: string | null
  /** The parent the other device left the page under, or null when it has none. */
  remoteParentId: string | null
  remoteDeleted: boolean
  inboxId: string | null
}): { parentId: string | null; notice: 'moved' | 'inbox' | null } {
  if (input.remoteDeleted) return { parentId: input.inboxId, notice: 'inbox' }
  if (input.remoteParentId !== input.localParentId) {
    return { parentId: input.remoteParentId, notice: 'moved' }
  }
  return { parentId: input.localParentId, notice: null }
}

/** Everything the creation needs, decided before the one write. */
export interface NewPagePlan {
  parentId: string | null
  parentFallback: ParentFallback
  title: string
  focus: 'title' | 'body'
  selectAll: boolean
  templateId: string | null
  autoCards: 'ask' | 'auto' | 'skip'
}

/**
 * The plan for one new page. One function, so the palette, the tree, the sidebar and a slash command
 * cannot diverge (PGS-122 rule 5).
 */
export function planNewPage(input: {
  requestedParentId?: string | null
  requestedTitle?: string
  settings: NewPageSettings
  liveIds: ReadonlySet<string>
  editableIds: ReadonlySet<string>
  inboxId: string | null
  takenTitles: Iterable<string>
  untitled: string
  now: number
  locale: string
  calendar?: TitleCalendar
  numerals?: Numerals
  timeZone?: string
  /** The default template, when the settings name one that still exists. */
  template?: { id: string; hasLearningBlocks: boolean } | null
}): NewPagePlan {
  const parent = resolveNewPageParent(input)
  const template = input.settings.defaultTemplateId ? (input.template ?? null) : null
  const title =
    input.requestedTitle && input.requestedTitle.trim().length > 0
      ? input.requestedTitle.trim()
      : titleFromTemplate(input.settings.titleTemplate, {
          now: input.now,
          locale: input.locale,
          calendar: input.calendar,
          numerals: input.numerals,
          timeZone: input.timeZone,
          untitled: input.untitled,
          taken: input.takenTitles,
        })
  const focus = newPageFocus(input.settings.autofocusTitle)
  return {
    parentId: parent.parentId,
    parentFallback: parent.fallback,
    title,
    focus: focus.focus,
    selectAll: focus.selectAll,
    templateId: template?.id ?? null,
    autoCards: autoCardsDecision(input.settings, template),
  }
}
