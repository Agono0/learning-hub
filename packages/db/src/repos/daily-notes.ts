import {
  DAILY_PROPERTY,
  DAILY_TEMPLATE_ROLE,
  DAILY_TEMPLATE_TITLE,
  MAX_TEMPLATE_LENGTH,
  PageError,
  findDailyPage,
  findDailyTemplate,
  renderTemplate,
  requireDailyDate,
  templateVariables,
  type Page,
} from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../client'
import {
  changeStoredPageTree,
  createStoredPage,
  getStoredPage,
  listStoredPages,
  updateStoredPage,
} from './pages'

/**
 * Daily notes over the stored pages of one workspace (bundle 8a). No table of
 * its own: a daily note is a page with `properties.daily`, see core `daily.ts`.
 * Local-first and device-local like the rest of the pages store.
 */
export interface OpenedDaily {
  page: Page
  /** A new page was created from the template (or empty). */
  created: boolean
  /** A trashed note for that date came back instead of a duplicate. */
  restored: boolean
}

/**
 * Opens the note for `date`: returns the live page, restores a trashed one, or
 * creates it from the workspace's daily template. The three outcomes are
 * mutually exclusive, so opening the same day twice never makes two pages.
 */
export function openDailyStoredPage(
  workspaceId: string,
  date: string,
  options: { now?: Date; locale?: string } = {},
  db: LearningHubDB = getDb(),
): OpenedDaily {
  requireDailyDate(date)
  const existing = findDailyPage(listStoredPages(workspaceId, true, db), workspaceId, date)
  if (existing && existing.deletedAt === null)
    return { page: existing, created: false, restored: false }
  if (existing) {
    const { page } = changeStoredPageTree(existing.id, workspaceId, { kind: 'restore' }, db)
    return { page, created: false, restored: true }
  }
  const template = findDailyTemplate(listStoredPages(workspaceId, false, db), workspaceId)
  const body = template ? getStoredPage(template.id, workspaceId, db).markdown : ''
  const markdown = renderTemplate(
    body,
    templateVariables({ date, now: options.now ?? new Date(), locale: options.locale }),
  )
  const page = createStoredPage(
    { workspaceId, title: date, markdown, properties: { [DAILY_PROPERTY]: date } },
    db,
  )
  return { page, created: true, restored: false }
}

/** The template body, or `null` when the workspace has none yet. */
export function getDailyTemplate(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): { pageId: string; markdown: string } | null {
  const page = findDailyTemplate(listStoredPages(workspaceId, false, db), workspaceId)
  return page
    ? { pageId: page.id, markdown: getStoredPage(page.id, workspaceId, db).markdown }
    : null
}

/** Creates the single template page on first save and edits it afterwards. */
export function saveDailyTemplate(
  workspaceId: string,
  markdown: string,
  db: LearningHubDB = getDb(),
): { pageId: string; created: boolean } {
  if (typeof markdown !== 'string' || markdown.length > MAX_TEMPLATE_LENGTH)
    throw new PageError('invalid_template', 'A template must be text within the size limit')
  const current = findDailyTemplate(listStoredPages(workspaceId, false, db), workspaceId)
  if (current) {
    updateStoredPage(current.id, workspaceId, { markdown }, db)
    return { pageId: current.id, created: false }
  }
  const page = createStoredPage(
    {
      workspaceId,
      kind: 'template',
      title: DAILY_TEMPLATE_TITLE,
      markdown,
      properties: { role: DAILY_TEMPLATE_ROLE },
    },
    db,
  )
  return { pageId: page.id, created: true }
}
