import './pages-handler-lane-catalogs'
import { z } from 'zod'
import { assignPageHumanId } from '@learning-hub/db/repos/human-ids'
import { getNewPageSettings } from '@learning-hub/db/repos/new-page-settings'
import {
  pageAccessFor,
  readablePageIds,
  pageWorkspaceRole,
  resolvePageId,
} from '@learning-hub/db/repos/page-access'
import {
  createStoredPage,
  createStoredPageFromLink,
  getStoredPage,
  listStoredPages,
  searchStoredPages,
} from '@learning-hub/db/repos/pages'
import { listLivePublishedPages } from '@learning-hub/db/repos/published-pages'
import { repoErrorStatus } from '@learning-hub/db/repo-error'
import { PageError as CorePageError } from '@learning-hub/core/pages/index'
import {
  DEFAULT_NEW_PAGE_SETTINGS,
  planNewPage,
  type NewPageSettings,
} from '@learning-hub/core/pages/new-page'
import { renderBuiltInTemplate } from '@learning-hub/core/templates/builtins/index'
import { createAppTranslator } from '@/lib/app-translator'
import { roleCan, type CapabilityId } from '@learning-hub/core/workspace/capabilities'
import { hasCapability } from '@learning-hub/core/auth/index'
import { scopesGranting } from '@learning-hub/core/publicapi'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { markCapabilityChecked } from '@/lib/key-scope-mark'
import type { Principal } from '@learning-hub/core/auth/index'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['audit.read', 'content.edit', 'content.read'],
} as const

/**
 * LH-AUTH: what a caller must be allowed to DO on the page, not merely that they hold a role on it.
 *
 * `pageAccessFor` answers a role; a role is a capability set (`BUILTIN_ROLE_CAPABILITIES`), and a
 * viewer's set is `content.read` alone. Before this, `requirePageAccess` accepted any non-null role,
 * so a viewer could PATCH a page title and markdown: the check proved a seat, not a permission.
 * A refusal is the same 404 an unavailable page answers with, so a probe still cannot map a
 * workspace by status (PRM-085).
 */
export type PageNeed = CapabilityId

/** Page contracts fail closed and do not reveal targets outside the requested scope. */
export async function pageAction<T>(fn: () => T | Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof CorePageError) {
      // One table decides what a code answers with (#7941). This used to be a hand map here -
      // 404 for absent, 409 for locked, 400 for everything else - which meant a page refusal had one
      // status inside a page route and another one call away from it, and the 400 default described a
      // fault as the caller's mistake. The table answers the codes this surface has always answered
      // the same way, and a code it does not name is rethrown to the 500 path below.
      const status = repoErrorStatus(error.code)
      if (status !== null) throw new ApiError(status, error.message, { code: error.code })
    }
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
 * `need` is the capability this route requires of the caller on that page, and it has no default:
 * a default of `content.read` is how a viewer ended up able to approve access requests and invite
 * guests, because a route that forgot the argument silently asked for the weakest seat. Name the
 * capability the ACTION needs (a grant is `sharing.invite`, a publish is `sharing.publish`), not the
 * one that happens to make the tests pass. `tests/page-scope-needs-a-capability.test.ts` fails on a
 * bare call, and the type fails the build.
 *
 * The last step is the page itself. A seat in the workspace is not access to a page in it: the
 * effective role comes from `pageAccessFor`, which is the resolver in
 * `@learning-hub/core/access/effective-role` fed from the grant table, so a share row and a deny
 * row decide what a person can open. A refusal is the same 404 the missing page already answers
 * with (PRM-085: a refusal never confirms that the target exists).
 */
export function pageScope(req: Request, need: PageNeed): string {
  // The `need` is required so a caller has to say what it is asking for, and nothing but the type
  // checker enforces that: typecheck does not fit on this box (#4467) and no workflow runs on a head
  // (#4981), so restoring a `'content.read'` default leaves every test green (#5113). A permission
  // scope that falls back to read is the wrong default to have in silence, so it fails here instead.
  if (need === undefined) {
    throw new TypeError('pageScope needs the need: omitting it falls back to read access')
  }
  // A member may reach this far: the seat check below and the page check after it are what decide,
  // which is the whole point of the grant table.
  const principal = requirePrincipal(req, { allowMember: true })
  const url = new URL(req.url)
  const id = url.searchParams.get('workspaceId')
  if (!id || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id))
    throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, id)
  requirePageAccess(principal, id, pageIdFromPath(url.pathname), need, pageOperation(req.method))
  return id
}

/**
 * What a request DOES, as distinct from what the page it names needs.
 *
 * `need` is the page's requirement, and a write route that leaves the argument out sends it as
 * `content.read`: the guard scan counted 105 such call sites across 83 routes. For a session the
 * seat on the page is what decides, so the page's need is the whole question. For a key it is not:
 * the key's scopes are the only bound there is, and a bound read off the page lets a `page:read`
 * key write. The operation is therefore taken from the method, which the call site cannot forget.
 */
export type PageOperation = 'read' | 'write'

/** The methods that only read. Anything else mutates, so it is a write. */
const SAFE_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS'])

export function pageOperation(method: string): PageOperation {
  return SAFE_METHODS.has(method.toUpperCase()) ? 'read' : 'write'
}

/**
 * The capability a key must hold to change anything in a workspace.
 *
 * Every scope that writes content (`page:write`, `row:write`, `deck:write`, `form:write`) carries
 * `content.edit` through `SCOPE_CAPABILITIES`, so this answers "may this key mutate at all"
 * without inventing a capability no scope grants.
 */
const KEY_WRITE_CAPABILITY: PageNeed = 'content.edit'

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
  'bulk',
  'daily',
  'dead-ends',
  'graph',
  'human-id',
  'learning-path',
  'new-settings',
  'outdated',
  'reviews',
  'slugs',
  'statuses',
  'trash',
])

/**
 * Refuse a page the principal cannot open, in the shape a missing page already uses.
 *
 * `need` is the capability the request itself requires: a read, a comment, or a write. A role the
 * resolver returns is only a seat; whether that seat may do this is `roleCan`'s answer. For a key,
 * the seat is its owner's and the reach is the key's own scopes, which
 * {@link requireKeyCapability} settles before the page is looked up.
 *
 * `operation` is what the request DOES. `pageScope` takes it from the method, so a call site cannot
 * forget it the way it can forget `need`; a caller that names neither is treated as a read, and a
 * write route that calls this directly must say `'write'`.
 */
export function requirePageAccess(
  principal: Principal,
  workspaceId: string,
  pageId: string | null,
  need: PageNeed = 'content.read',
  operation: PageOperation = 'read',
): void {
  requireKeyCapability(principal, need, operation)
  // The page need is the key's authority here: a key that passed this is bounded by its scopes even
  // though no route-level `capability` was named (`withRoute` refuses a key nothing marked).
  markCapabilityChecked(principal)
  const actorId = principal.actorId
  // A collection route (`/api/pages`) names no page, so there is no page role to read: the
  // workspace role is the seat that decides, and a viewer still may not create.
  if (pageId === null) {
    const workspaceRole = pageWorkspaceRole({ workspaceId, principalId: actorId })
    if (workspaceRole === null || !roleCan({ baseRole: workspaceRole }, need))
      throw pageUnavailable()
    return
  }
  // An alias resolves to the page it names, so an old link is judged on that page.
  const resolved = resolvePageId(pageId, workspaceId)
  if (resolved === null) throw pageUnavailable()
  const access = pageAccessFor({ pageId: resolved, workspaceId, principalId: actorId })
  if (typeof access === 'string' || access.role === null) throw pageUnavailable()
  if (!roleCan({ baseRole: access.role }, need)) throw pageUnavailable()
}

/**
 * TEMPORARY, and it exists on purpose: it keeps API-key behavior exactly as it was before `need` became
 * a required argument.
 *
 * Routes that used to leave `need` out were checked for a key as `content.read` plus the write floor.
 * They now name `sharing.invite`, `sharing.publish` or `settings.workspace`, which no key scope carries
 * (a `page:write` key holds `content.create` and `content.edit`), so a literal check would lock keys out
 * of routes they reach today. This set says "for a KEY, judge these needs as they were judged before".
 * Sessions are not affected: the page seat check below still uses the real need.
 *
 * This is a hole, not a design: a key scoped to create and edit content can change who opens a page,
 * publish it, or restore a backup. Removing this set is its own PR (tracking issue #3975), and it deletes this constant and one line in `requireKeyCapability`.
 */
const LEGACY_KEY_NEED_FLOOR: ReadonlySet<PageNeed> = new Set<PageNeed>([
  'sharing.invite',
  'sharing.publish',
  'settings.workspace',
])

/**
 * A key is bounded by the scopes it was minted with, not by its owner's role.
 *
 * `pageAccessFor` answers the role its OWNER holds in the workspace, and the install owner holds
 * every capability, so before this a key minted with `page:read` could write a page: the role check
 * passed for the owner and nothing ever read the key's scopes. A session is untouched here, because
 * an owner session holds `*` and a member's reach comes from their seat on the page, which is what
 * `pageAccessFor` already answers.
 *
 * The refusal names the capability and the scopes that grant it, so a refusal is actionable rather
 * than a bare "not allowed".
 *
 * This is not the first line: a key pinned to a page workspace is refused by `authenticateKey`'s
 * seat lookup unless the page seat admits it (PRM-004). Where it is admitted, this is the bound:
 * the key's scopes, not its owner's role.
 *
 * `operation` is the floor the declared need cannot lower. `pageScope` reads it from the method, so
 * every route gets it whether or not the route states a need: a `page:read` key is refused on a
 * POST, a PATCH, a PUT and a DELETE even where the page asked for `content.read`.
 */
function requireKeyCapability(
  principal: Principal,
  need: PageNeed,
  operation: PageOperation,
): void {
  if (principal.via !== 'api_key') return
  // The declared need first, then the operation's own floor, which the declared need cannot lower:
  // a mutating request needs a key that may write, whatever the page asked for. Before this the
  // bound was the page's need alone, so a `page:read` key wrote through every route that left the
  // argument out - and the key's scopes are the only thing bounding it, its owner's role being the
  // owner's.
  const missing = [
    LEGACY_KEY_NEED_FLOOR.has(need) ? 'content.read' : need,
    ...(operation === 'write' ? [KEY_WRITE_CAPABILITY] : []),
  ].filter((capability) => !hasCapability(principal, capability))
  if (missing.length === 0) return
  const capability = missing[0]!
  const scopes = scopesGranting(capability)
  // #2861: the key's own scopes and its holder's seat are two different walls, and this refusal
  // named the first for both. A key whose scopes DO grant the capability is refused by the seat,
  // so saying "it needs one of: page:read" to a key that already holds `page:read` sends the
  // holder off to mint another key that will be refused identically.
  if (hasCapability({ capabilities: principal.scopeCapabilities ?? [] }, capability)) {
    throw new ApiError(
      403,
      `This key's scopes grant ${capability}, but the account it belongs to holds no seat here that allows it; a new key would be refused the same way`,
      { capability, scopes, refusedBy: 'seat' },
      'capability_missing',
    )
  }
  throw new ApiError(
    403,
    scopes.length === 0
      ? `This key cannot ${capability}; no scope grants it, so a key cannot do this`
      : `This key cannot ${capability}; it needs one of: ${scopes.join(', ')}`,
    { capability, scopes },
    'capability_missing',
  )
}

/**
 * The workspace write seat, refused as 403 rather than as the page 404.
 *
 * A collection route that names its page in the body (`/api/collab/ops`) has no page in its path, so
 * {@link requirePageAccess} answers for the workspace role alone and answers a role that may not write
 * with the page 404. That is the right answer for a page the caller cannot open and the wrong one for a
 * seat that can read and may not write: spec COL-010 rule 3 says a read-only client's operations are
 * rejected with 403, because a sync client that sees 404 concludes the page is gone and drops its queue
 * instead of stopping the writer.
 */
export function requireWorkspaceWriteSeat(principal: Principal, workspaceId: string): void {
  requireKeyCapability(principal, 'content.edit', 'write')
  const role = pageWorkspaceRole({ workspaceId, principalId: principal.actorId })
  if (role === null) throw new ApiError(403, 'Not allowed', undefined, 'not_a_member')
  if (!roleCan({ baseRole: role }, 'content.edit'))
    throw new ApiError(403, 'This workspace is read-only for you', undefined, 'read_only')
}

/**
 * The pages of a workspace this caller may open, by the same resolver the page routes use, so a list,
 * a search, a graph or an export never shows a page the page route would answer 404 for. A route
 * that needs it calls `readablePageIds` with `requirePrincipal(req, { allowMember: true }).actorId`,
 * the same two steps this file's own list route writes out (#2848).
 */

/**
 * Whole-workspace reads (the audit log, the backup zip, the vault export) are for the seats that
 * administer a workspace: the owner and an admin. A seat that may read every page is not enough:
 * those routes hand out every body, or every actor and action, in one response. The question is a
 * capability, never `role === 'owner'` (ADX-002): `audit.read` is the capability the product maps
 * the sensitive action `export` to (`SENSITIVE_ACTION_CAPABILITIES` in
 * `@learning-hub/core/access/audit-denials`), and an admin holds it while an editor, a commenter
 * and a viewer do not. Answered here, in the handler, so the gate does not depend on the UI hiding
 * a button. Refused as 403 `not_owner`, the same answer a member gets elsewhere.
 */
export function requireWorkspaceOwner(req: Request, workspaceId: string): void {
  const principal = requirePrincipal(req, { allowMember: true })
  // A key borrows its owner's seat, so the role read below answers with the OWNER'S role and admits
  // any key the owner could have minted: a `page:read` key read the whole workspace audit log with
  // it. A key's reach is its own capabilities, asked here before the seat is consulted. No scope in
  // `SCOPE_CAPABILITIES` stands for `audit.read`, so a key is refused whatever it holds, and that is
  // the answer rather than a gap: these routes hand out every body, every actor and every action in
  // one response.
  requireKeyHolds(principal, 'audit.read')
  const role = pageWorkspaceRole({ workspaceId, principalId: principal.actorId })
  if (role === null || !roleCan({ baseRole: role }, 'audit.read'))
    throw new ApiError(403, 'Not allowed', undefined, 'not_owner')
}

/**
 * The refusal a page the caller cannot open gets. It is the same body and status a page that is not
 * there answers with, so a probe cannot map the workspace by status (PRM-085).
 */
export function pageUnavailable(): ApiError {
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
     * A built-in starter to fill the body with (spec 04 PGS-124 rule 5): one action from an empty
     * workspace to a page with sections instead of a title with no body. The workspace's new page
     * rules still decide the parent and the title, and an explicit `markdown` still wins over it.
     */
    starterId: z.string().min(1).max(80).optional(),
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
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    const found = new URL(req.url).searchParams.has('q')
      ? searchStoredPages(workspaceId, new URL(req.url).searchParams.get('q') ?? '')
      : listStoredPages(workspaceId, new URL(req.url).searchParams.get('trash') === '1')
    const readable = readablePageIds({
      workspaceId,
      pageIds: found.map((p) => p.id),
      principalId: requirePrincipal(req, { allowMember: true }).actorId,
    })
    const pages = found.filter((p) => readable.has(p.id))
    // One read for the whole list, not one per page: the tree marks every page it is showing, and a
    // request per row would be the price of that. This answers it in the response the tree already
    // asks for, and the publish route stays the owner of the fact - a page is named here only when
    // that route would answer "live" for it, so an expired or revoked row is not named (PGS-290 r8).
    const live = new Set(listLivePublishedPages(workspaceId, Date.now()).map((row) => row.pageId))
    return Response.json({
      pages,
      publishedPageIds: pages.filter((p) => live.has(p.id)).map((p) => p.id),
    })
  })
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
    const workspaceId = pageScope(req, 'content.edit')
    const locale = new URL(req.url).searchParams.get('locale') ?? 'en'
    // A starter fills the body and names the page. An id that names no starter is refused rather
    // than silently creating an empty page, because the caller asked for content and would not get it.
    const starter = body.starterId ? renderBuiltInTemplate(body.starterId, { locale }) : null
    if (body.starterId && !starter)
      throw new ApiError(400, 'That starter does not exist', undefined, 'unknown_starter')
    // A page made from an unresolved link is created and linked in one transaction; the new page
    // rules above do not apply, because the title is the text the user already wrote.
    if (body.fromLink) {
      const { page, sourcePageId } = createStoredPageFromLink(workspaceId, {
        title: body.title,
        parentId: body.parentId ?? null,
        ownerPrincipalId: principal.actorId,
        ...body.fromLink,
      })
      // KNW-480: a new page takes the workspace's next human id when a format is chosen.
      const fromLinkHumanId = assignPageHumanId(workspaceId, page.id)
      return Response.json(
        {
          page: fromLinkHumanId
            ? { ...page, properties: { ...page.properties, humanId: fromLinkHumanId } }
            : page,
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
      requestedTitle: body.title?.trim().length ? body.title : (starter?.title ?? body.title),
      settings,
      liveIds,
      editableIds,
      inboxId: inboxPageId(pages),
      takenTitles: pages.map((page) => page.title),
      untitled: createAppTranslator(locale, 'latn').t('pages.new.untitled'),
      now: Date.now(),
      locale,
      template,
    })
    const markdown =
      body.markdown ??
      starter?.render.body ??
      (template ? (templateStored?.markdown ?? '') : undefined)
    const page = createStoredPage({
      workspaceId,
      title: plan.title,
      parentId: plan.parentId,
      markdown,
      // New pages are owned by whoever created them; ownership never starts out unset.
      ownerPrincipalId: principal.actorId,
    })
    // KNW-480: a new page takes the workspace's next human id when a format is chosen; a
    // workspace with no format leaves pages ULID-only and nothing is written.
    const humanId = assignPageHumanId(workspaceId, page.id)
    return Response.json(
      {
        page: humanId ? { ...page, properties: { ...page.properties, humanId } } : page,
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
