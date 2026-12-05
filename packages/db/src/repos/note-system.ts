import { and, eq, inArray, isNull } from 'drizzle-orm'
import { MAX_TEMPLATE_LENGTH, PageError, type Page } from '@learning-hub/core/pages/index'
import {
  DEFAULT_WEEK_START,
  PERIODIC_TEMPLATE_ROLES,
  buildTagTree,
  cleanPropertyName,
  findPeriodicPage,
  findPeriodicTemplate,
  isPeriodicKind,
  isPropertyType,
  isValidTag,
  isWeekStart,
  listPeriodicPages,
  noteTemplateNames,
  normalizeTag,
  pagesWithTag,
  parseNoteQuery,
  periodProperties,
  periodTitle,
  propertyKey,
  propertyUsage,
  renameTagInProperty,
  renameTagInText,
  renderNoteTemplate,
  requirePeriodKey,
  searchNotes,
  templateChoices,
  type NoteHit,
  type PeriodicKind,
  type PropertyDef,
  type PropertyType,
  type PropertyUsage,
  type RenderedTemplate,
  type SearchableNote,
  type TagIndexRow,
  type TagNode,
  type TemplateChoice,
  type WeekStart,
} from '@learning-hub/core/note-system/index'
import { getDb, type LearningHubDB } from '../client'
import { noteSystemSettings, notePropertyDefs, noteTagIndex, workspacePages } from '../schema'
import { withTransaction } from '../transaction'
import { pageMarkdown, reindexPageTags } from './note-tag-index'
import { pageSearchText } from './attachment-text'
import { assertStoredWorkspace } from './workspaces'
import {
  changeStoredPageTree,
  createStoredPage,
  getStoredPage,
  listStoredPages,
  updateStoredPage,
} from './pages'

export { reindexPageTags }

/**
 * The note system over stored pages (notes bundle C): tags with a derived index, declared property
 * types, template rendering and periodic notes. Every function is workspace scoped and local, like
 * the pages store. The page body and `properties` stay the truth; the tag index can always be
 * rebuilt from them.
 */

/** The most pages a search or a full tag rebuild reads in one call. */
export const NOTE_SCAN_LIMIT = 3000

// ---------------------------------------------------------------------------
// Tag index
// ---------------------------------------------------------------------------

/** Rebuilds every page of a workspace and records when. Safe to run at any time. */
export function rebuildWorkspaceTags(workspaceId: string, db: LearningHubDB = getDb()): number {
  assertStoredWorkspace(workspaceId, db)
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const pages = handle
      .select({ id: workspacePages.id })
      .from(workspacePages)
      .where(and(eq(workspacePages.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
      .limit(NOTE_SCAN_LIMIT)
      .all()
    let total = 0
    for (const p of pages) total += reindexPageTags(handle, workspaceId, p.id)
    const now = Date.now()
    handle
      .insert(noteSystemSettings)
      .values({ workspaceId, weekStart: DEFAULT_WEEK_START, tagsIndexedAt: now, updatedAt: now })
      .onConflictDoUpdate({
        target: noteSystemSettings.workspaceId,
        set: { tagsIndexedAt: now, updatedAt: now },
      })
      .run()
    return total
  }, db)
}

/** Builds the index once for pages that existed before it did. */
export function ensureWorkspaceTags(workspaceId: string, db: LearningHubDB = getDb()): void {
  assertStoredWorkspace(workspaceId, db)
  const row = db
    .select()
    .from(noteSystemSettings)
    .where(eq(noteSystemSettings.workspaceId, workspaceId))
    .get()
  if (!row || row.tagsIndexedAt === null) rebuildWorkspaceTags(workspaceId, db)
}

function liveTagRows(workspaceId: string, db: LearningHubDB): TagIndexRow[] {
  return db
    .select({
      pageId: noteTagIndex.pageId,
      key: noteTagIndex.tag,
      label: noteTagIndex.label,
      count: noteTagIndex.uses,
    })
    .from(noteTagIndex)
    .innerJoin(workspacePages, eq(workspacePages.id, noteTagIndex.pageId))
    .where(and(eq(noteTagIndex.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
    .all()
}

/** The tag tree for the tag pane: live pages only. */
export function listTagTree(workspaceId: string, db: LearningHubDB = getDb()): TagNode[] {
  ensureWorkspaceTags(workspaceId, db)
  return buildTagTree(liveTagRows(workspaceId, db))
}

/** A page row for tag and search lists. */
export interface NotePageRef {
  id: string
  title: string
  icon: string | null
  updatedAt: number
}

/** Pages carrying a tag, newest first. Nested tags count unless `includeNested` is false. */
export function listPagesByTag(
  workspaceId: string,
  tag: string,
  opts: { includeNested?: boolean; limit?: number } = {},
  db: LearningHubDB = getDb(),
): NotePageRef[] {
  ensureWorkspaceTags(workspaceId, db)
  if (!normalizeTag(tag)) throw new PageError('invalid_tag', 'A tag needs a name')
  const ids = pagesWithTag(liveTagRows(workspaceId, db), tag, { includeNested: opts.includeNested })
  if (ids.length === 0) return []
  return db
    .select({
      id: workspacePages.id,
      title: workspacePages.title,
      icon: workspacePages.icon,
      updatedAt: workspacePages.updatedAt,
    })
    .from(workspacePages)
    .where(and(eq(workspacePages.workspaceId, workspaceId), inArray(workspacePages.id, ids)))
    .all()
    .sort((a, b) => b.updatedAt - a.updatedAt || a.title.localeCompare(b.title))
    .slice(0, Math.max(0, opts.limit ?? 200))
}

/** What a tag rename did. */
export interface TagRenameResult {
  /** Pages whose text or `tags` property changed. */
  pages: number
  /** Tags changed in those pages (inline uses plus property entries). */
  tags: number
  /** Pages that carry the tag but are locked, so they were left as they are. */
  locked: number
}

/** Most pages one rename rewrites; the tag pane asks again if more remain. */
export const TAG_RENAME_LIMIT = 500

/**
 * Renames a tag, and the tags below it, in every live page of the workspace: `#a/b` in the text
 * and the `tags` property. Renaming onto an existing tag merges the two. Every page goes through
 * the normal page write, so history, links and the tag index follow, and one failing page never
 * leaves a half done rename: the whole rename is one transaction. Locked pages are skipped and
 * counted. The new name must be a valid tag and differ from the old one.
 */
export function renameWorkspaceTag(
  workspaceId: string,
  from: string,
  to: string,
  db: LearningHubDB = getDb(),
): TagRenameResult {
  const f = normalizeTag(from)
  const t = to.replace(/^#+/, '').trim()
  if (!f) throw new PageError('invalid_tag', 'A tag needs a name')
  if (!isValidTag(t)) throw new PageError('invalid_tag', 'The new tag name is not valid')
  if (normalizeTag(t) === f) throw new PageError('invalid_tag', 'The new name is the same tag')
  const refs = listPagesByTag(workspaceId, f, { includeNested: true, limit: TAG_RENAME_LIMIT }, db)
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const result: TagRenameResult = { pages: 0, tags: 0, locked: 0 }
    for (const ref of refs) {
      const { page } = getStoredPage(ref.id, workspaceId, handle)
      if (page.locked) {
        result.locked += 1
        continue
      }
      const text = renameTagInText(pageMarkdown(handle, page.id), f, t)
      const prop = renameTagInProperty(page.properties.tags, f, t)
      if (text.changed + prop.changed === 0) continue
      updateStoredPage(
        page.id,
        workspaceId,
        {
          ...(text.changed ? { markdown: text.text } : {}),
          ...(prop.changed ? { properties: { ...page.properties, tags: prop.value } } : {}),
        },
        handle,
      )
      result.pages += 1
      result.tags += text.changed + prop.changed
    }
    return result
  }, db)
}

// ---------------------------------------------------------------------------
// Property definitions and usage
// ---------------------------------------------------------------------------

/** The declared property types of a workspace, by name. */
export function listPropertyDefs(workspaceId: string, db: LearningHubDB = getDb()): PropertyDef[] {
  assertStoredWorkspace(workspaceId, db)
  return db
    .select()
    .from(notePropertyDefs)
    .where(eq(notePropertyDefs.workspaceId, workspaceId))
    .all()
    .map((r) => ({ name: r.name, type: r.type as PropertyType }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** Declares or changes the type of a property name. Existing values are not rewritten. */
export function setPropertyDef(
  workspaceId: string,
  rawName: string,
  type: string,
  db: LearningHubDB = getDb(),
): PropertyDef {
  assertStoredWorkspace(workspaceId, db)
  const name = cleanPropertyName(rawName)
  if (!name.ok) throw new PageError('invalid_property', `Property name refused: ${name.problem}`)
  if (!isPropertyType(type)) throw new PageError('invalid_property', 'Unknown property type')
  const now = Date.now()
  db.insert(notePropertyDefs)
    .values({
      workspaceId,
      nameKey: propertyKey(name.value),
      name: name.value,
      type,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [notePropertyDefs.workspaceId, notePropertyDefs.nameKey],
      set: { name: name.value, type, updatedAt: now },
    })
    .run()
  return { name: name.value, type }
}

/** Removes a declaration. The values stay on the pages and are typed by their shape again. */
export function deletePropertyDef(
  workspaceId: string,
  rawName: string,
  db: LearningHubDB = getDb(),
): boolean {
  assertStoredWorkspace(workspaceId, db)
  const key = propertyKey(rawName)
  const had = db
    .select()
    .from(notePropertyDefs)
    .where(and(eq(notePropertyDefs.workspaceId, workspaceId), eq(notePropertyDefs.nameKey, key)))
    .get()
  if (!had) return false
  db.delete(notePropertyDefs)
    .where(and(eq(notePropertyDefs.workspaceId, workspaceId), eq(notePropertyDefs.nameKey, key)))
    .run()
  return true
}

/** Which property names the workspace's live pages use, how often, and as which types. */
export function listPropertyUsage(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): PropertyUsage[] {
  const defs = listPropertyDefs(workspaceId, db)
  const pages = listStoredPages(workspaceId, false, db)
    .filter((p) => p.kind === 'doc' || p.kind === 'row')
    .slice(0, NOTE_SCAN_LIMIT)
  return propertyUsage(
    pages.map((p) => p.properties),
    defs,
  )
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

/**
 * Searches the live doc pages of a workspace with the combined query language (words, `#tag`,
 * `[property:value]`, `title:`, phrases, `-` to leave out). Bodies are only read when a word or
 * phrase term needs them, so tag and property searches stay cheap on large workspaces.
 *
 * The text searched is the page body plus the text inside the files it embeds (see
 * `pageSearchText`), so a word in an attached handout finds the page that carries it.
 */
export function searchStoredNotes(
  workspaceId: string,
  query: string,
  opts: { limit?: number } = {},
  db: LearningHubDB = getDb(),
): { hits: NoteHit[]; truncated: boolean } {
  ensureWorkspaceTags(workspaceId, db)
  const parsed = parseNoteQuery(query)
  const defs = listPropertyDefs(workspaceId, db)
  const needsText = parsed.terms.some((t) => t.kind === 'word' || t.kind === 'phrase')
  const pages = listStoredPages(workspaceId, false, db)
    .filter((p) => p.kind === 'doc')
    .sort((a, b) => b.updatedAt - a.updatedAt)
  const scanned = pages.slice(0, NOTE_SCAN_LIMIT)
  const tagsByPage = new Map<string, string[]>()
  for (const row of liveTagRows(workspaceId, db)) {
    const list = tagsByPage.get(row.pageId)
    if (list) list.push(row.key)
    else tagsByPage.set(row.pageId, [row.key])
  }
  const notes: SearchableNote[] = scanned.map((p) => ({
    id: p.id,
    title: p.title,
    text: needsText ? pageSearchText({ pageId: p.id, workspaceId, db }) : '',
    properties: p.properties,
    updatedAt: p.updatedAt,
    tags: tagsByPage.get(p.id) ?? [],
  }))
  return {
    hits: searchNotes(notes, parsed, defs, opts.limit ?? 100),
    truncated: pages.length > scanned.length || parsed.truncated,
  }
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

/** One template for the picker, with the body size for a preview hint. */
export interface StoredTemplateChoice extends TemplateChoice {
  chars: number
}

/** Template pages of a workspace for the picker, optionally filtered by a title query. */
export function listStoredTemplates(
  workspaceId: string,
  query = '',
  db: LearningHubDB = getDb(),
): StoredTemplateChoice[] {
  const pages = listStoredPages(workspaceId, false, db).filter((p) => p.kind === 'template')
  const bodies = new Map<string, string>()
  for (const p of pages.slice(0, 200)) bodies.set(p.id, pageMarkdown(db, p.id))
  return templateChoices(pages, workspaceId, query, bodies).map((c) => ({
    ...c,
    chars: bodies.get(c.id)?.length ?? 0,
  }))
}

/** Creates a general template page, or edits one. Role templates have their own save paths. */
export function saveStoredTemplate(
  workspaceId: string,
  input: { id?: string; title: string; markdown: string; properties?: Record<string, unknown> },
  db: LearningHubDB = getDb(),
): { pageId: string; created: boolean } {
  if (typeof input.markdown !== 'string' || input.markdown.length > MAX_TEMPLATE_LENGTH)
    throw new PageError('invalid_template', 'A template must be text within the size limit')
  const title = input.title.trim()
  if (!title) throw new PageError('invalid_template', 'A template needs a title')
  if (input.id) {
    const existing = getStoredPage(input.id, workspaceId, db)
    if (existing.page.kind !== 'template')
      throw new PageError('invalid_template', 'That page is not a template')
    updateStoredPage(
      input.id,
      workspaceId,
      {
        title,
        markdown: input.markdown,
        ...(input.properties ? { properties: input.properties } : {}),
      },
      db,
    )
    return { pageId: input.id, created: false }
  }
  const page = createStoredPage(
    {
      workspaceId,
      kind: 'template',
      title,
      markdown: input.markdown,
      properties: input.properties ?? {},
    },
    db,
  )
  return { pageId: page.id, created: true }
}

/** A template filled in for a note, ready for the editor to insert. */
export interface RenderedStoredTemplate extends RenderedTemplate {
  templateId: string
  /** Properties the template hands to the note (see core `mergeTemplateProperties`). */
  properties: Record<string, unknown>
}

/**
 * Fills a template page for a note. The caller supplies the note's local date and clock, so the
 * server never guesses the user's time zone.
 */
export function renderStoredTemplate(
  workspaceId: string,
  templateId: string,
  ctx: { date: string; now: Date; locale?: string; title: string; weekStart?: WeekStart },
  db: LearningHubDB = getDb(),
): RenderedStoredTemplate {
  const found = getStoredPage(templateId, workspaceId, db)
  if (found.page.kind !== 'template' || found.page.deletedAt !== null)
    throw new PageError('not_found', 'Template not found')
  const rendered = renderNoteTemplate(found.markdown, {
    date: ctx.date,
    now: ctx.now,
    locale: ctx.locale,
    title: ctx.title,
    weekStart: ctx.weekStart ?? getWeekStart(workspaceId, db),
  })
  return { ...rendered, templateId: found.page.id, properties: found.page.properties }
}

// ---------------------------------------------------------------------------
// Periodic notes
// ---------------------------------------------------------------------------

/** The weekday a week starts on in this workspace (Monday until set). */
export function getWeekStart(workspaceId: string, db: LearningHubDB = getDb()): WeekStart {
  assertStoredWorkspace(workspaceId, db)
  const row = db
    .select()
    .from(noteSystemSettings)
    .where(eq(noteSystemSettings.workspaceId, workspaceId))
    .get()
  return row && isWeekStart(row.weekStart) ? row.weekStart : DEFAULT_WEEK_START
}

/** Sets the week start. Existing weekly notes keep their keys and are not renamed. */
export function setWeekStart(
  workspaceId: string,
  weekStart: string,
  db: LearningHubDB = getDb(),
): WeekStart {
  assertStoredWorkspace(workspaceId, db)
  if (!isWeekStart(weekStart)) throw new PageError('invalid_week_start', 'Unknown week start')
  const now = Date.now()
  db.insert(noteSystemSettings)
    .values({ workspaceId, weekStart, tagsIndexedAt: null, updatedAt: now })
    .onConflictDoUpdate({
      target: noteSystemSettings.workspaceId,
      set: { weekStart, updatedAt: now },
    })
    .run()
  return weekStart
}

/** What opening a periodic note did. The three outcomes exclude each other. */
export interface OpenedPeriodic {
  page: Page
  created: boolean
  restored: boolean
  kind: PeriodicKind
  key: string
}

/**
 * Opens the note for a period: the live page, a restored trashed one, or a new page made from
 * the template of that kind (or empty). Opening the same period twice never makes two pages.
 */
export function openPeriodicStoredPage(
  workspaceId: string,
  kind: string,
  key: string,
  options: { now?: Date; locale?: string; date?: string } = {},
  db: LearningHubDB = getDb(),
): OpenedPeriodic {
  if (!isPeriodicKind(kind)) throw new PageError('invalid_period', 'Unknown periodic note kind')
  const weekStart = getWeekStart(workspaceId, db)
  const range = requirePeriodKey(kind, key, weekStart)
  const pages = listStoredPages(workspaceId, true, db)
  const existing = findPeriodicPage(pages, workspaceId, kind, key)
  if (existing && existing.deletedAt === null)
    return { page: existing, created: false, restored: false, kind, key }
  if (existing) {
    // Reuse the tree restore the daily note uses, through the stored page API.
    const { page } = changeStoredPageTree(existing.id, workspaceId, { kind: 'restore' }, db)
    return { page, created: false, restored: true, kind, key }
  }
  const template = findPeriodicTemplate(pages, workspaceId, kind)
  const body = template ? getStoredPage(template.id, workspaceId, db).markdown : ''
  const markdown = renderNoteTemplate(body, {
    date:
      options.date && options.date >= range.start && options.date <= range.end
        ? options.date
        : range.start,
    now: options.now ?? new Date(),
    locale: options.locale,
    title: periodTitle(kind, key),
    period: { kind, key },
    weekStart,
  }).text
  const page = createStoredPage(
    {
      workspaceId,
      title: periodTitle(kind, key),
      markdown,
      properties: periodProperties(kind, key, weekStart),
    },
    db,
  )
  return { page, created: true, restored: false, kind, key }
}

/** Saves the template body for one periodic kind (creates the page on first save). */
export function savePeriodicTemplate(
  workspaceId: string,
  kind: string,
  markdown: string,
  db: LearningHubDB = getDb(),
): { pageId: string; created: boolean } {
  if (!isPeriodicKind(kind)) throw new PageError('invalid_period', 'Unknown periodic note kind')
  if (typeof markdown !== 'string' || markdown.length > MAX_TEMPLATE_LENGTH)
    throw new PageError('invalid_template', 'A template must be text within the size limit')
  const current = findPeriodicTemplate(listStoredPages(workspaceId, false, db), workspaceId, kind)
  if (current) {
    updateStoredPage(current.id, workspaceId, { markdown }, db)
    return { pageId: current.id, created: false }
  }
  const page = createStoredPage(
    {
      workspaceId,
      kind: 'template',
      title: `${kind[0].toUpperCase()}${kind.slice(1)} template`,
      markdown,
      properties: { role: PERIODIC_TEMPLATE_ROLES[kind] },
    },
    db,
  )
  return { pageId: page.id, created: true }
}

/** The template body of one periodic kind, or null when the workspace has none. */
export function getPeriodicTemplate(
  workspaceId: string,
  kind: string,
  db: LearningHubDB = getDb(),
): { pageId: string; markdown: string; variables: string[] } | null {
  if (!isPeriodicKind(kind)) throw new PageError('invalid_period', 'Unknown periodic note kind')
  const page = findPeriodicTemplate(listStoredPages(workspaceId, false, db), workspaceId, kind)
  if (!page) return null
  const markdown = getStoredPage(page.id, workspaceId, db).markdown
  return { pageId: page.id, markdown, variables: noteTemplateNames(markdown).known }
}

/** The live periodic notes of one kind, newest period first. */
export function listPeriodicStoredPages(
  workspaceId: string,
  kind: string,
  limit = 60,
  db: LearningHubDB = getDb(),
): Page[] {
  if (!isPeriodicKind(kind)) throw new PageError('invalid_period', 'Unknown periodic note kind')
  return listPeriodicPages(listStoredPages(workspaceId, false, db), workspaceId, kind, limit)
}
