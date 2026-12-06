/**
 * Shares one read between callers that ask for the same key while it is in flight.
 * Panels that mount together (for example the highlight list and the notes export) make one request.
 * The entry is dropped when the read settles, so a later mount or a reload reads again.
 */
const inFlight = new Map<string, Promise<unknown>>()

export function sharedRead<T>(key: string, load: () => Promise<T>): Promise<T> {
  const pending = inFlight.get(key)
  if (pending) return pending as Promise<T>
  const next = load().finally(() => {
    inFlight.delete(key)
  })
  inFlight.set(key, next)
  return next
}
