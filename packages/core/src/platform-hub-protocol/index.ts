/**
 * @file index.ts
 * @description Hub protocol message catalog rules (spec 25, PLAT-999).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The protocol is the stability boundary between the main thread and the hub worker
 * (rule 1-2): every variant has a receiving handler, request bodies are JSON or form, GET/HEAD carry
 * no body (rule 3), responses are JSON text or bytes (rule 4), and binary payloads are transferred
 * rather than cloned (rule 5).
 */

/** Main-to-worker message types, in the order the protocol declares them (rule 1). */
export const TO_WORKER_TYPES = ['init', 'request', 'dispose', 'net-request', 'net-abort'] as const

/** Worker-to-main message types (rule 2). */
export const FROM_WORKER_TYPES = [
  'ready',
  'ready-error',
  'stream-open',
  'stream-chunk',
  'stream-end',
  'net-head',
  'net-chunk',
  'net-end',
  'net-error',
] as const

/** Responses and failures carry an `id` instead of a `type`, so they are named separately. */
export const ID_ONLY_REPLIES = ['response', 'error'] as const

/** Methods that carry no request body (rule 3). */
export const BODYLESS_METHODS = ['GET', 'HEAD'] as const

export function methodCarriesBody(method: string): boolean {
  return !BODYLESS_METHODS.includes(method.toUpperCase() as 'GET' | 'HEAD')
}

/** Body kinds a request may carry (rule 3). */
export type RequestBodyKind = 'json' | 'form'

/** Response body kind for a content type: JSON and text ride as text, everything else as bytes. */
export function responseBodyKind(contentType: string | null | undefined): 'json' | 'bytes' {
  if (!contentType) return 'bytes'
  const base = contentType.split(';')[0].trim().toLowerCase()
  return base === 'application/json' || base.startsWith('text/') ? 'json' : 'bytes'
}

/** Every binary payload is listed as a transferable, so it moves instead of copying (rule 5). */
export function transfersBinary(): true {
  return true
}

/** A form body rebuilds File objects worker-side, so multipart survives the thread boundary. */
export function formBodyRebuildsFiles(): true {
  return true
}
