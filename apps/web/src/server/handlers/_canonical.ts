/**
 * A canonical item a request names, or a 404 that says which ids exist (#5851).
 *
 * The studio handlers under `handlers/*\/route.ts` ended every canonical lookup with
 * `?? <canonical>[0]!`, so a POST naming an id that does not exist answered 200 describing the
 * *first* canonical item: the handler scored a submission against a different scenario, ran a
 * simulation on a different model, and echoed the substituted id back in `scenarioId` /
 * `passageId` / `suiteId`. A caller had no way to tell the substitution happened, which is worse
 * than a 500 - nothing downstream can flag a well-formed answer about the wrong scenario.
 *
 * The schema's `.default()` still supplies an id when the caller omits the field: that is the
 * field's own default and it names a real item, so it resolves here. An id the caller *sent* has
 * to exist.
 *
 * This is the sibling of `apps/server/src/routes/_canonical.ts`, which does the same for the
 * server routes. It is a copy rather than an import because the two runtimes each carry their own
 * `ApiError` class (this one from `@/lib/api`, whose `withRoute` turns a throw into the response);
 * sharing one module would mean one error class across both, which is a bigger change than the
 * refusal this fixes. The envelope is the same on both: status 404, `code: unknown_id`, the ids in
 * the message, and `detail: { kind, known }` so a client can retry against the real set without
 * parsing the sentence.
 */
import { ApiError } from '@/lib/api'

/**
 * 404 for an id that names nothing, carrying the ids that do.
 *
 * `kind` names the family in the message ("text passage", "zpd scenario"), `known` is every id the
 * canonical set holds, in registry order, and the same pair rides in `detail`.
 */
export function unknownId(kind: string, id: string, known: readonly string[]): ApiError {
  return new ApiError(
    404,
    `Unknown ${kind}: ${id}. Known: ${known.join(', ')}.`,
    { kind, known },
    'unknown_id',
  )
}

/**
 * The item whose key equals `id`, or {@link unknownId}.
 *
 * `key` is the field that carries the id: `id` almost everywhere, `domainId` on a knowledge space.
 */
export function canonicalOr404<T>(
  items: readonly T[],
  id: string,
  kind: string,
  key: (item: T) => string = (item) => (item as { id: string }).id,
): T {
  const hit = items.find((item) => key(item) === id)
  if (hit) return hit
  throw unknownId(kind, id, items.map(key))
}
