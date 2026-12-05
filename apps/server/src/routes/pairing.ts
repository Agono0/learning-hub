/**
 * Learning HUB headless server, device pairing mediator (spec 26).
 *
 * Two installs have separate databases, so a short code needs a place both can reach. This is that place when
 * both devices point at the same server. The rules live in `@learning-hub/core/device-discovery`
 * (pairing-exchange); this file only holds the records in memory and maps them to HTTP.
 *
 *   POST /pairing/create   { device, fingerprint }          server makes the code and session id
 *   POST /pairing/claim    { code, device, fingerprint }    the other device types the code
 *   POST /pairing/status   { sessionId, deviceId }          state, the other device, its fingerprint
 *   POST /pairing/confirm  { sessionId, deviceId, fingerprint }  one side confirms the other's fingerprint
 *   POST /pairing/cancel   { sessionId, deviceId }          the creator backs out
 *
 * Records live in memory only, for minutes. A restart drops open pairings, which is the safe direction.
 * A completed exchange yields a device record for the pairing store and nothing else: this server never
 * issues a session, token or owner right from it. Limits are per remote address because the device id in a
 * body is client supplied and cannot key a rate limit.
 */
import { randomBytes } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'
import {
  cancelExchange,
  claimExchange,
  confirmExchange,
  createExchange,
  deviceDescriptorSchema,
  deviceIdSchema,
  emptyRateState,
  generatePairingCode,
  isExchangeLive,
  peerViewOf,
  type ExchangeRecord,
  type RateState,
} from '@learning-hub/core/device-discovery'
import { ApiError, readJson, sendJson } from '../http'
import type { Route } from './shared'

const MAX_OPEN_RECORDS = 1000
const fingerprintSchema = z.string().min(8).max(128)
const sessionIdSchema = z.string().min(16).max(64)

interface Entry {
  record: ExchangeRecord
  initiatorFingerprint: string
  claimerFingerprint: string | null
}

export interface PairingMediatorOptions {
  now?: () => number
  newSessionId?: () => string
  newCode?: () => string
}

export function createPairingMediator(options: PairingMediatorOptions = {}) {
  const now = options.now ?? (() => Date.now())
  const newSessionId = options.newSessionId ?? (() => randomBytes(16).toString('base64url'))
  const newCode = options.newCode ?? (() => generatePairingCode())
  const entries = new Map<string, Entry>()
  const createRates = new Map<string, RateState>()
  const claimRates = new Map<string, RateState>()

  function sweep(): void {
    // A completed pairing stays readable until it expires, so the device that confirmed first can still
    // fetch its result. Only cancelled or expired records go.
    const t = now()
    for (const [id, entry] of entries) {
      if (entry.record.state === 'cancelled' || t >= entry.record.expiresAtMs) entries.delete(id)
    }
  }

  function entryFor(sessionId: string): Entry {
    sweep()
    const entry = entries.get(sessionId)
    if (!entry) throw new ApiError(404, 'No such pairing')
    return entry
  }

  const retry = (ms?: number) => (ms === undefined ? undefined : Math.ceil(ms / 1000))

  return {
    async create(actor: string, input: { device: unknown; fingerprint: string }) {
      sweep()
      if (entries.size >= MAX_OPEN_RECORDS) throw new ApiError(503, 'Too many open pairings')
      const sessionId = newSessionId()
      const code = newCode()
      const made = await createExchange({
        sessionId,
        code,
        initiator: input.device,
        nowMs: now(),
        createRate: createRates.get(actor),
      })
      if (!made.ok) {
        if (made.reason === 'rate_limited') {
          throw new ApiError(429, 'Too many pairings started', {
            retryAfterSeconds: retry(made.retryAfterMs),
          })
        }
        throw new ApiError(400, 'Invalid device')
      }
      createRates.set(actor, made.createRate)
      entries.set(sessionId, {
        record: made.record,
        initiatorFingerprint: input.fingerprint.trim(),
        claimerFingerprint: null,
      })
      return { sessionId, code, expiresAtMs: made.record.expiresAtMs }
    },

    async claim(actor: string, input: { code: string; device: unknown; fingerprint: string }) {
      sweep()
      const result = await claimExchange({
        code: input.code,
        peer: input.device,
        nowMs: now(),
        records: [...entries.values()].map((e) => e.record),
        claimRate: claimRates.get(actor) ?? emptyRateState(),
      })
      claimRates.set(actor, result.claimRate)
      if (!result.ok) {
        if (result.reason === 'rate_limited') {
          throw new ApiError(429, 'Too many wrong codes', {
            retryAfterSeconds: retry(result.retryAfterMs),
          })
        }
        if (result.reason === 'self_pairing')
          throw new ApiError(400, 'A device cannot pair with itself')
        if (result.reason === 'already_claimed')
          throw new ApiError(409, 'This code was already used')
        // Wrong, unknown, expired and malformed codes read the same, so a caller learns nothing about records.
        throw new ApiError(404, 'Code not found or expired')
      }
      const entry = entries.get(result.record.sessionId)
      if (!entry) throw new ApiError(404, 'Code not found or expired')
      entry.record = result.record
      entry.claimerFingerprint = input.fingerprint.trim()
      return {
        sessionId: result.record.sessionId,
        peer: result.record.initiator,
        peerFingerprint: entry.initiatorFingerprint,
        expiresAtMs: result.record.expiresAtMs,
      }
    },

    status(input: { sessionId: string; deviceId: string }) {
      const entry = entryFor(input.sessionId)
      const { record } = entry
      const isInitiator = input.deviceId === record.initiator.deviceId
      const isClaimer = record.claimer?.deviceId === input.deviceId
      if (!isInitiator && !isClaimer) throw new ApiError(404, 'No such pairing')
      const peer = isInitiator ? record.claimer : record.initiator
      const peerFingerprint = isInitiator ? entry.claimerFingerprint : entry.initiatorFingerprint
      return {
        state: record.state,
        live: isExchangeLive(record, now()),
        expiresAtMs: record.expiresAtMs,
        peer,
        peerFingerprint: peer ? peerFingerprint : null,
        result: peerViewOf(record, input.deviceId),
      }
    },

    confirm(input: { sessionId: string; deviceId: string; fingerprint: string }) {
      const entry = entryFor(input.sessionId)
      const { record } = entry
      const isInitiator = input.deviceId === record.initiator.deviceId
      const announced = isInitiator ? entry.claimerFingerprint : entry.initiatorFingerprint
      // The user confirms the fingerprint they compared on screen. A different value is a refused pairing.
      if (announced !== null && announced !== input.fingerprint.trim()) {
        throw new ApiError(409, 'Fingerprint does not match the one the other device announced')
      }
      const result = confirmExchange(record, { ...input, nowMs: now() })
      if (!result.ok) {
        if (result.reason === 'expired') throw new ApiError(410, 'This pairing expired')
        if (result.reason === 'not_a_party') throw new ApiError(404, 'No such pairing')
        throw new ApiError(409, `Cannot confirm: ${result.reason}`)
      }
      entry.record = result.record
      return { state: result.record.state, result: peerViewOf(result.record, input.deviceId) }
    },

    cancel(input: { sessionId: string; deviceId: string }) {
      const entry = entryFor(input.sessionId)
      entry.record = cancelExchange(entry.record, input.deviceId)
      return { state: entry.record.state }
    },

    /** Test and diagnostics only. */
    size: () => entries.size,
  }
}

const mediator = createPairingMediator()

const actorOf = (req: IncomingMessage): string => req.socket?.remoteAddress ?? 'unknown'

const deviceBody = z.object({ device: deviceDescriptorSchema, fingerprint: fingerprintSchema })
const claimBody = deviceBody.extend({ code: z.string().min(1).max(32) })
const sessionBody = z.object({ sessionId: sessionIdSchema, deviceId: deviceIdSchema })
const confirmBody = sessionBody.extend({ fingerprint: fingerprintSchema })

function json(res: ServerResponse, body: unknown, status = 200): void {
  sendJson(res, status, body)
}

export const pairingRoutes: Route[] = [
  {
    method: 'POST',
    path: '/pairing/create',
    summary: 'Start a device pairing: returns a short code to show on this device',
    handler: async (req, res) =>
      json(res, await mediator.create(actorOf(req), await readJson(req, deviceBody)), 201),
  },
  {
    method: 'POST',
    path: '/pairing/claim',
    summary: 'Claim a pairing with the code shown on the other device',
    handler: async (req, res) =>
      json(res, await mediator.claim(actorOf(req), await readJson(req, claimBody))),
  },
  {
    method: 'POST',
    path: '/pairing/status',
    summary: 'State of a pairing and the other device, for the two parties',
    handler: async (req, res) => json(res, mediator.status(await readJson(req, sessionBody))),
  },
  {
    method: 'POST',
    path: '/pairing/confirm',
    summary: 'Confirm the other device fingerprint; completes when both sides have',
    handler: async (req, res) => json(res, mediator.confirm(await readJson(req, confirmBody))),
  },
  {
    method: 'POST',
    path: '/pairing/cancel',
    summary: 'Cancel an open pairing (creator only)',
    handler: async (req, res) => json(res, mediator.cancel(await readJson(req, sessionBody))),
  },
]
