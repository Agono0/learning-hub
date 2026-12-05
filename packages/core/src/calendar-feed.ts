/**
 * Subscribable calendar feed addresses.
 *
 * A phone or desktop calendar app cannot send a session cookie, so the feed has to carry its own
 * credential. That makes the address a secret, and a secret in a URL has to be revocable, rotatable
 * and unguessable, and it must not be readable from the database.
 *
 * So: 26 Crockford characters (130 bits), stored only as `sha256('calendar-feed\n' + token)`, shown
 * to its owner once when it is created or rotated, revocable at any time, and scoped to the parts of
 * the calendar the owner ticked. This module is pure; storage lives in
 * `@learning-hub/db` (`calendar_feed_tokens`) and the routes in
 * `apps/web/src/server/handlers/calendar-feed-tokens` and `calendar.ics/[token]`.
 */
import { sha256Hex } from './crypto-sync'

export const FEED_TOKEN_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const FEED_TOKEN_LENGTH = 26
/** 130 bits: nobody can find a live feed by trying addresses. */
export const FEED_TOKEN_BITS = Math.floor(Math.log2(FEED_TOKEN_ALPHABET.length)) * FEED_TOKEN_LENGTH
const TOKEN_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/

export function isValidFeedToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_RE.test(value)
}

/**
 * A fresh address, drawn from the platform's secure random source (`crypto.getRandomValues`), never
 * `Math.random`: a guessable address would undo the point of the token.
 *
 * Bytes at or above 224 are rejected and redrawn, so every one of the 32 characters is equally
 * likely (224 = 32 x 7) and the address carries the full 130 bits.
 */
export function newFeedToken(draw: (n: number) => Uint8Array = secureBytes): string {
  const size = FEED_TOKEN_ALPHABET.length
  const limit = size * 7
  let out = ''
  while (out.length < FEED_TOKEN_LENGTH) {
    for (const byte of draw(48)) {
      if (byte >= limit) continue
      out += FEED_TOKEN_ALPHABET[byte % size]
      if (out.length === FEED_TOKEN_LENGTH) break
    }
  }
  return out
}

function secureBytes(n: number): Uint8Array {
  const bytes = new Uint8Array(n)
  crypto.getRandomValues(bytes)
  return bytes
}

/** The stored form. The plaintext is never written down. */
export function feedTokenHash(token: string): string {
  return sha256Hex(`calendar-feed\n${token}`)
}

/** The address a calendar app subscribes to. */
export function feedAddress(token: string): string {
  return `/api/calendar.ics/${token}`
}

/** What a feed may contain. Each is ticked separately, so one link can be narrower than another. */
export const FEED_SCOPES = ['exams', 'plan', 'due'] as const
export type FeedScope = (typeof FEED_SCOPES)[number]

/** Exams are the reason most people subscribe, so a feed made without a choice carries exams only. */
export function defaultFeedScopes(): FeedScope[] {
  return ['exams']
}

/** The scopes a stored value may hold: known names only, deduplicated, in a stable order. */
export function normalizeFeedScopes(value: unknown): FeedScope[] {
  const list = Array.isArray(value) ? value : []
  const out: FeedScope[] = []
  for (const scope of FEED_SCOPES) {
    if (list.includes(scope) && !out.includes(scope)) out.push(scope)
  }
  return out.length > 0 ? out : defaultFeedScopes()
}

/** One feed address, as stored. `revokedAt` set means the address is history. */
export interface FeedTokenRecord {
  id: string
  label: string
  scopes: readonly FeedScope[]
  createdAt: number
  lastUsedAt: number | null
  revokedAt: number | null
  /** The hash this address replaced, so a rotation keeps its history in one place. */
  rotatedFromHash: string | null
  /**
   * The address, and only in the response that created or rotated it. A stored row reads back with
   * `null`, because only the hash is kept.
   */
  token: string | null
}

export function isFeedLive(record: Pick<FeedTokenRecord, 'revokedAt'>, _nowMs: number): boolean {
  return record.revokedAt === null
}

export type FeedRefusal = 'not_found' | 'revoked'

export type FeedPlan = { ok: true; record: FeedTokenRecord } | { ok: false; refusal: FeedRefusal }

/** Make an address. The label is for the owner's own list, never for the visitor. */
export function planCreateFeed(input: {
  id: string
  label: string
  scopes?: readonly FeedScope[]
  token: string
  now: number
}): FeedPlan {
  return {
    ok: true,
    record: {
      id: input.id,
      label: input.label.slice(0, 120),
      scopes: normalizeFeedScopes(input.scopes ?? defaultFeedScopes()),
      createdAt: input.now,
      lastUsedAt: null,
      revokedAt: null,
      rotatedFromHash: null,
      token: input.token,
    },
  }
}

/** A new address for the same feed: the old one stops answering at once. */
export function planRotateFeed(input: {
  record: FeedTokenRecord | null
  token: string
  now: number
}): FeedPlan {
  if (!input.record || input.record.revokedAt !== null) return { ok: false, refusal: 'not_found' }
  return {
    ok: true,
    record: {
      ...input.record,
      token: input.token,
      rotatedFromHash: input.record.rotatedFromHash,
      lastUsedAt: null,
    },
  }
}

/** Take the address down. The row stays, so the owner's list keeps its history. */
export function planRevokeFeed(input: { record: FeedTokenRecord | null; now: number }): FeedPlan {
  if (!input.record) return { ok: false, refusal: 'not_found' }
  if (input.record.revokedAt !== null) return { ok: true, record: input.record }
  return { ok: true, record: { ...input.record, revokedAt: input.now, token: null } }
}

/** True when the feed may include this part of the calendar. */
export function feedIncludes(record: Pick<FeedTokenRecord, 'scopes'>, scope: FeedScope): boolean {
  return record.scopes.includes(scope)
}

/** The feed answers `noindex` always: it is a private address, never a public page. */
export const FEED_ROBOTS = 'noindex, nofollow'
