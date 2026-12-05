/**
 * Reads a request body as raw bytes, counting while it streams. Returns null as soon as the
 * running total exceeds `maxBytes`; the rest of the stream is cancelled, never buffered.
 */
export async function readBytesCapped(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array | null> {
  if (!request.body) return new Uint8Array(0)
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined)
      return null
    }
    chunks.push(value)
  }
  const all = new Uint8Array(total)
  let off = 0
  for (const c of chunks) {
    all.set(c, off)
    off += c.byteLength
  }
  return all
}

/** Default cap for small JSON control bodies (create room, join, register key, stats). */
export const JSON_BODY_MAX_BYTES = 16 * 1024

export type CappedJson = { ok: true; value: unknown } | { ok: false; status: 400 | 413 }

/**
 * Reads a JSON body without buffering more than `maxBytes`. 413 when over the cap, 400 when it
 * is not valid JSON. An empty body is `{ ok: true, value: null }`.
 */
export async function readJsonCapped(
  request: Request,
  maxBytes: number = JSON_BODY_MAX_BYTES,
): Promise<CappedJson> {
  const bytes = await readBytesCapped(request, maxBytes)
  if (bytes === null) return { ok: false, status: 413 }
  if (bytes.byteLength === 0) return { ok: true, value: null }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(bytes)) }
  } catch {
    return { ok: false, status: 400 }
  }
}
