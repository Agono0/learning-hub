/**
 * Learning HUB server — HTTP helpers: body and query parsing and the error
 * envelope shared with the web app (`{ error, detail? }` + 400/404/500 mapping).
 *
 * The envelope, the body cap and the error mapping are core's
 * (`@learning-hub/core/platform-server/http`): the rules a client depends on are stated once and
 * this file is the part that needs a socket. It is deliberately NOT imported from apps/web, so this
 * package stays Next-free.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { validateTzOffsetQueryText } from '@learning-hub/core/platform-api-envelope'
import {
  INVALID_BODY_CODE,
  INVALID_BODY_MESSAGE,
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  INVALID_QUERY_CODE,
  INVALID_QUERY_MESSAGE,
  type JsonBodySchema,
  MAX_BODY_BYTES,
  PAYLOAD_TOO_LARGE_MESSAGE,
  PAYLOAD_TOO_LARGE_STATUS,
  checkBodySize,
  errorEnvelope,
  exceededBodyLimit,
  issueDetail,
  mapError,
} from '@learning-hub/core/platform-server/http'

/** HTTP-tagged error: handlers throw it; {@link sendError} turns it into a JSON response. */
export class ApiError extends Error {
  status: number
  detail?: unknown
  /** The machine code the wire body carries, e.g. `invalid_body`; omitted when the refusal has none. */
  code?: string

  constructor(status: number, message: string, detail?: unknown, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.code = code
  }
}

/** Serialize and send a JSON response with the right content type. */
export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  if (res.writableEnded) return
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

/** JSON error response with the consistent `{ error, detail?, code? }` envelope shape. */
export function jsonError(
  res: ServerResponse,
  status: number,
  message: string,
  detail?: unknown,
  code?: string,
): void {
  sendJson(res, status, errorEnvelope(message, detail, code))
}

/**
 * Read the request body as JSON and validate it with the given schema.
 * Throws ApiError(400) with flattened issues as `detail` on a malformed or invalid body, and
 * ApiError(413) when the body is over the byte limit (1 MiB unless `opts.maxBytes` raises it).
 */
export async function readJson<T>(
  req: IncomingMessage,
  schema: JsonBodySchema<T>,
  opts: { maxBytes?: number } = {},
): Promise<T> {
  const limit = opts.maxBytes ?? MAX_BODY_BYTES
  // Refuse on the declared length before reading a byte; the streamed count below still applies
  // because the header can be absent (chunked) or wrong.
  const declared = checkBodySize(req.headers['content-length'], limit)
  if (!declared.ok) {
    throw new ApiError(PAYLOAD_TOO_LARGE_STATUS, PAYLOAD_TOO_LARGE_MESSAGE)
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (exceededBodyLimit(size, limit)) {
      throw new ApiError(PAYLOAD_TOO_LARGE_STATUS, PAYLOAD_TOO_LARGE_MESSAGE)
    }
    chunks.push(chunk as Buffer)
  }
  let raw: unknown
  try {
    raw = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
  } catch {
    throw new ApiError(400, INVALID_JSON_MESSAGE, undefined, INVALID_JSON_CODE)
  }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    throw new ApiError(
      400,
      INVALID_BODY_MESSAGE,
      issueDetail(parsed.error.issues),
      INVALID_BODY_CODE,
    )
  }
  return parsed.data
}

/**
 * Read a timezone offset from the query string with the window the tree shares, without making the
 * offset a schema-library field inside a query object (#6934): the raw value is narrowed by the core
 * validator, so the decimal-digits rule stays in one place and this reader keeps its own envelope.
 * A missing parameter reads as no offset, the same as an empty one.
 */
export function readTzOffsetQuery(url: URL, param = 'tzOffset'): number {
  const result = validateTzOffsetQueryText(url.searchParams.get(param) ?? '')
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
 * Validate a URL's query string with the given schema (zod-coerced
 * primitives; query values are always strings). Throws ApiError(400) on failure.
 */
export function readQuery<T>(url: URL, schema: JsonBodySchema<T>): T {
  const raw = Object.fromEntries(url.searchParams.entries())
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    throw new ApiError(
      400,
      INVALID_QUERY_MESSAGE,
      issueDetail(parsed.error.issues),
      INVALID_QUERY_CODE,
    )
  }
  return parsed.data
}

/**
 * Map a thrown error to the error envelope: ApiError → its status,
 * CardNotFoundError → 404, ValidationError → 400, everything else → sanitized
 * 500 (`{error:"Internal error"}`) with the real error logged via console.error.
 * Never throws — webhook/handler failures must not take the server down.
 *
 * The mapping is core's `mapError`, which matches the classes by name; `ApiError`'s constructor sets
 * that name, so this keeps the `instanceof` semantics it replaced. A status-bearing error that is
 * not an ApiError stays a sanitized 500, which is the case that used to leak a message on the wire.
 */
export function sendError(res: ServerResponse, err: unknown): void {
  const mapped = mapError(err)
  if (mapped.sanitized) console.error('[server] unhandled route error:', err)
  jsonError(res, mapped.status, mapped.message, mapped.detail, mapped.code)
}
