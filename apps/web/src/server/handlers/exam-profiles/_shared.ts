/**
 * Route id plumbing for the exam profile handlers. Same shape as the tasks
 * handlers: `[id]` segments arrive as a promise of params.
 */
export type IdContext = { params: Promise<{ id: string }> }

/** The positive integer profile id of a route, or null when it is not one. */
export async function examProfileId(ctx: IdContext): Promise<number | null> {
  const id = Number((await ctx.params).id)
  return Number.isInteger(id) && id > 0 ? id : null
}
