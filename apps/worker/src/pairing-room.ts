/**
 * PairingRoom Durable Object: ONE device pairing, named by the lookup key of its short code.
 *
 * INACTIVE GROUNDWORK. The worker only routes here when PAIRING_ENABLED is exactly "true" and the
 * PAIRING_ROOM binding exists. Both ship off; binding the object, adding it to a migration and turning the flag
 * on are the owner's decisions (and a deploy). Nothing in wrangler.toml changes with this file.
 *
 * The rules (code shape, expiry, claim once, confirm by both sides, hash-only lookup) come from
 * `@learning-hub/core/device-discovery`; this class stores the record and maps it to requests. A completed
 * pairing is a device record for the other install's pairing store. It is never a session, token or owner right.
 * The record is deleted from storage once it is terminal or expired.
 *
 * Limits: the object only sees guesses against its own code. Spreading guesses over many codes is stopped by
 * the worker's per-address limit (best effort, see rate-limit.ts) and by Cloudflare edge rules, not here.
 */
import {
  cancelExchange,
  claimExchange,
  confirmExchange,
  createExchange,
  deviceDescriptorSchema,
  deviceIdSchema,
  isExchangeLive,
  peerViewOf,
  type ExchangeRecord,
} from '@learning-hub/core/device-discovery'
import { z } from 'zod'
import { INVALID_BODY_MESSAGE } from '@learning-hub/core/platform-server/http'

const KEY = 'pairing'
const MAX_BODY_BYTES = 8 * 1024
const fingerprint = z.string().min(8).max(128)

interface Stored {
  record: ExchangeRecord
  initiatorFingerprint: string
  claimerFingerprint: string | null
}

export interface PairingRoomDeps {
  now?: () => number
}

const createBody = z.object({
  sessionId: z.string().min(16).max(64),
  code: z.string().min(1).max(32),
  device: deviceDescriptorSchema,
  fingerprint,
})
const claimBody = z.object({
  code: z.string().min(1).max(32),
  device: deviceDescriptorSchema,
  fingerprint,
})
const partyBody = z.object({ deviceId: deviceIdSchema })
const confirmBody = partyBody.extend({ fingerprint })

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
const fail = (status: number, error: string): Response => reply({ ok: false, error }, status)

async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T | Response> {
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) return fail(413, 'Payload too large')
  let raw: unknown
  try {
    raw = JSON.parse(text || '{}')
  } catch {
    return fail(400, 'Invalid JSON body')
  }
  const parsed = schema.safeParse(raw)
  return parsed.success ? parsed.data : fail(400, INVALID_BODY_MESSAGE)
}

export class PairingRoom {
  private readonly state: DurableObjectState
  private readonly now: () => number
  /** Tail of the serialized critical section (storage reads and writes are async). */
  private chain: Promise<unknown> = Promise.resolve()

  constructor(state: DurableObjectState, deps: PairingRoomDeps = {}) {
    this.state = state
    this.now = deps.now ?? (() => Date.now())
  }

  fetch(request: Request): Promise<Response> {
    const run = this.chain.then(() => this.handle(request))
    this.chain = run.catch(() => undefined)
    return run
  }

  private async load(): Promise<Stored | null> {
    const stored = await this.state.storage.get<Stored>(KEY)
    if (!stored) return null
    const { record } = stored
    const dead =
      record.state === 'cancelled' ||
      record.state === 'completed' ||
      this.now() >= record.expiresAtMs
    // Completed records stay readable until they expire so both sides can fetch the result.
    if (record.state !== 'completed' && dead) {
      await this.state.storage.delete(KEY)
      return null
    }
    if (record.state === 'completed' && this.now() >= record.expiresAtMs) {
      await this.state.storage.delete(KEY)
      return null
    }
    return stored
  }

  private async handle(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname
    if (request.method !== 'POST') return fail(405, 'Method not allowed')
    const stored = await this.load()

    if (path === '/create') {
      const body = await readBody(request, createBody)
      if (body instanceof Response) return body
      if (stored) return fail(409, 'Code in use')
      const made = await createExchange({
        sessionId: body.sessionId,
        code: body.code,
        initiator: body.device,
        nowMs: this.now(),
      })
      if (!made.ok) return fail(400, 'Invalid pairing request')
      await this.state.storage.put<Stored>(KEY, {
        record: made.record,
        initiatorFingerprint: body.fingerprint.trim(),
        claimerFingerprint: null,
      })
      return reply(
        { ok: true, sessionId: body.sessionId, expiresAtMs: made.record.expiresAtMs },
        201,
      )
    }

    if (path === '/claim') {
      const body = await readBody(request, claimBody)
      if (body instanceof Response) return body
      // One generic answer for missing, wrong, expired and malformed so nothing is learned about records.
      if (!stored) return fail(404, 'Code not found or expired')
      const result = await claimExchange({
        code: body.code,
        peer: body.device,
        nowMs: this.now(),
        records: [stored.record],
      })
      if (!result.ok) {
        if (result.reason === 'self_pairing') return fail(400, 'A device cannot pair with itself')
        if (result.reason === 'already_claimed') return fail(409, 'This code was already used')
        return fail(404, 'Code not found or expired')
      }
      await this.state.storage.put<Stored>(KEY, {
        ...stored,
        record: result.record,
        claimerFingerprint: body.fingerprint.trim(),
      })
      return reply({
        ok: true,
        sessionId: result.record.sessionId,
        peer: result.record.initiator,
        peerFingerprint: stored.initiatorFingerprint,
        expiresAtMs: result.record.expiresAtMs,
      })
    }

    if (!stored) return fail(404, 'No such pairing')
    const { record } = stored

    if (path === '/status') {
      const body = await readBody(request, partyBody)
      if (body instanceof Response) return body
      const isInitiator = body.deviceId === record.initiator.deviceId
      const isClaimer = record.claimer?.deviceId === body.deviceId
      if (!isInitiator && !isClaimer) return fail(404, 'No such pairing')
      const peer = isInitiator ? record.claimer : record.initiator
      return reply({
        ok: true,
        state: record.state,
        live: isExchangeLive(record, this.now()),
        expiresAtMs: record.expiresAtMs,
        peer,
        peerFingerprint: !peer
          ? null
          : isInitiator
            ? stored.claimerFingerprint
            : stored.initiatorFingerprint,
        result: peerViewOf(record, body.deviceId),
      })
    }

    if (path === '/confirm') {
      const body = await readBody(request, confirmBody)
      if (body instanceof Response) return body
      const isInitiator = body.deviceId === record.initiator.deviceId
      const announced = isInitiator ? stored.claimerFingerprint : stored.initiatorFingerprint
      if (announced !== null && announced !== body.fingerprint.trim()) {
        return fail(409, 'Fingerprint does not match the one the other device announced')
      }
      const result = confirmExchange(record, { ...body, nowMs: this.now() })
      if (!result.ok) {
        if (result.reason === 'expired') return fail(410, 'This pairing expired')
        if (result.reason === 'not_a_party') return fail(404, 'No such pairing')
        return fail(409, `Cannot confirm: ${result.reason}`)
      }
      await this.state.storage.put<Stored>(KEY, { ...stored, record: result.record })
      return reply({
        ok: true,
        state: result.record.state,
        result: peerViewOf(result.record, body.deviceId),
      })
    }

    if (path === '/cancel') {
      const body = await readBody(request, partyBody)
      if (body instanceof Response) return body
      const next = cancelExchange(record, body.deviceId)
      if (next.state === 'cancelled') await this.state.storage.delete(KEY)
      return reply({ ok: true, state: next.state })
    }

    return fail(404, 'Not found')
  }
}
