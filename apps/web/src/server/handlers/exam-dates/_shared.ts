/**
 * Route id plumbing for the exam date and academic calendar handlers. Same
 * shape as the exam profile handlers: `[id]` segments arrive as a promise of
 * params.
 */
export type IdContext = { params: Promise<{ id: string }> }

/** The positive integer id of a route, or null when it is not one. */
export async function routeId(ctx: IdContext): Promise<number | null> {
  const id = Number((await ctx.params).id)
  return Number.isInteger(id) && id > 0 ? id : null
}
