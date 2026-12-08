import { z } from 'zod'
import { createStoredDatabase, listStoredDatabases } from '@learning-hub/db/repos/databases'
import { DatabaseError } from '@learning-hub/core/databases/index'
import { PageError } from '@learning-hub/core/pages/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import type { CapabilityId } from '@learning-hub/core/workspace/capabilities'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

export const entityId = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/)
export const name = z.string().trim().min(1).max(4096)
export const propertyConfig = z
  .object({
    options: z
      .array(
        z
          .object({
            id: z.string().min(1).max(100),
            label: z.string().min(1).max(200),
            color: z.string().max(32),
          })
          .strict(),
      )
      .max(1000)
      .optional(),
    format: z.enum(['plain', 'percent', 'currency']).optional(),
    decimals: z.number().int().min(0).max(20).optional(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .optional(),
    formula: z.string().max(100000).optional(),
    relationId: entityId.optional(),
    cardinality: z.enum(['one', 'many']).optional(),
    targetPropertyId: entityId.optional(),
    aggregation: z
      .enum([
        'count_all',
        'count_values',
        'count_unique',
        'count_empty',
        'count_not_empty',
        'percent_empty',
        'percent_not_empty',
        'sum',
        'mean',
        'median',
        'min',
        'max',
        'earliest',
        'latest',
        'range',
        'percent_checked',
        'show_values',
      ])
      .optional(),
    /** Soft in the grid, hard in forms and the API (DBS-464). */
    required: z.boolean().optional(),
    /** Values must be distinct across the database (DBS-465). */
    unique: z.boolean().optional(),
    /** Per-property validation rules, capped like the core evaluator (DBS-466). */
    rules: z
      .array(
        z
          .object({
            kind: z.enum([
              'min_length',
              'max_length',
              'pattern',
              'min',
              'max',
              'earliest',
              'latest',
              'domain',
            ]),
            value: z.union([z.string().max(200), z.number().finite()]),
            messages: z.record(z.string(), z.string().max(200)).optional(),
          })
          .strict(),
      )
      .max(10)
      .optional(),
  })
  .strict()
export const cell = z.union([
  z.string().max(100000),
  z.number().finite(),
  z.boolean(),
  z.array(z.string().max(100)).max(1000),
  z
    .object({
      start: z.string().max(40),
      end: z.string().max(40).optional(),
      hasTime: z.boolean(),
      tz: z.string().max(100).optional(),
    })
    .strict(),
  z.null(),
])
export type DatabaseContext = { params: Promise<{ id: string }> }

/** Reads need `row.read`; anything that can change a database needs `row.write`. */
function databaseCapability(method: string): 'row.read' | 'row.write' {
  const m = method.toUpperCase()
  return m === 'GET' || m === 'HEAD' || m === 'OPTIONS' ? 'row.read' : 'row.write'
}

/**
 * The workspace this request names, checked, and the capability the request needs.
 *
 * `requirePrincipal` on its own admitted a key on identity: the seat check below answers for the
 * key's owner, who holds a seat in every live workspace, so the scopes the key was minted with bound
 * nothing on any of the 41 method handlers this helper guards. The capability comes from the method,
 * not from the caller's seat - the treatment `pageScope` got in #3371 - so a mutating request needs a
 * key that may write, whatever route it is, and a read needs a key that may read.
 *
 * `row.read` and `row.write` are capabilities of their own, because a row is not a page. No scope
 * grants either of them yet, so until one does a key is refused every database route: the mapping
 * from a scope to these two is a product decision and is not guessed here.
 *
 * A POST that only reads (`query`, `export`, `chart`, `calendar`, `timeline`) therefore needs a key
 * that may write. That is the safe direction on purpose: the method is the one fact a call site
 * cannot forget, and a route that reads through a POST is given its own argument the day one is
 * needed. `query`, `chart` and `timeline` take it: each passes the capability it needs, because a
 * query that arrives as a POST is still a read, and the override lives at the call site rather than
 * in this function so the other handlers keep the rule that is right for them. `export-audit` passes
 * `audit.read`, because what it reads is the audit log and one id for one thing.
 */
export function databaseScope(req: Request, capability?: CapabilityId): string {
  // `allowMember` is what makes the seat check below reachable for a member: without it
  // `requirePrincipal` refuses a non-owner session at the member arm (`actor_not_owner`) before the
  // workspace id is parsed, so `requireWorkspaceMember` never ran for a member on any route in this
  // directory (#7567). The order is now the one the ruling asks for: the member arm admits, the
  // seat check refuses a workspace the caller holds no seat in, and the capability decides what the
  // seat may do - `row.read` for a read, `row.write` for anything that changes a table.
  const principal = requirePrincipal(req, {
    capability: capability ?? databaseCapability(req.method),
    allowMember: true,
  })
  const parsed = entityId.safeParse(new URL(req.url).searchParams.get('workspaceId'))
  if (!parsed.success) throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, parsed.data)
  return parsed.data
}
export async function databaseAction<T>(fn: () => T | Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof DatabaseError || error instanceof PageError) {
      // A refusal written for the person carries a catalog key beside its English message
      // (`DatabaseError.messageKey`, #3391). The key travels with the code so the other end can put
      // the sentence in the reader's language; a refusal with no key answers exactly as it did.
      const messageKey = error instanceof DatabaseError ? error.messageKey : undefined
      throw new ApiError(
        error.code.endsWith('not_found') ||
          ['not_found', 'workspace_unavailable'].includes(error.code)
          ? 404
          : error.code === 'locked'
            ? 409
            : 400,
        error.message,
        { code: error.code, ...(messageKey ? { messageKey } : {}) },
      )
    }
    throw error
  }
}
export const GET = withRoute(async (req: Request) => {
  const workspaceId = databaseScope(req)
  return databaseAction(() => Response.json({ databases: listStoredDatabases(workspaceId) }))
})
export const POST = withRoute(async (req: Request) => {
  const workspaceId = databaseScope(req)
  const input = await readJson(req, z.object({ title: name }).strict())
  return databaseAction(() =>
    Response.json({ database: createStoredDatabase({ ...input, workspaceId }) }, { status: 201 }),
  )
})

export const viewConfigInput = z
  .object({
    version: z.literal(1),
    visiblePropertyIds: z.array(entityId).max(100),
    filter: z.unknown(),
    sorts: z
      .array(
        z
          .object({
            propertyId: entityId,
            direction: z.enum(['asc', 'desc']),
            locale: z.string().min(1).max(35).optional(),
          })
          .strict(),
      )
      .max(8),
    groupBy: entityId.nullable(),
    showNewProperties: z.boolean(),
    emptiesFirst: z.boolean().optional(),
    table: z
      .object({
        columnWidths: z.record(entityId, z.number().int().min(60).max(600)),
        pinnedPropertyIds: z.array(entityId).max(2),
        rowHeight: z.enum(['compact', 'default', 'tall']),
        wrapCells: z.boolean(),
      })
      .strict()
      .optional(),
    list: z
      .object({
        showPropertyIds: z.array(entityId).max(3),
        density: z.enum(['compact', 'default']),
      })
      .strict()
      .optional(),
    timeline: z
      .object({
        datePropertyId: entityId.nullable(),
        zoom: z.enum(['day', 'week', 'month', 'quarter']),
        showToday: z.boolean(),
      })
      .strict()
      .optional(),
    chart: z
      .object({
        chartType: z.enum(['bar', 'line', 'donut', 'number']),
        groupPropertyId: entityId.nullable(),
        metricPropertyId: entityId.nullable(),
        aggregation: z.enum(['count', 'sum', 'average', 'min', 'max']),
        dateGranularity: z.enum(['day', 'week', 'month', 'year']),
      })
      .strict()
      .optional(),
    calendar: z
      .object({ datePropertyId: entityId.nullable(), mode: z.enum(['month', 'agenda']) })
      .strict()
      .optional(),
    gallery: z
      .object({
        coverPropertyId: entityId.nullable(),
        fit: z.enum(['cover', 'contain']),
        size: z.enum(['small', 'medium', 'large']),
        showPropertyIds: z.array(entityId).max(4),
      })
      .strict()
      .optional(),
    feed: z
      .object({
        datePropertyId: entityId.nullable(),
        showPropertyIds: z.array(entityId).max(4),
        order: z.enum(['newest', 'oldest']),
      })
      .strict()
      .optional(),
    form: z
      .object({
        fieldPropertyIds: z.array(entityId).max(100),
        requiredPropertyIds: z.array(entityId).max(100),
        labels: z.record(entityId, z.string().max(200)),
        thankYou: z.string().max(2000),
        publicLink: z.boolean(),
      })
      .strict()
      .optional(),
  })
  .strict()
