/**
 * Block ids (BLK-002).
 *
 * A block id is a ULID: 26 Crockford base32 characters, the first 10 encode a
 * 48 bit millisecond timestamp and the last 16 encode 80 random bits. Ids are
 * generated on the client, never reused, and never change when a block moves or
 * its type changes, so links, comments, references and cards can point at them.
 *
 * The generator is monotonic inside one process: two ids created in the same
 * millisecond still sort in call order, because the second one reuses the
 * previous random part plus one instead of drawing a new one. Across devices
 * the 80 random bits make a collision negligible (the spec's acceptance case
 * is two devices creating 10,000 blocks offline each).
 */

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const TIME_LEN = 10
const RANDOM_LEN = 16
export const BLOCK_ID_LENGTH = TIME_LEN + RANDOM_LEN
const BLOCK_ID_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/

/** The last timestamp and random digits handed out by `newBlockId`, for monotonic ordering. */
let lastTime = -1
let lastRandom: number[] = []

function defaultRandomDigits(): number[] {
  const bytes = new Uint8Array(RANDOM_LEN)
  globalThis.crypto.getRandomValues(bytes)
  // 256 is a multiple of 32, so `% 32` is unbiased.
  return Array.from(bytes, (b) => b % 32)
}

function encodeTime(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0 || ms > 0xffffffffffff) {
    throw new RangeError('block id timestamp must fit in 48 bits')
  }
  let out = ''
  let rest = Math.floor(ms)
  for (let i = 0; i < TIME_LEN; i++) {
    out = ALPHABET[rest % 32] + out
    rest = Math.floor(rest / 32)
  }
  return out
}

/** Add one to a base32 digit array in place (carry from the right). Returns false on overflow. */
function increment(digits: number[]): boolean {
  for (let i = digits.length - 1; i >= 0; i--) {
    if (digits[i] < 31) {
      digits[i] += 1
      return true
    }
    digits[i] = 0
  }
  return false
}

/**
 * Create a new block id.
 *
 * `now` and `random` exist for tests; production callers pass nothing.
 * If the clock goes backwards the previous timestamp is kept so ids never
 * sort before one already handed out by this process.
 */
export function newBlockId(
  now: number = Date.now(),
  random: () => number[] = defaultRandomDigits,
): string {
  let time = now
  let digits: number[]
  if (time <= lastTime) {
    // Same millisecond (or the clock moved back): continue the previous sequence.
    time = lastTime
    digits = lastRandom.slice()
    if (!increment(digits)) {
      // 80 bit overflow is practically impossible; move to the next millisecond if it happens.
      time += 1
      digits = random()
    }
  } else {
    digits = random()
  }
  lastTime = time
  lastRandom = digits
  return encodeTime(time) + digits.map((d) => ALPHABET[d]).join('')
}

/** Reset the monotonic state. Tests only. */
export function resetBlockIdState(): void {
  lastTime = -1
  lastRandom = []
}

export function isBlockId(value: unknown): value is string {
  return typeof value === 'string' && BLOCK_ID_RE.test(value)
}

/** The millisecond timestamp encoded in a block id, or null when the id is malformed. */
export function blockIdTime(id: string): number | null {
  if (!isBlockId(id)) return null
  let ms = 0
  for (let i = 0; i < TIME_LEN; i++) ms = ms * 32 + ALPHABET.indexOf(id[i])
  return ms
}

/**
 * Short alias for display and URLs: the last 8 characters (BLK-002.2).
 * When another id in `existing` already owns the same alias, the alias grows one
 * character at a time until it is unique, so aliases stay stable for the common
 * case and only the rare collision pays for extra length.
 */
export function shortAlias(id: string, existing: Iterable<string> = []): string {
  let length = 8
  const others = [...existing].filter((o) => o !== id)
  while (length < id.length && others.some((o) => o.endsWith(id.slice(id.length - length)))) {
    length += 1
  }
  return id.slice(id.length - length)
}

/** Block permalink path `/p/<pageId>#b-<blockId>` (BLK-002.3). */
export function blockPermalink(pageId: string, blockId: string): string {
  return `/p/${pageId}#b-${blockId}`
}

/** Parse a permalink produced by `blockPermalink`. Returns null for anything else. */
export function parseBlockPermalink(link: string): { pageId: string; blockId: string } | null {
  const m = /^\/p\/([^#/\s]+)#b-([0-9A-HJKMNP-TV-Z]{26})$/.exec(link)
  return m ? { pageId: m[1], blockId: m[2] } : null
}
