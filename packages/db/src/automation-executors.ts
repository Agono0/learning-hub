/**
 * The actions a rule can carry out on stored data (spec 14.5, AUA-001/AUA-002), as an
 * `ActionExecutor`.
 *
 * Every executor gets the rule's workspace and owner from the engine. Every write here lands
 * in the local workspace and its single study store; any other workspace id is refused with
 * `workspace_not_supported` (see pageWorkspaceFor). Failures carry an HTTP-like status so core
 * classifies them: a 4xx is the rule's own fault (a wrong page id, a value the database
 * refuses, a locked page) and is NOT retried; a 5xx is.
 *
 * - `add_tag`: adds a tag to a page's `tags` property through the normal page write, so
 *   history, links and the tag index follow. Already tagged is a success (idempotent, so a
 *   retried run never double-tags). A locked page is refused, as it is for a person.
 * - `create_page`: creates a page, under a named parent when the rule gives one. The parent
 *   is read first, so a deleted or foreign parent is a stated 404 rather than a stray page.
 * - `create_row`: creates a row in a named database from a JSON object of field name (or id)
 *   to text, each value coerced by the same parsers the CSV import uses (import-parse.ts), so
 *   a rule cannot write a value the database itself would refuse.
 * - `update_row`: changes one cell on an existing row, naming the field by id or by name. The
 *   row is what the trigger produced, so the database is resolved from the row.
 * - `add_card`: adds one flashcard to a deck (front and back already written by the template).
 * - `send_notification`: writes an in-app message for the rule's owner (see the messages repo).
 * - `wait`: sleeps up to a minute inside a run.
 *
 * Every successful write returns its created or changed ids as `output`, so the run log can
 * link to what the rule made (AUA-002 rule 8) instead of only saying that it ran. Anything
 * else fails permanently with `action_unavailable`, naming the action.
 */
import {
  DEFAULT_IMPORT_LOCALE,
  DatabaseError,
  parseImportCell,
  type CellValue,
  type DatabaseProperty,
} from '@learning-hub/core/databases/index'
import { PageError } from '@learning-hub/core/pages/index'
import { isValidTag, normalizeTag, tagsFromProperty } from '@learning-hub/core/note-system/index'
import type { ActionExecutor, ActionResult, ExecContext } from '@learning-hub/core/automations'
import { getDb, type LearningHubDB } from './client'
import { createStoredPage, getStoredPage, updateStoredPage } from './repos/pages'
import { getStoredDatabase } from './repos/databases'
import {
  createStoredDatabaseRow,
  databaseIdOfRow,
  updateStoredDatabaseCell,
} from './repos/database-rows'
import { addBasicCard } from './repos/cards'
import { PERSONAL_PAGE_WORKSPACE } from './repos/workspaces'
import { addMessage } from './repos/automation-messages'

const MAX_WAIT_MS = 60_000

/**
 * The only rule workspace that can write pages is the local one: the single-user server stores
 * its rules under 'local' and its pages in the personal workspace. A rule's workspace id is
 * asserted by the caller and nothing here proves the owner is a member of any shared
 * workspace, so every other id is refused instead of being trusted (fail closed). Letting
 * rules write into shared workspaces needs verified membership, which is not built here.
 */
export function pageWorkspaceFor(ruleWorkspaceId: string): string | null {
  return ruleWorkspaceId === 'local' ? PERSONAL_PAGE_WORKSPACE : null
}

const fail = (status: number, code: string, message: string): ActionResult => ({
  ok: false,
  error: { status, code, message },
})

/**
 * A stored-page or database refusal as a run-log result. A missing row, database, property or
 * parent page is the rule's own fault (404, never retried, and never a leak of another
 * workspace's ids); any other database or page refusal is a 400 for the same reason. Only an
 * unexpected error is a 500, which the engine may retry.
 */
function storedFailure(e: unknown): ActionResult {
  if (e instanceof DatabaseError)
    return fail(/not_found|missing/.test(e.code) ? 404 : 400, e.code, e.message)
  if (e instanceof PageError) {
    const missing = /not.?found|unavailable|missing/i.test(`${e.code} ${e.message}`)
    return fail(missing ? 404 : 400, e.code, e.message)
  }
  return fail(500, 'internal', e instanceof Error ? e.message : 'failed')
}

/**
 * The workspace a page-side action may write in, or the refusal to log. A rule's workspace id
 * is asserted by its caller and nothing in this file proves the owner belongs to a shared
 * workspace, so anything but the local one is refused (fail closed) - the rule add_tag has
 * always followed. `add_card` is held to it too: decks carry no workspace column, so a rule
 * claiming a shared workspace would otherwise write into the local study store.
 */
function pageSideWorkspace(
  type: string,
  ctx: ExecContext | undefined,
): { workspace: string } | { failure: ActionResult } {
  if (!ctx) return { failure: fail(400, 'no_context', `${type} needs the rule that runs it`) }
  const workspace = pageWorkspaceFor(ctx.workspaceId)
  if (workspace === null)
    return {
      failure: fail(
        403,
        'workspace_not_supported',
        'Rules can only change the local workspace for now',
      ),
    }
  return { workspace }
}

/** Which property a rule named: an id first, then a case-insensitive name. */
function findProperty(
  properties: readonly DatabaseProperty[],
  key: string,
): DatabaseProperty | undefined {
  const wanted = key.trim()
  if (!wanted) return undefined
  const byId = properties.find((p) => p.id === wanted && p.deletedAt === null)
  if (byId) return byId
  const lower = wanted.toLowerCase()
  return properties.find((p) => p.deletedAt === null && p.name.trim().toLowerCase() === lower)
}

/**
 * Turn the text a rule produced into a typed cell, using the same parsers the CSV import uses
 * (import-parse.ts): numbers, dates, checkboxes and select labels read exactly as a person's
 * paste would, so a rule can never write a value the database itself refuses. A computed
 * property is refused, and so is a select label that matches no option. The message names the
 * field, because the author has to fix the rule rather than retry it.
 */
function coerceCell(
  property: DatabaseProperty,
  raw: unknown,
): { ok: true; value: CellValue } | { ok: false; code: string; message: string } {
  const text = typeof raw === 'string' ? raw : String(raw ?? '')
  try {
    return { ok: true, value: parseImportCell(text, property, DEFAULT_IMPORT_LOCALE) }
  } catch (e) {
    if (e instanceof DatabaseError)
      return { ok: false, code: e.code, message: `${property.name}: ${e.message}` }
    return { ok: false, code: 'invalid_value', message: `${property.name}: value is not valid` }
  }
}

/**
 * `create_row` carries its cells as a JSON object of field name (or id) to text. The author
 * writes it in the builder and the engine fills placeholders before the executor sees it, so a
 * stored map arrives here as plain JSON text. An empty value means a row with only its title,
 * which is what a rule that just files a row wants.
 */
function parseRowValues(
  raw: string,
): { ok: true; values: Record<string, unknown> } | { ok: false; message: string } {
  if (!raw.trim()) return { ok: true, values: {} }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, message: 'Row fields must be valid JSON' }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed))
    return { ok: false, message: 'Row fields must be a JSON object of field names to values' }
  return { ok: true, values: parsed as Record<string, unknown> }
}

/** Create a row in one database from the rule's field map. Exported for tests. */
export function createRowInDatabase(
  workspaceId: string,
  databaseId: string,
  rawValues: string,
  db: LearningHubDB = getDb(),
): ActionResult {
  const parsed = parseRowValues(rawValues)
  if (!parsed.ok) return fail(400, 'invalid_values', parsed.message)
  try {
    const state = getStoredDatabase(databaseId, workspaceId, db)
    let title = ''
    const values: Record<string, CellValue> = {}
    for (const [key, raw] of Object.entries(parsed.values)) {
      const property = findProperty(state.properties, key)
      if (!property) return fail(400, 'unknown_property', `This database has no field ${key}`)
      const cell = coerceCell(property, raw)
      if (!cell.ok) return fail(400, cell.code, cell.message)
      // The title lives on the row's page, not in its values, so it is split out here.
      if (property.type === 'title') title = String(cell.value ?? '')
      else values[property.id] = cell.value
    }
    const row = createStoredDatabaseRow(databaseId, workspaceId, { title, values }, db)
    return { ok: true, output: { databaseId, rowId: row.id, pageId: row.pageId } }
  } catch (e) {
    return storedFailure(e)
  }
}

/** Change one cell on an existing row. Exported for tests. */
export function updateRowCell(
  workspaceId: string,
  rowId: string,
  propertyKey: string,
  rawValue: string,
  db: LearningHubDB = getDb(),
): ActionResult {
  const databaseId = databaseIdOfRow(rowId, db)
  if (!databaseId) return fail(404, 'row_not_found', 'That row no longer exists')
  try {
    const state = getStoredDatabase(databaseId, workspaceId, db)
    const row = state.rows.find((r) => r.id === rowId && r.deletedAt === null)
    if (!row) return fail(404, 'row_not_found', 'That row no longer exists')
    const property = findProperty(state.properties, propertyKey)
    if (!property) return fail(400, 'unknown_property', `This database has no field ${propertyKey}`)
    const cell = coerceCell(property, rawValue)
    if (!cell.ok) return fail(400, cell.code, cell.message)
    updateStoredDatabaseCell(databaseId, workspaceId, rowId, property.id, cell.value, db)
    return { ok: true, output: { databaseId, rowId, pageId: row.pageId, propertyId: property.id } }
  } catch (e) {
    return storedFailure(e)
  }
}

/** Create a page, under a parent when the rule names one. Exported for tests. */
export function createPageInWorkspace(
  workspaceId: string,
  parentId: string,
  title: string,
  db: LearningHubDB = getDb(),
): ActionResult {
  const name = title.trim()
  if (!name) return fail(400, 'empty_title', 'The page needs a title')
  if (name.length > 4096) return fail(400, 'title_too_long', 'That title is too long')
  try {
    // Read the parent first: a deleted or foreign parent is a stated 404, not a stray page.
    if (parentId) getStoredPage(parentId, workspaceId, db)
    const page = createStoredPage({ workspaceId, parentId: parentId || null, title: name }, db)
    return { ok: true, output: { pageId: page.id } }
  } catch (e) {
    return storedFailure(e)
  }
}

/** Add one flashcard to a deck. Exported for tests. */
export function addCardToDeck(
  deckId: number,
  front: string,
  back: string,
  db: LearningHubDB = getDb(),
): ActionResult {
  const f = front.trim()
  const b = back.trim()
  if (!f || !b) return fail(400, 'empty_card', 'A card needs both a front and a back')
  const cardId = addBasicCard(deckId, f, b, { source: 'automation', db })
  if (cardId === null) return fail(404, 'deck_not_found', 'That deck no longer exists')
  return { ok: true, output: { deckId, cardId } }
}

/** Add one tag to one page. Exported for tests. */
export function addTagToPage(
  workspaceId: string,
  pageId: string,
  rawTag: string,
  db: LearningHubDB = getDb(),
): ActionResult {
  const tag = rawTag.trim().replace(/^#+/, '')
  if (!isValidTag(tag)) return fail(400, 'invalid_tag', 'That is not a valid tag')
  try {
    const { page } = getStoredPage(pageId, workspaceId, db)
    if (page.locked) return fail(409, 'page_locked', 'The page is locked')
    const existing = tagsFromProperty(page.properties['tags'])
    if (existing.some((t) => t.key === normalizeTag(tag))) return { ok: true }
    const labels = existing.map((t) => t.label)
    updateStoredPage(
      page.id,
      workspaceId,
      { properties: { ...page.properties, tags: [...labels, tag] } },
      db,
    )
    return { ok: true }
  } catch (e) {
    if (e instanceof PageError) {
      const missing = /not.?found|unavailable|missing/i.test(`${e.code} ${e.message}`)
      return fail(missing ? 404 : 400, e.code, e.message)
    }
    return fail(500, 'internal', e instanceof Error ? e.message : 'failed')
  }
}

/** Build the executor over a database handle (the default is the process database). */
export function createStoredExecutor(db?: LearningHubDB): ActionExecutor {
  return async (action, ctx) => {
    if (action.type === 'wait') {
      const ms = Math.min(MAX_WAIT_MS, Number(action.params['seconds'] ?? 0) * 1000)
      await new Promise((r) => setTimeout(r, ms))
      return { ok: true }
    }
    if (action.type === 'send_notification') {
      if (!ctx) return fail(400, 'no_context', 'A message needs the rule that sent it')
      const title = String(action.params['title'] ?? '').trim()
      if (!title) return fail(400, 'empty_title', 'The message has no title')
      const row = addMessage(
        {
          ruleId: ctx.ruleId,
          workspaceId: ctx.workspaceId,
          ownerId: ctx.ownerId,
          title,
          body: String(action.params['body'] ?? ''),
        },
        db,
      )
      return row ? { ok: true } : fail(429, 'rate_limited', 'This rule sent too many messages')
    }
    if (action.type === 'create_page') {
      const side = pageSideWorkspace(action.type, ctx)
      if ('failure' in side) return side.failure
      return createPageInWorkspace(
        side.workspace,
        String(action.params['parentId'] ?? ''),
        String(action.params['title'] ?? ''),
        db,
      )
    }
    if (action.type === 'create_row') {
      const side = pageSideWorkspace(action.type, ctx)
      if ('failure' in side) return side.failure
      return createRowInDatabase(
        side.workspace,
        String(action.params['databaseId'] ?? ''),
        String(action.params['values'] ?? ''),
        db,
      )
    }
    if (action.type === 'update_row') {
      const side = pageSideWorkspace(action.type, ctx)
      if ('failure' in side) return side.failure
      return updateRowCell(
        side.workspace,
        String(action.params['rowId'] ?? ''),
        String(action.params['property'] ?? ''),
        String(action.params['value'] ?? ''),
        db,
      )
    }
    if (action.type === 'add_card') {
      const side = pageSideWorkspace(action.type, ctx)
      if ('failure' in side) return side.failure
      return addCardToDeck(
        Number(action.params['deckId']),
        String(action.params['front'] ?? ''),
        String(action.params['back'] ?? ''),
        db,
      )
    }
    if (action.type === 'add_tag') {
      if (!ctx) return fail(400, 'no_context', 'A tag needs the rule that adds it')
      const pageWorkspace = pageWorkspaceFor(ctx.workspaceId)
      // A permanent refusal (403 is never retried), named so the run log says why.
      if (pageWorkspace === null)
        return fail(
          403,
          'workspace_not_supported',
          'Rules can only change pages in the local workspace for now',
        )
      return addTagToPage(
        pageWorkspace,
        String(action.params['objectId'] ?? ''),
        String(action.params['tag'] ?? ''),
        db,
      )
    }
    return fail(422, 'action_unavailable', `${action.type} is not available on this host yet`)
  }
}
