/**
 * A canonical item a request names, or a refusal that says which ids exist (#5851).
 *
 * Every route in the cognitive area ended its lookup with `?? <canonical>[0]!`, so an id that
 * named nothing answered 200 describing the *first* canonical item: the handler ran against a
 * different lab, suite, passage or scenario than the caller named, and where the response echoed
 * an id it echoed the substituted one. A client had no way to tell the substitution happened.
 *
 * The schema's `.default()` still supplies an id when the caller omits the field - that is the
 * field's own default and it names a real item. An id the caller *sent* has to exist.
 *
 * The refusal matches the one the anchored and contrasting routes already answer (#5867): status
 * 404, `code: unknown_id`, and the known ids in the message. It adds `detail: { kind, known }` so a
 * client can retry against the real set without parsing the sentence. Those five landed sites carry
 * no `detail` yet; giving them one is a follow-up, not part of this change.
 */
import { ApiError } from '../http'

/**
 * 404 for an id that names nothing, carrying the ids that do.
 *
 * `kind` names the family in the message ("threshold concept", "text passage"), `known` is every id
 * the canonical set holds, in registry order, and the same pair rides in `detail`.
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
 * `key` is the field that carries the id: `id` almost everywhere, `domainId` on a knowledge space
 * and `stateId` on one of its states.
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
