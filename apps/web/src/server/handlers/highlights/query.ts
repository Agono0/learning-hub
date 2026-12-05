import { z } from 'zod'
import type { type AnnotationFilter } from '@learning-hub/core/annotations/filter'
import type { type AnnotationState } from '@learning-hub/core/annotations/types'
import { ApiError } from '@/lib/api'

const STATES: AnnotationState[] = ['new', 'kept', 'discarded']
const DAY = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'dates are YYYY-MM-DD')

const querySchema = z.object({
  states: z.string().optional(),
  card: z.enum(['linked', 'unlinked']).optional(),
  from: DAY.optional(),
  to: DAY.optional(),
  sourceId: z.coerce.number().int().positive().optional(),
})

/** Reads the shared highlight filter from a URL. Unknown state names are a 400, not ignored. */
export function filterFromUrl(url: URL): AnnotationFilter {
  const raw = Object.fromEntries(url.searchParams)
  const parsed = querySchema.safeParse(raw)
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? 'invalid filter')
  const states = parsed.data.states
    ? (parsed.data.states.split(',').filter(Boolean) as AnnotationState[])
    : undefined
  if (states?.some((s) => !STATES.includes(s)))
    throw new ApiError(400, 'states must be new, kept or discarded')
  const { card, from, to, sourceId } = parsed.data
  return { states, card, from, to, sourceId }
}
