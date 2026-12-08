/**
 * Server-side API route helpers: zod body parsing, tagged errors, and a
 * wrapper that maps every thrown error to a consistent JSON response.
 *
 * SERVER-only — importing @learning-hub/db drags better-sqlite3 in.
 * A route opts in by `export const POST = withRoute(async (req) => { ... })`.
 *
 * Exception (TD-08, deliberate): `app/api/images/[id]/route.ts` streams the
 * raw image bytes (`application/octet-stream` + content-type from the row) —
 * an envelope would corrupt the binary body. It is the only unwrapped route;
 * everything else must go through {@link withRoute} so failures share the
 * `{ error: string, detail?: unknown }` JSON shape.
 */
import { z, ZodError } from 'zod'
// Catalogs are synchronous on the server: an Arabic response must not come back English, and a
// handler never boots a locale. That registration used to live HERE, because every handler goes
// through this module and nothing a page imports reached it. The hub worker is the exception: it is
// a browser graph that imports this module for `withRoute`, so the static Arabic import put the
// whole 2.6 MB catalog (ar + every Arabic lane) in the worker's boot payload. It moved to
// `src/server/register-catalogs.ts`, which the Node server loads from `instrumentation.ts`; the
// worker loads the same chunk on demand instead (see hub/worker.ts).
import { redactText, redactValue } from '@learning-hub/core/permissions/redact'
import { errorCode, logLine } from '@learning-hub/core/vault/logs'
import {
  TZ_OFFSET_DEFAULT,
  TZ_OFFSET_MAX,
  TZ_OFFSET_MIN,
  tzOffsetQueryValueSchema,
  validateUtcOffsetQueryText,
} from '@learning-hub/core/platform-api-envelope'
import { NoSeatError, RateLimitedError } from '@learning-hub/db/repos/invite-errors'
import {
  EmailTakenError,
  HandleTakenError,
  MergeRefusedError,
} from '@learning-hub/db/repos/principal-errors'
import { CardNotFoundError, ValidationError } from '@learning-hub/db/review-errors'
import { RepoError, repoErrorStatus } from '@learning-hub/db/repo-error'
import { PageError } from '@learning-hub/core/pages/index'
import { SiteError } from '@learning-hub/core/sites'
import { HistoryError } from '@learning-hub/core/history/index'
import { WebhookError } from '@learning-hub/core/webhooks'
import { ApiKeyError } from '@learning-hub/core/publicapi'
import { AdminExportError } from '@learning-hub/core/admin-export'
import { MindmapImportError } from '@learning-hub/db/repos/visual'
import { DatabaseError } from '@learning-hub/core/databases/index'
import { TaskDomainError } from '@learning-hub/core/tasks/shared'
import { BlockOpError } from '@learning-hub/core/blocks/tree'
import { BlockLimitError } from '@learning-hub/db/repos/blocks'
import { TemplateStoreError } from '@learning-hub/db/repos/template-builder'
import { TemplateUpdateError } from '@learning-hub/db/repos/template-updates'
import { PresetError } from '@learning-hub/db/repos/graph-presets'
import { MarketplaceGateError, MarketplaceStateError } from '@learning-hub/db/repos/marketplace'
import { DesignConflictError, DesignLimitError } from '@learning-hub/db/repos/designs'
import { ContextLimitError, ContextValidationError } from '@learning-hub/db/repos/context-variability'
import { InterferenceLimitError, InterferenceValidationError } from '@learning-hub/db/repos/interference'
import { PackConflictError } from '@learning-hub/db/repos/template-packs'
import { LayoutConflictError } from '@learning-hub/db/repos/designer-layouts'
import { ReportConflictError } from '@learning-hub/db/repos/marketplace-trust'
import { CanvasViewError } from '@learning-hub/db/repos/canvas-views'
import { AccessRefusal } from '@learning-hub/db/repos/access-grants'
import { UndoConflictError } from '@learning-hub/db/repos/fsrs'
import { ItemNotPurchasableError } from '@learning-hub/db/repos/world'
import { recordRouteTiming } from '@/server/route-timing'
import { principalOf } from './request-principal'
import {
  INVALID_BODY_CODE,
  INVALID_BODY_MESSAGE,
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  INVALID_QUERY_CODE,
  INVALID_QUERY_MESSAGE,
  JsonBodySchema,
} from '@learning-hub/core/platform-server/http'
import { wasCapabilityChecked } from './key-scope-mark'

/**
 * Timezone offset in `Date#getTimezoneOffset()` semantics — the client sends
 * `new Date().getTimezoneOffset()`: minutes to ADD to local time to get UTC
 * (negative east of UTC, e.g. -120 for UTC+2). Optional in bodies with 0 =
 * the UTC default; day-bucketing routes pass it straight to `dayKey`.
 */
export const tzOffsetSchema = z
  .number()
  .int()
  .min(TZ_OFFSET_MIN)
  .max(TZ_OFFSET_MAX)
  .optional()
  .default(TZ_OFFSET_DEFAULT)

/**
 * Read `tzOffset` from the query string of a GET request (same semantics as
 * {@link tzOffsetSchema}). Missing or invalid → 0 (the UTC default), so a
 * malformed query can never crash a GET.
 */
export function tzOffsetFromQuery(req: Request, param = 'tzOffset'): number {
  const raw = new URL(req.url).searchParams.get(param)
  if (raw === null || raw === '') return 0
  const parsed = tzOffsetQueryValueSchema.safeParse(raw)
  return parsed.success ? parsed.data : 0
}

/**
 * Read an east-positive offset (`UTC_OFFSET_MIN..MAX`) from the query string, or `undefined` when
 * the parameter is absent - the caller decides what no offset means for it. The value is narrowed
 * by the core validator rather than by a schema field, so the window and the decimal-digits rule
 * stay in one module (#6934).
 */
export function utcOffsetFromQuery(req: Request, param = 'tz'): number | undefined {
  const raw = new URL(req.url).searchParams.get(param)
  if (raw === null) return undefined
  const result = validateUtcOffsetQueryText(raw)
  if ('issues' in result) {
    throw new ApiError(
      400,
      INVALID_QUERY_MESSAGE,
      result.issues.map((issue) => ({ path: issue.path.map(String).join('.'), message: issue.message })),
      INVALID_QUERY_CODE,
    )
  }
  return result.data
}

/**
 * Map a thrown AI/provider error to a client-safe response. Provider error
 * messages leak base URLs, model ids and upstream statuses, so the client only
 * ever sees a generic message; the real error is logged server-side. The
 * not-configured case keeps the historical 400 + `needsSetup` contract.
 */
export function aiErrorResponse(err: unknown): Response {
  const message = err instanceof Error ? err.message : String(err)
  if (message.includes('not configured') || message.includes('Settings')) {
    return Response.json(
      {
        ok: false,
        error: 'AI is not configured — pick a provider and model in Settings.',
        needsSetup: true,
      },
      { status: 400 },
    )
  }
  console.error('[api] AI provider failure:', err)
  return Response.json(
    { ok: false, error: 'AI request failed', detail: err instanceof Error ? err.name : 'unknown' },
    { status: 502 },
  )
}

/**
 * The status and code of a refusal class the table names, or null (#6601).
 *
 * Each of these carries a machine `code` its own handlers already turn into a status; the table
 * holds the same answers so a route that never wrote a map cannot answer 500 for a refusal. A code
 * the table does not name returns null and the caller's 500 path keeps it - `invalid` and `cycle`
 * are left out on purpose because two classes mean different things by them.
 */
function codedRefusal(err: unknown): { status: number; code: string } | null {
  if (
    !(
      err instanceof SiteError ||
      err instanceof HistoryError ||
      err instanceof WebhookError ||
      err instanceof ApiKeyError ||
      err instanceof AdminExportError ||
      err instanceof MindmapImportError ||
      err instanceof DatabaseError ||
      err instanceof TaskDomainError ||
      err instanceof BlockOpError ||
      err instanceof BlockLimitError ||
      err instanceof TemplateStoreError ||
      err instanceof TemplateUpdateError
    )
  )
    return null
  const status = repoErrorStatus(err.code)
  return status === null ? null : { status, code: err.code }
}

/**
 * HTTP-tagged error: routes throw it, `withRoute` turns it into a JSON response.
 *
 * `code` is an optional stable machine-readable tag for clients that must react
 * to a specific refusal without matching English text (LOK-502). It is emitted
 * next to `error` and never replaces the human message.
 */
export class ApiError extends Error {
  status: number
  detail?: unknown
  code?: string

  constructor(status: number, message: string, detail?: unknown, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.code = code
  }
}

/**
 * Default cap on a JSON request body (1 MiB, the same limit apps/server enforces). Anything
 * larger answers 413 before it is parsed. A route that legitimately takes more passes
 * `{ maxBytes }` explicitly; the exceptions are listed in tests/request-size-policy.test.ts.
 */
export const DEFAULT_JSON_BODY_BYTES = 1024 * 1024

/**
 * Read the body as text, refusing once it passes `limit` bytes. `Content-Length` is only a hint
 * (a chunked body has none and a client can send a wrong one), so the stream is counted too and
 * cancelled as soon as it goes over.
 */
async function readBodyText(req: Request, limit: number): Promise<string> {
  const declared = Number(req.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > limit) {
    throw new ApiError(413, 'Request body too large')
  }
  if (!req.body) return ''
  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel().catch(() => undefined)
      throw new ApiError(413, 'Request body too large')
    }
    chunks.push(value)
  }
  const all = new Uint8Array(size)
  let at = 0
  for (const c of chunks) {
    all.set(c, at)
    at += c.byteLength
  }
  return new TextDecoder().decode(all)
}

/**
 * Read the body as text under a byte cap, for routes whose signature covers the raw bytes
 * (WHK-007): the exact text is the thing verified, so no JSON round-trip may touch it first.
 */
export async function readBoundedBodyText(req: Request, maxBytes: number): Promise<string> {
  return readBodyText(req, maxBytes)
}

/**
 * A key is pinned to one workspace, and the pin is the whole of its reach. When the caller of this
 * request resolved to a key and the query or body names a different `workspaceId`, refuse
 * with the same 403 `wrong_workspace` `requireWorkspaceMember` answers. This is the one place the
 * check lives for every handler that reads its workspace through `readQuery` or `readJson`, so a
 * handler that ties the caller to the workspace by actor id alone (`assertMemberClaim`,
 * `memberIdForActor`) cannot be reached across the pin by an owner's key. It does nothing for a
 * session, which is not pinned, and nothing before `requirePrincipal` has run on the request.
 */
function holdKeyToItsWorkspace(req: Request, input: unknown): void {
  const principal = principalOf(req)
  if (principal === null || principal.via !== 'api_key') return
  // The raw input, not the parsed value: a schema default (`workspaceId` falls back to 'default' on
  // the library governance route) is not a workspace the caller named, and must not be refused.
  const named = (input as { workspaceId?: unknown } | null)?.workspaceId
  if (typeof named === 'string' && named !== principal.workspaceId)
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
}

/**
 * Parse a request body as JSON and validate it with the given schema - zod, or any validator
 * that exposes the `safeParse` shape above.
 * Throws ApiError(400) with flattened issues as `detail` on a malformed or invalid body, and
 * ApiError(413) when the body is over `maxBytes` (default {@link DEFAULT_JSON_BODY_BYTES}).
 */
export type { JsonBodySchema }

export async function readJson<T>(
  req: Request,
  schema: JsonBodySchema<T>,
  opts: { maxBytes?: number } = {},
): Promise<T> {
  const text = await readBodyText(req, opts.maxBytes ?? DEFAULT_JSON_BODY_BYTES)
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    // Coded, not only described: a client can tell "not JSON" from "wrong fields" without parsing
    // the sentence, which is the same contract the reading handlers already answer with.
    throw new ApiError(400, INVALID_JSON_MESSAGE, undefined, INVALID_JSON_CODE)
  }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    throw new ApiError(
      400,
      INVALID_BODY_MESSAGE,
      parsed.error.issues.map((issue) => ({
        path: issue.path.map(String).join('.'),
        message: issue.message,
      })),
      INVALID_BODY_CODE,
    )
  }
  holdKeyToItsWorkspace(req, raw)
  return parsed.data
}

/**
 * Validate a request's query string with a zod schema (zod at every boundary).
 * Params arrive as strings — use `z.coerce.number()` for numbers. Empty values
 * (`?limit=`) are dropped so `.optional()` / `.default()` apply instead of
 * coercing '' to 0. Throws ApiError(400) with flattened issues on failure.
 */
export function readQuery<T>(req: Request, schema: z.ZodType<T>): T {
  const params: Record<string, string> = {}
  for (const [key, value] of new URL(req.url).searchParams) {
    if (value !== '') params[key] = value
  }
  const parsed = schema.safeParse(params)
  if (!parsed.success) {
    throw new ApiError(
      400,
      INVALID_QUERY_MESSAGE,
      parsed.error.issues.map((issue) => ({
        path: issue.path.map(String).join('.'),
        message: issue.message,
      })),
      INVALID_QUERY_CODE,
    )
  }
  holdKeyToItsWorkspace(req, params)
  return parsed.data
}

/**
 * JSON error response with a consistent `{ error, detail?, code? }` shape.
 *
 * The message and the detail are redacted here, once, for the same reason
 * `server/handlers/errors.ts` redacts: a caught error's message is written by whatever threw it - a
 * driver, a fetch, a parser - and can carry a token, a session id or a passphrase to the client
 * (PRM-078 rule 2). Doing it in the helper rather than at 51 call sites means a new caller inherits
 * it, and a caller that already passed `safeMessage(err)` is unaffected because redacting redacted
 * text changes nothing.
 */
export function jsonError(
  status: number,
  message: string,
  detail?: unknown,
  code?: string,
): Response {
  return Response.json(
    {
      error: redactText(message),
      ...(detail !== undefined ? { detail: redactValue(detail) } : {}),
      ...(code !== undefined ? { code } : {}),
    },
    { status },
  )
}

/**
 * Normalize a route context so handlers are runtime-neutral. Next.js 15+/16
 * passes `{ params: Promise<...> }`; other callers (tests, a future worker
 * runtime, direct handler invocation) may pass `{ params: {...} }` synchronously
 * or no context at all. Thenable `params` are awaited; anything else — including
 * `undefined` — passes through untouched. Handlers that `await ctx.params` work
 * with every shape, because `await` on a plain value is a no-op.
 */
export async function normalizeRouteContext<C>(context: C): Promise<C> {
  if (context === undefined || context === null) return context
  const params = (context as { params?: unknown }).params
  if (
    params !== undefined &&
    params !== null &&
    typeof (params as PromiseLike<unknown>).then === 'function'
  ) {
    return { ...(context as object), params: await params } as C
  }
  return context
}

/**
 * Wrap a route handler: ApiError → its status, CardNotFoundError → 404,
 * ValidationError → 400, RateLimitedError → 429, NoSeatError → 409,
 * everything else → sanitized 500 (`{error:"Internal error"}`)
 * with the real error logged via console.error. The wrapped handler is a pure
 * Request→Response function (no next/server import), so the same function can
 * serve from a Next.js route OR a non-Node runtime; the 2nd argument is
 * normalized via {@link normalizeRouteContext} before the handler sees it.
 */
/**
 * The wrapped handler's call signature. A handler that declares no context
 * (C stays `unknown`) can be called with just the request — tests, the hub
 * registry and scripts do; a handler that needs `{ params }` keeps the
 * context argument required.
 */
export type WrappedRoute<C> = unknown extends C
  ? (req: Request, context?: unknown) => Promise<Response>
  : (req: Request, context: C) => Promise<Response>

/**
 * The seam every handler in the app is created through (T4). A handler made by a factory at
 * runtime - `withRoute` inside a loop, a helper that returns a route, a module that builds its
 * handlers from a table - has no route file of its own to read, so a sweep that walks `app/api`
 * cannot see it. It is still reachable and still answers requests, so it needs to be findable by
 * something other than its filename.
 *
 * The marker is a `Symbol.for` key, the same convention as the pinned-fetch and pinned-sender
 * marks, so a sweep can import a module, look at each exported function, and ask
 * `isRouteHandler` without the module cooperating: the symbol is global, and the property is
 * non-enumerable so it never shows up in a spread, a JSON body or a `for..in`.
 */
const ROUTE_HANDLER = Symbol.for('learning-hub.route-handler')

export interface RouteHandlerMark {
  /** The factory that created this function. */
  factory: 'withRoute' | 'withRoute-adapter'
}

/** True for any function created by `withRoute`, wherever it was created and whatever exports it. */
export function isRouteHandler(value: unknown): value is WrappedRoute<unknown> {
  return typeof value === 'function' && Reflect.get(value, ROUTE_HANDLER) !== undefined
}

/**
 * Mark a function that adapts a handler without being created by `withRoute` - the thin wrappers
 * that add a header or reshape the context around an already-wrapped handler. They answer requests
 * like any other route, so a sweep has to find them too, and they must say plainly that they are an
 * adapter rather than the factory, because an adapter is the one place a method can be dropped.
 */
export function markRouteHandler<T extends (...args: never[]) => unknown>(
  fn: T,
  factory: RouteHandlerMark['factory'] = 'withRoute-adapter',
): T {
  Object.defineProperty(fn, ROUTE_HANDLER, {
    value: { factory } satisfies RouteHandlerMark,
    enumerable: false,
    configurable: false,
    writable: false,
  })
  return fn
}

/** The mark on a handler, or null for a function that did not come from a factory. */
export function routeHandlerMark(value: unknown): RouteHandlerMark | null {
  if (!isRouteHandler(value)) return null
  return (value as unknown as Record<symbol, RouteHandlerMark>)[ROUTE_HANDLER] ?? null
}

/**
 * Crash capture, loaded on demand.
 *
 * This module is also in the hub worker's browser graph, and a crash reporter has no business in a
 * browser bundle: the import only happens on the server, and only when a route has already failed
 * (or a trace is on). A failed import leaves capture null and the request unaffected.
 */
type CrashCapture = typeof import('@/server/crash-capture')
let captureModule: Promise<CrashCapture | null> | null = null
function crashCapture(): Promise<CrashCapture | null> {
  if (typeof window !== 'undefined') return Promise.resolve(null)
  captureModule ??= import('@/server/crash-capture').catch(() => null)
  return captureModule
}

/** Traces are off unless the operator sets a rate; 1% is the plan's default when they do. */
const tracesOn =
  typeof process !== 'undefined' && Number(process.env.GLITCHTIP_TRACES_SAMPLE_RATE ?? 0) > 0

export function withRoute<C = unknown>(
  handler: (req: Request, context: C) => Promise<Response>,
): WrappedRoute<C> {
  const wrapped = async (req: Request, context: C): Promise<Response> => {
    const startedAt = Date.now()
    const path = new URL(req.url).pathname
    // Every route is timed here, once, so a slow screen can be traced to a handler
    // without adding instrumentation to each one.
    const finish = (response: Response): Response => {
      const ms = Date.now() - startedAt
      recordRouteTiming({
        path,
        method: req.method,
        ms,
        status: response.status,
        at: new Date(startedAt).toISOString(),
      })
      if (tracesOn)
        void crashCapture().then((capture) =>
          capture?.recordServerTransaction({
            route: path,
            method: req.method,
            ms,
            status: response.status,
          }),
        )
      return response
    }
    try {
      const response = await handler(req, await normalizeRouteContext(context))
      // A key is admitted by identity, and what it may do is the scopes it was minted with. A
      // handler that came back without anything reading those scopes treated the key as its owner,
      // so the answer is refused here - at the end of the request, where every helper has had its
      // chance to name the capability. Refusing at identity resolution instead saw "nothing named
      // yet" on every request and refused every key everywhere (#5718).
      const principal = principalOf(req)
      if (principal?.via === 'api_key' && !wasCapabilityChecked(principal))
        throw new ApiError(403, 'This route does not accept keys', undefined, 'key_route_ungated')
      return finish(response)
    } catch (err) {
      if (err instanceof ApiError)
        return finish(jsonError(err.status, err.message, err.detail, err.code))
      // A repo that names its cause carries the status with it (#6601). The headless server has
      // answered these from the code since #7886, but this boundary only ever knew classes, so the
      // same refusal was a 404 there and a 500 in the app and a converted family landed on one
      // surface. A code the table does not name is a bug in the repo rather than the caller's
      // mistake, so it falls through to the 500 path below and is logged with everything else.
      if (err instanceof RepoError) {
        const status = repoErrorStatus(err.code)
        if (status !== null) return finish(jsonError(status, err.message, undefined, err.code))
      }
      // The page family has carried a code since before #6601 and nothing mapped it, so every page
      // refusal answered 500 and two handlers worked around it by hand (#7941). Same rule as the
      // repos: a code the table does not name - `slug_exhausted` today - is a fault, not the
      // caller's mistake, so it falls through to the 500 path and is logged there.
      if (err instanceof PageError) {
        const status = repoErrorStatus(err.code)
        if (status !== null) return finish(jsonError(status, err.message, undefined, err.code))
      }
      // The next coded families (#6601), one check because they share the shape: a class with a
      // stable `code` and a table entry, whose handlers already map it by hand. The table carries
      // the answer those handlers give, so this changes only the routes that had no map at all.
      const coded = codedRefusal(err)
      if (coded !== null)
        return finish(
          jsonError(coded.status, (err as Error).message, undefined, coded.code),
        )
      // A graph preset names its refusal in `problem` rather than `code` (#6601). Same rule as the
      // rest of the table: absent, forbidden, taken and capped answer a status, and a problem the
      // table does not name keeps the 500 path.
      if (err instanceof PresetError) {
        const status = repoErrorStatus(err.problem)
        if (status !== null) return finish(jsonError(status, err.message, undefined, err.problem))
      }
      // Four classes carry their answer without a table (#6601). A marketplace refusal states its own
      // status; a gate refusal is 422 and a design conflict or limit is 409, which is what the
      // marketplace and designs handlers already answer. No code goes in the envelope because none of
      // these classes has one to give.
      if (err instanceof MarketplaceStateError) return finish(jsonError(err.status, err.message))
      if (err instanceof MarketplaceGateError) return finish(jsonError(422, err.message))
      if (err instanceof DesignConflictError || err instanceof DesignLimitError)
        return finish(jsonError(409, err.message))
      // Two more pairs whose answer is uniform (#6601): the validation refusal is 400 and the cap is
      // 409, exactly as the context and interference handlers answer them. Neither carries a machine
      // code, and one invented here would have no consumer - a screen keys off the message today.
      if (err instanceof ContextValidationError || err instanceof InterferenceValidationError)
        return finish(jsonError(400, err.message))
      if (err instanceof ContextLimitError || err instanceof InterferenceLimitError)
        return finish(jsonError(409, err.message))
      // Seven classes that carry their own answer (#6601): a `status` on the error, or a problem whose
      // status the one handler that maps it already fixes. Each branch copies that handler, including
      // the words it chooses - an access refusal says only "Not allowed" there, so it says only that
      // here too, and the reason travels as the code the surface already keys off.
      if (
        err instanceof PackConflictError ||
        err instanceof LayoutConflictError ||
        err instanceof ReportConflictError
      )
        return finish(jsonError(err.status, err.message))
      if (err instanceof AccessRefusal)
        return finish(jsonError(err.status, 'Not allowed', undefined, err.reason))
      if (err instanceof UndoConflictError) return finish(jsonError(409, err.message))
      if (err instanceof ItemNotPurchasableError)
        return finish(
          jsonError(
            409,
            'That item cannot be purchased.',
            { itemId: err.itemId, reason: err.reason },
            'not_purchasable',
          ),
        )
      if (err instanceof CanvasViewError) {
        const status = err.problem === 'cap' || err.problem === 'name-taken' ? 409 : 400
        return finish(jsonError(status, err.message, undefined, err.problem))
      }
      if (err instanceof CardNotFoundError) return finish(jsonError(404, err.message))
      // The code is additive (#2901 follow-up): a ValidationError without one answers exactly as it
      // always did, and the two refusals a members screen has to explain now carry one.
      if (err instanceof ValidationError)
        return finish(jsonError(400, err.message, undefined, err.code))
      // A handler that parses a query with `schema.parse` throws this. It is the caller's input,
      // not a fault, so it answers 400 like `readJson` does (the message names fields, not values).
      if (err instanceof ZodError) return finish(jsonError(400, 'Invalid request'))
      // PRM-025 rule 3 / PRM-029 rule 5: the invite guards answer in their own codes.
      if (err instanceof RateLimitedError) {
        return finish(jsonError(429, err.message, { retryAfterSeconds: err.retryAfterSeconds }))
      }
      if (err instanceof NoSeatError)
        return finish(jsonError(409, err.message, undefined, err.code))
      // Spec 11 PRM-101 and PRM-106: a taken handle or address, a refused merge
      // and a full seat cap are conflicts, and each carries its own code.
      if (
        err instanceof HandleTakenError ||
        err instanceof EmailTakenError ||
        err instanceof MergeRefusedError
      ) {
        return finish(jsonError(409, err.message, undefined, err.code))
      }
      // Spec 27.101: a route failure is logged as the five fields and a result code, never as the
      // error message, because a message can echo a request body.
      console.error(
        '[api] route error',
        JSON.stringify(
          logLine({
            itemId: new URL(req.url).pathname,
            action: 'api.route.error',
            actorId: 'anonymous',
            at: new Date().toISOString(),
            resultCode: errorCode(err),
          }),
        ),
      )
      // The envelope is what the caller sees. The stack is what nobody sees unless someone is
      // watching the dyno at that second, so it also goes to the crash collector, behind the same
      // configuration the client's reports go through and with no request body attached.
      void crashCapture().then((capture) =>
        capture?.reportServerError({
          error: err,
          route: path,
          method: req.method,
          component: 'withRoute',
        }),
      )
      return finish(jsonError(500, 'Internal error'))
    }
  }
  // The mark that makes a factory-created handler findable without a route file of its own.
  Object.defineProperty(wrapped, ROUTE_HANDLER, {
    value: { factory: 'withRoute' } satisfies RouteHandlerMark,
    enumerable: false,
    configurable: false,
    writable: false,
  })
  // Both branches of WrappedRoute accept (req, context: C); TS can't narrow a
  // conditional return type inside the body, hence the one assertion.
  return wrapped as WrappedRoute<C>
}
