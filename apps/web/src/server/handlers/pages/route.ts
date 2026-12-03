import { z } from 'zod'
import {
  createStoredPage,
  createStoredPageFromLink,
  getNewPageSettings,
  getStoredPage,
  listStoredPages,
  pageAccessFor,
  resolvePageId,
  searchStoredPages,
} from '@learning-hub/db'
import { PageError as CorePageError } from '@learning-hub/core/pages/index'
import {
  DEFAULT_NEW_PAGE_SETTINGS,
  planNewPage,
  type NewPageSettings,
} from '@learning-hub/core/pages/new-page'
import { createTranslator } from '@learning-hub/core/i18n'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

/** Page contracts fail closed and do not reveal targets outside the requested scope. */
export async function pageAction<T>(fn: () => T | Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof CorePageError)
      throw new ApiError(
        error.code === 'not_found' || error.code === 'workspace_unavailable'
          ? 404
          : error.code === 'locked'
            ? 409
            : 400,
        error.message,
        { code: error.code },
      )
    throw error
  }
}
/**
 * The workspace a page request names, and proof the caller may have it.
 *
 * Every page, comment, permission, guest, history, block, link, access-request, database and
 * backup route goes through here, so this is where the session is required: identity first
 * (401, before the parameter is judged), then the ULID shape (400), then a real seat in that
 * workspace (403 `wrong_workspace`). A key pinned elsewhere is refused by `requirePrincipal`.
 *
 * The last step is the page itself. A seat in the workspace is not access to a page in it: the
 * effective role comes from `pageAccessFor`, which is the resolver in
 * `@learning-hub/core/access/effective-role` fed from the grant table, so a share row and a deny
 * row decide what a person can open. A refusal is the same 404 the missing page already answers
 * with (PRM-085: a refusal never confirms that the target exists).
 */
export function pageScope(req: Request): string {
  // A member may reach this far: the seat check below and the page check after it are what decide,
  // which is the whole point of the grant table.
  const principal = requirePrincipal(req, { allowMember: true })
  const url = new URL(req.url)
  const id = url.searchParams.get('workspaceId')
  if (!id || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id))
    throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, id)
  requirePageAccess(principal.actorId, id, pageIdFromPath(url.pathname))
  return id
}

/**
 * The page a request path names, or null for a collection route.
 *
 * `/api/pages/<id>` and anything below it (`/api/pages/<id>/grants`, ...) name one page; `/api/pages`
 * names the collection and has no page to check. Routes that carry a page id in the body or the
 * query (blocks, database rows) are not covered by this and call `pageAccessFor` themselves.
 */
export function pageIdFromPath(pathname: string): string | null {
  const match = /^\/api\/pages\/([^/]+)(?:\/|$)/.exec(pathname)
  if (!match) return null
  const id = decodeURIComponent(match[1] ?? '')
  if (id === '' || PAGES_LITERAL_SEGMENTS.has(id)) return null
  return id
}

/**
 * The fixed routes that live under `/api/pages/` beside `[id]`. Their segment is a route name, not a
 * page, so it must not be judged as one. Pinned against the directory by
 * `tests/pages-literal-segments.test.ts`, so a new fixed route cannot be forgotten here.
 */
export const PAGES_LITERAL_SEGMENTS: ReadonlySet<string> = new Set([
  'daily',
  'graph',
  'learning-path',
  'new-settings',
  'outdated',
  'reviews',
  'slugs',
  'statuses',
])

/** Refuse a page the principal cannot open, in the shape a missing page already uses. */
function requirePageAccess(actorId: string, workspaceId: string, pageId: string | null): void {
  if (pageId === null) return
  // An alias resolves to the page it names, so an old link is judged on that page.
  const resolved = resolvePageId(pageId, workspaceId)
  if (resolved === null) throw pageUnavailable()
  const access = pageAccessFor({ pageId: resolved, workspaceId, principalId: actorId })
  if (typeof access === 'string' || access.role === null) throw pageUnavailable()
}

/**
 * The refusal a page the caller cannot open gets. It is the same body and status a page that is not
 * there answers with, so a probe cannot map the workspace by status (PRM-085).
 */
function pageUnavailable(): ApiError {
  return new ApiError(404, 'Page is unavailable in this workspace', { code: 'not_found' })
}
const schema = z
  .object({
    id: z
      .string()
      .regex(/^[0-9A-HJKMNP-TV-Z]{26}$/)
      .optional(),
    title: z.string().max(4096).default(''),
    parentId: z.string().nullable().optional(),
    markdown: z.string().max(500000).optional(),
    /**
     * The workspace's new page rules (spec 04 PGS-122). The settings surface stores them; the
     * server applies them, so a client that forgets a rule cannot bypass it.
     */
    /**
     * "Create page" on an unresolved link: the block and offset of the text that names the page, so
     * the new page and the link to it land in one transaction.
     */
    fromLink: z
      .object({
        blockId: z.string().min(1).max(64),
        index: z.number().int().min(0).max(1_000_000),
        match: z.string().min(1).max(500),
      })
      .strict()
      .optional(),
    rules: z
      .object({
        defaultParentId: z.string().nullable().optional(),
        titleTemplate: z.string().max(200).optional(),
        defaultTemplateId: z.string().nullable().optional(),
        autofocusTitle: z.boolean().optional(),
        autoCards: z.boolean().nullable().optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() =>
    Response.json({
      pages: new URL(req.url).searchParams.has('q')
        ? searchStoredPages(pageScope(req), new URL(req.url).searchParams.get('q') ?? '')
        : listStoredPages(pageScope(req), new URL(req.url).searchParams.get('trash') === '1'),
    }),
  )
})
/** The Inbox page a new page falls back to: a live page at the root named Inbox. */
function inboxPageId(
  pages: { id: string; title: string; parentId: string | null }[],
): string | null {
  const found = pages.find(
    (page) => page.parentId === null && page.title.trim().toLowerCase() === 'inbox',
  )
  return found ? found.id : null
}

/**
 * Creating a page applies the workspace's new page rules (spec 04 PGS-122, PGS-870, PGS-871):
 * the parent, the title template, the default template and the focus plan are decided here, so a
 * client that forgets them cannot bypass them. The locale query picks the localized Untitled word.
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, schema)
  return pageAction(() => {
    const workspaceId = pageScope(req)
    const locale = new URL(req.url).searchParams.get('locale') ?? 'en'
    // A page made from an unresolved link is created and linked in one transaction; the new page
    // rules above do not apply, because the title is the text the user already wrote.
    if (body.fromLink) {
      const { page, sourcePageId } = createStoredPageFromLink(workspaceId, {
        title: body.title,
        parentId: body.parentId ?? null,
        ownerPrincipalId: principal.actorId,
        ...body.fromLink,
      })
      return Response.json(
        {
          page,
          linked: { sourcePageId },
          newPage: {
            focus: 'title',
            selectAll: false,
            parentFallback: false,
            templateId: null,
            autoCards: null,
          },
        },
        { status: 201 },
      )
    }
    const pages = listStoredPages(workspaceId)
    // The workspace's stored rules are the source; a caller may still pass rules for one request.
    const settings: NewPageSettings = {
      ...DEFAULT_NEW_PAGE_SETTINGS,
      ...getNewPageSettings(workspaceId),
      ...(body.rules ?? {}),
    }
    const liveIds = new Set(pages.map((page) => page.id))
    const editableIds = new Set(pages.filter((page) => !page.locked).map((page) => page.id))
    const templateStored = settings.defaultTemplateId
      ? getStoredPage(settings.defaultTemplateId, workspaceId)
      : null
    const templatePage = templateStored?.page ?? null
    const template =
      templatePage && templatePage.kind === 'template' && !templatePage.deletedAt
        ? // Learning block detection arrives with the editor block registry, so a default template
          // never asks the automatic cards question yet; the answer is still stored when it does.
          { id: templatePage.id, hasLearningBlocks: false }
        : null
    const plan = planNewPage({
      requestedParentId: body.parentId ?? null,
      requestedTitle: body.title,
      settings,
      liveIds,
      editableIds,
      inboxId: inboxPageId(pages),
      takenTitles: pages.map((page) => page.title),
      untitled: createTranslator(locale).t('pages.new.untitled'),
      now: Date.now(),
      locale,
      template,
    })
    const markdown = body.markdown ?? (template ? (templateStored?.markdown ?? '') : undefined)
    const page = createStoredPage({
      workspaceId,
      title: plan.title,
      parentId: plan.parentId,
      markdown,
      // New pages are owned by whoever created them; ownership never starts out unset.
      ownerPrincipalId: principal.actorId,
    })
    return Response.json(
      {
        page,
        newPage: {
          focus: plan.focus,
          selectAll: plan.selectAll,
          parentFallback: plan.parentFallback,
          templateId: plan.templateId,
          autoCards: plan.autoCards,
        },
      },
      { status: 201 },
    )
  })
})
