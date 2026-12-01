/** Shared helpers for the one time secret routes (spec 27.55 and 27.99). */
export const ONE_TIME_ID = /^ots_[a-z0-9]+$/

/** The secret id from the path, or null when it is not one of ours. */
export function oneTimeId(req: Request): string | null {
  const parts = new URL(req.url).pathname.split('/').filter(Boolean)
  const at = parts.indexOf('one-time')
  const id = at === -1 ? undefined : parts[at + 1]
  return id && ONE_TIME_ID.test(id) ? id : null
}
