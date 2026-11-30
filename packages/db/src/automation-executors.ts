/**
 * The actions a rule can carry out on stored data (spec 14.5), as an `ActionExecutor`.
 *
 * Every executor gets the rule's workspace and owner from the engine. Page writes (add_tag)
 * are limited to the local workspace; any other workspace id is refused with
 * `workspace_not_supported` (see pageWorkspaceFor). Failures carry an HTTP-like status so core classifies them: a 4xx
 * is the rule's own fault (a wrong page id, a locked page) and is NOT retried; a 5xx is.
 *
 * - `add_tag`: adds a tag to a page's `tags` property through the normal page write, so
 *   history, links and the tag index follow. Already tagged is a success (idempotent, so a
 *   retried run never double-tags). A locked page is refused, as it is for a person.
 * - `send_notification`: writes an in-app message for the rule's owner (see the messages repo).
 * - `wait`: sleeps up to a minute inside a run.
 * Anything else fails permanently with `action_unavailable`, naming the action.
 */
import { PageError } from '@learning-hub/core/pages/index'
import { isValidTag, normalizeTag, tagsFromProperty } from '@learning-hub/core/note-system/index'
import type { ActionExecutor, ActionResult } from '@learning-hub/core/automations'
import { getDb, type LearningHubDB } from './index'
import { getStoredPage, updateStoredPage } from './repos/pages'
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
