import { sha256Hex } from '../crypto-sync'

/**
 * Publishing a page to the web (spec 04 PGS-290 to PGS-295).
 *
 * The switch, the address, the rules the dialog states, and when a published page answers. This
 * module is pure: the row lives in `published_pages` (`@learning-hub/db`) and the routes live in
 * `apps/web/src/server/handlers/pages/[id]/publish`.
 *
 * Two rules shape everything here.
 * - The address is random and never derived from the title, so a link cannot leak what the page is
 *   called (PGS-290 rule 2).
 * - An address belongs to one page for good. Turning publish off keeps the row and its token, so
 *   turning it back on restores the same address (rule 5), and a retired token is never handed to
 *   another page (rule 4).
 *
 * Publishing also needs the right to share the page: the share row (PGS-322, "anyone with the
 * link") is the grant, and this module only reads it. There is no second permission system here.
 */

/**
 * Crockford base32: no I, L, O or U, so a token read aloud or retyped cannot be ambiguous.
 * 26 characters is 130 bits, which is what makes an address unguessable: nobody can walk the space
 * of addresses to find a published page.
 */
export const PUBLISH_TOKEN_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const PUBLISH_TOKEN_LENGTH = 26
/** The bits of randomness in one address, asserted by a test rather than assumed. */
export const PUBLISH_TOKEN_BITS =
  Math.floor(Math.log2(PUBLISH_TOKEN_ALPHABET.length)) * PUBLISH_TOKEN_LENGTH
const TOKEN_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/

/** True for a well formed publish address. Anything else is a 404, never a near match. */
export function isValidPublishToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_RE.test(value)
}

/**
 * One uniform draw from the platform CSPRNG, as [0, 1). The default for `newPublishToken`: an
 * address is a credential, so it must never come from `Math.random`, whose stream is predictable
 * from a few outputs.
 */
function cryptoUnit(): number {
  const byte = new Uint8Array(1)
  globalThis.crypto.getRandomValues(byte)
  return byte[0]! / 256
}

/**
 * A fresh address. `random` returns [0, 1); the byte is rejected above 223 so every character is
 * equally likely (256 is not a multiple of 32, and taking the remainder would favour the first 32
 * values). Nothing about the page reaches the token.
 */
export function newPublishToken(random: () => number = cryptoUnit): string {
  const size = PUBLISH_TOKEN_ALPHABET.length
  let out = ''
  while (out.length < PUBLISH_TOKEN_LENGTH) {
    const byte = Math.floor(random() * 256)
    if (byte >= size * 7) continue
    out += PUBLISH_TOKEN_ALPHABET[byte % size]
  }
  return out
}

/**
 * The stored form of an address. The public route looks a page up by this hash, never by the token
 * itself, so a token cannot be recovered from the table by reading it, and the same convention the
 * pairing and session code uses applies here (see `crypto-sync`).
 */
export function publishTokenHash(token: string): string {
  return sha256Hex(`publish-token\n${token}`)
}

/** The public address of a published page. It carries no title and no workspace name. */
export function publishAddress(token: string): string {
  return `/p/${token}`
}

/** One published page, as stored. `revokedAt` set means the row is history, not an address. */
export interface PublishedPageRecord {
  pageId: string
  workspaceId: string
  /**
   * The address, and only in the moment it is created or regenerated. A stored row is read back
   * with `null`: the table holds the address's hash and nothing else, so an address that is lost is
   * replaced by a new one rather than recovered.
   */
  token: string | null
  includeChildren: boolean
  searchIndex: boolean
  visibleProperties: readonly string[]
  /** The page whose publish created this row for a child page, or null for a page published itself. */
  parentPublication: string | null
  publishedBy: string
  publishedAt: number
  updatedAt: number
  expiresAt: number | null
  revokedAt: number | null
  revokedBy: string | null
  revokedReason: string | null
  /** Set once the three day expiry reminder went out, so it is sent once (PGS-295 rule 2). */
  reminderSentAt: number | null
}

export type PublishRefusal =
  /** The page's share row is not "anyone with the link", so there is no right to publish it. */
  | 'link_not_public'
  | 'page_locked'
  /** The page has children and the publisher has not said whether they publish too. */
  | 'children_choice_required'
  | 'not_published'
  | 'invalid_expiry'

export type PublishPlan =
  { ok: true; record: PublishedPageRecord } | { ok: false; refusal: PublishRefusal }

/** Live means an address that answers right now: not taken down and not past its expiry date. */
export function isPublishedLive(
  record: Pick<PublishedPageRecord, 'revokedAt' | 'expiresAt'>,
  nowMs: number,
): boolean {
  if (record.revokedAt !== null) return false
  if (record.expiresAt !== null && record.expiresAt <= nowMs) return false
  return true
}

/** What the dialog and the badge show: never published, answering, or taken down. */
export type PublishStatus = 'off' | 'live' | 'gone'

export function publishStatus(
  record: Pick<PublishedPageRecord, 'revokedAt' | 'expiresAt'> | null,
  nowMs: number,
): PublishStatus {
  if (!record) return 'off'
  if (isPublishedLive(record, nowMs)) return 'live'
  return 'gone'
}

export interface PublishInput {
  page: { id: string; locked: boolean; hasChildren: boolean }
  /** The page's share row (PGS-322). Only `anyone` may be published to the web. */
  linkState: 'off' | 'workspace' | 'anyone'
  /** The existing row for this page, when there is one. */
  previous: PublishedPageRecord | null
  actorId: string
  now: number
  token: string
  includeChildren?: boolean
  searchIndex?: boolean
  visibleProperties?: readonly string[]
  expiresAt?: number | null
}

/**
 * Turn publish on, or change the settings of a page that is already published. A page that was
 * taken down keeps its token, so publishing it again restores the same address.
 */
export function planPublish(input: PublishInput): PublishPlan {
  if (input.page.locked) return { ok: false, refusal: 'page_locked' }
  if (input.linkState !== 'anyone') return { ok: false, refusal: 'link_not_public' }
  if (input.page.hasChildren && input.includeChildren === undefined)
    return { ok: false, refusal: 'children_choice_required' }

  const previous = input.previous
  const base: PublishedPageRecord = previous ?? {
    pageId: input.page.id,
    workspaceId: '',
    token: input.token,
    includeChildren: false,
    searchIndex: false,
    visibleProperties: [],
    parentPublication: null,
    publishedBy: input.actorId,
    publishedAt: input.now,
    updatedAt: input.now,
    expiresAt: null,
    revokedAt: null,
    revokedBy: null,
    revokedReason: null,
    reminderSentAt: null,
  }
  return {
    ok: true,
    record: {
      ...base,
      // The token of an existing row is kept: an address is never reissued for a new publish.
      token: previous?.token ?? input.token,
      includeChildren: input.includeChildren ?? base.includeChildren,
      searchIndex: input.searchIndex ?? base.searchIndex,
      visibleProperties: input.visibleProperties ?? base.visibleProperties,
      expiresAt: input.expiresAt === undefined ? base.expiresAt : input.expiresAt,
      publishedBy: previous?.publishedBy ?? input.actorId,
      publishedAt: previous?.publishedAt ?? input.now,
      updatedAt: input.now,
      revokedAt: null,
      revokedBy: null,
      revokedReason: null,
    },
  }
}

export interface UpdatePublishInput {
  record: PublishedPageRecord | null
  now: number
  includeChildren?: boolean
  searchIndex?: boolean
  visibleProperties?: readonly string[]
  expiresAt?: number | null
}

/** Change one setting of a live published page. An expiry in the past is refused, not applied. */
export function planUpdatePublish(input: UpdatePublishInput): PublishPlan {
  if (!input.record || !isPublishedLive(input.record, input.now))
    return { ok: false, refusal: 'not_published' }
  if (input.expiresAt !== undefined && input.expiresAt !== null && input.expiresAt <= input.now)
    return { ok: false, refusal: 'invalid_expiry' }
  return {
    ok: true,
    record: {
      ...input.record,
      includeChildren: input.includeChildren ?? input.record.includeChildren,
      searchIndex: input.searchIndex ?? input.record.searchIndex,
      visibleProperties: input.visibleProperties ?? input.record.visibleProperties,
      expiresAt: input.expiresAt === undefined ? input.record.expiresAt : input.expiresAt,
      updatedAt: input.now,
    },
  }
}

/** A new address, at once: the old one stops answering the moment this is saved (rule 6). */
export function planRegenerateToken(input: {
  record: PublishedPageRecord | null
  token: string
  now: number
}): PublishPlan {
  if (!input.record || !isPublishedLive(input.record, input.now))
    return { ok: false, refusal: 'not_published' }
  return {
    ok: true,
    record: { ...input.record, token: input.token, updatedAt: input.now },
  }
}

/** Take the page down. The row and its token stay, so the address is never reused (rule 4). */
export function planUnpublish(input: {
  record: PublishedPageRecord | null
  actorId: string
  reason: string
  now: number
}): PublishPlan {
  if (!input.record) return { ok: false, refusal: 'not_published' }
  return {
    ok: true,
    record: {
      ...input.record,
      revokedAt: input.now,
      revokedBy: input.actorId,
      revokedReason: input.reason,
      updatedAt: input.now,
    },
  }
}

/** Three days before the expiry date, once (PGS-295 rule 2). */
export const EXPIRY_REMINDER_MS = 3 * 24 * 60 * 60 * 1000

export function expiryReminderDue(
  record: Pick<PublishedPageRecord, 'expiresAt' | 'revokedAt' | 'reminderSentAt'>,
  nowMs: number,
): boolean {
  if (record.revokedAt !== null) return false
  if (record.expiresAt === null) return false
  if (record.reminderSentAt !== null) return false
  return record.expiresAt - nowMs <= EXPIRY_REMINDER_MS
}

/** True when the row is live but its expiry has passed, so the sweep has work to do. */
export function isExpired(
  record: Pick<PublishedPageRecord, 'revokedAt' | 'expiresAt'>,
  nowMs: number,
): boolean {
  return record.revokedAt === null && record.expiresAt !== null && record.expiresAt <= nowMs
}

// ─── The expiry date in the workspace timezone ──────────────────────────────

/**
 * The offset of a zone at one instant, in ms, without a date library: format the instant in the
 * zone, read the wall clock back as if it were UTC, and subtract. Two passes settle a date near a
 * daylight saving change, because the first pass may have used the offset of the wrong side.
 */
function zoneOffsetMs(instantMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(instantMs))
  const at: Record<string, number> = {}
  for (const part of parts) if (part.type !== 'literal') at[part.type] = Number(part.value)
  const asUtc = Date.UTC(
    at.year ?? 1970,
    (at.month ?? 1) - 1,
    at.day ?? 1,
    (at.hour ?? 0) % 24,
    at.minute ?? 0,
    at.second ?? 0,
  )
  return asUtc - instantMs
}

/**
 * 00:00 in the workspace timezone on the given `YYYY-MM-DD` date, as an instant (PGS-295 rule 1).
 * Null for anything that is not a real calendar date, so a typo can never schedule a takedown.
 */
export function zonedMidnight(date: string, timeZone: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  const guess = Date.UTC(year, month - 1, day)
  const check = new Date(guess)
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  )
    return null
  let instant = guess - zoneOffsetMs(guess, timeZone)
  instant = guess - zoneOffsetMs(instant, timeZone)
  return instant
}

// ─── What the dialog states, and what a preview may contain ────────────────

/**
 * The fixed rule list the publish dialog shows in one sentence (PGS-291 rule 1): what a visitor
 * sees and what never leaves the app. Keys resolve in the lane catalog.
 */
export const PUBLIC_EXPOSURE_RULES = {
  visible: ['publish.rule.body', 'publish.rule.properties', 'publish.rule.cover'],
  never: [
    'publish.rule.comments',
    'publish.rule.history',
    'publish.rule.backlinks',
    'publish.rule.privateBlocks',
  ],
} as const

/** Properties are hidden by default; the publisher marks each one visible (PGS-291 rule 2). */
export function defaultVisibleProperties(): string[] {
  return []
}

/** A cover is used for the share preview only when it is at least this wide (PGS-293 rule 6). */
export const MIN_PREVIEW_COVER_WIDTH = 600
export const PREVIEW_TITLE_MAX = 70
export const PREVIEW_TEXT_MAX = 160

/** The preview title, capped with an ellipsis rather than cut mid-word where a word boundary exists. */
export function previewTitle(title: string): string {
  const flat = title.replace(/\s+/g, ' ').trim()
  if (flat.length <= PREVIEW_TITLE_MAX) return flat
  const cut = flat.slice(0, PREVIEW_TITLE_MAX - 1)
  const space = cut.lastIndexOf(' ')
  const kept = space > PREVIEW_TITLE_MAX * 0.6 ? cut.slice(0, space) : cut
  return `${kept.trimEnd()}…`
}

/**
 * Preview text: the first 160 characters of visible words, markdown syntax removed. The caller
 * passes text already built from visible blocks only, so a private block cannot reach it.
 */
export function previewText(text: string): string {
  const flat = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_~]{1,3}([^*_~]+)[*_~]{1,3}/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (flat.length <= PREVIEW_TEXT_MAX) return flat
  const cut = flat.slice(0, PREVIEW_TEXT_MAX - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > PREVIEW_TEXT_MAX * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`
}

/** The cover a preview may use, or null when the cover is missing or too small. */
export function previewImage(
  cover: { url?: unknown; width?: unknown } | null | undefined,
): string | null {
  if (!cover || typeof cover.url !== 'string' || cover.url.length === 0) return null
  const width = typeof cover.width === 'number' ? cover.width : 0
  if (width < MIN_PREVIEW_COVER_WIDTH) return null
  return cover.url
}

/**
 * Search engine rules (PGS-293 rule 1): indexing is off unless the publisher turned it on, and a
 * page that is off answers `noindex` on every response, not only in its meta tag.
 */
export function robotsDirective(searchIndex: boolean): string {
  return searchIndex ? 'index, follow' : 'noindex, nofollow'
}

/** The neutral answer for a taken down or expired address: a gone page with no title (PGS-295 rule 4). */
export const GONE_STATUS = 404
