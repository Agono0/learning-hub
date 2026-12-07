/**
 * The one place a handler turns a failure into a response body (PRM-078 rule 2). Every error
 * envelope goes through here so a detail object or a message cannot carry a token, a session id
 * or a passphrase to the client.
 */
import { redactText, redactValue } from '@learning-hub/core/permissions/redact'

export interface ErrorEnvelope {
  error: string
  code?: string
  detail?: unknown
}

/** A JSON error response with the message and the detail redacted. */
export function errorJson(envelope: ErrorEnvelope, status = 400): Response {
  const body: Record<string, unknown> = { error: redactText(envelope.error) }
  if (envelope.code) body.code = envelope.code
  if (envelope.detail !== undefined) body.detail = redactValue(envelope.detail)
  return Response.json(body, { status })
}

/** The message of an unknown error, redacted, for the cases that only carry a sentence. */
export function safeMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err)
  return redactText(raw)
}
