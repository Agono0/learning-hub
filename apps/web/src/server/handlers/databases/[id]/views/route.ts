import { z } from 'zod'
import { changeStoredView } from '@learning-hub/db'
import type { DatabaseView } from '@learning-hub/core/databases/index'
import { readJson, withRoute } from '@/lib/api'
import { databaseAction, databaseScope, entityId, name, type DatabaseContext } from '../../route'
const layout = z.enum(['table', 'board', 'calendar', 'timeline', 'chart'])
const view = z
  .object({
    id: entityId,
    name,
    layout,
    position: z.string().max(100),
    config: z
      .object({
        version: z.literal(1),
        visiblePropertyIds: z.array(entityId).max(100),
        filter: z.unknown(),
        sorts: z
          .array(z.object({ propertyId: entityId, direction: z.enum(['asc', 'desc']) }).strict())
          .max(100),
        groupBy: entityId.nullable(),
        showNewProperties: z.boolean(),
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
      })
      .strict(),
  })
  .strict()
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('add'), name, layout, groupBy: entityId.optional() }).strict(),
  z.object({ action: z.literal('update'), view }).strict(),
  z.object({ action: z.literal('duplicate'), id: entityId }).strict(),
  z.object({ action: z.literal('delete'), id: entityId }).strict(),
  z.object({ action: z.literal('default'), id: entityId }).strict(),
  z
    .object({ action: z.literal('convert'), id: entityId, layout, groupBy: entityId.optional() })
    .strict(),
])
export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  const input = await readJson(req, schema)
  // Recursive filter grammar is bounded and checked by core before persistence.
  return databaseAction(() =>
    Response.json({
      database: {
        ...changeStoredView(
          id,
          databaseScope(req),
          input as
            Exclude<typeof input, { action: 'update' }> | { action: 'update'; view: DatabaseView },
        ),
        rows: [],
      },
    }),
  )
})
