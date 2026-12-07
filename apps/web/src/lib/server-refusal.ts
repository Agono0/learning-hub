/**
 * A refusal the server named with a `code`, said in the person's language (#6445).
 *
 * A route that refuses with `new ApiError(status, message, detail, code)` means the code is the
 * contract and the message is not: the message is written for whoever reads logs and API responses,
 * in English, and it is the wrong thing to put in front of a reader of the Arabic catalog. The
 * class-1 shape this replaces is `data.error ?? t(...)`, where the English wins whenever the server
 * has something to say - which is exactly when the person most needs to understand it.
 *
 * The check is structural rather than `instanceof HubApiError`: a refusal that crossed the worker or
 * was rebuilt in a test still carries its `code`, and a duplicated module instance must not turn a
 * known refusal back into an unknown one.
 */

/** The refusal's code, when the error carries one. */
export function refusalCode(err: unknown): string | undefined {
  if (typeof err !== 'object' || err === null) return undefined
  const code = (err as { code?: unknown }).code
  return typeof code === 'string' && code !== '' ? code : undefined
}

/**
 * The catalog key for this refusal, or undefined when the code is unknown here. A caller passes its
 * own map and its own fallback sentence, so an unmapped code reads as the page's general failure
 * rather than as a raw server string.
 */
export function refusalKey(
  err: unknown,
  keys: Record<string, string | undefined>,
): string | undefined {
  const code = refusalCode(err)
  return code ? keys[code] : undefined
}

/** The same, for a response body that answered with `{ ok: false, code }` instead of throwing. */
export function refusalKeyForCode(
  code: unknown,
  keys: Record<string, string | undefined>,
): string | undefined {
  return typeof code === 'string' && code !== '' ? keys[code] : undefined
}
