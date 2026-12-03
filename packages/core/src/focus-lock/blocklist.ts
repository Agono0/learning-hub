/**
 * Learning HUB — Site block list (LOK-101 extension, LOK-102, LOK-501).
 *
 * Max Focus ships an allowlist: while a lock runs, every top-level navigation
 * outside the frozen allowlist is redirected. That is the right model for a
 * lock, and it is the wrong model for the rest of the day — outside a session
 * the user has no way to say "these sites cost me an hour, put friction in
 * front of them". This module adds that list, and it adds it without weakening
 * the lock:
 *
 * - The block list is a list of domains the user does not want to open. It is
 *   matched with the same label-boundary rules as the allowlist
 *   (`normalizeDomain`, exact host or `.` + entry), so `notyoutube.com` never
 *   matches `youtube.com`.
 * - Precedence is explicit and testable: loopback is always allowed; while a
 *   lock is active the frozen allowlist is the only authority (the block list
 *   can neither open a host the lock closes nor close the app's own host); with
 *   no lock the block list is the only authority.
 * - A blocked navigation carries a reason code, so the blocked page and the
 *   friction log say *why* instead of showing one generic sentence (LOK-501).
 * - Entries that a saved allowlist already permits are reported as conflicts
 *   when the user saves them. The save still succeeds — the user may be
 *   preparing tomorrow's lock — but nothing silently contradicts anything.
 *
 * Pure functions only: the extension, the web handlers and the native shell
 * all call this module, so they cannot disagree about what is blocked.
 */
import { DEFAULT_ALLOWED_DOMAINS, isDomainAllowed, normalizeDomain, type DnrRule } from './index'

/** Limits for the block list (a list the user maintains by hand). */
export const BLOCKLIST_LIMITS = {
  /** Entries per install. Above this the list stops being something a person reads. */
  maxEntries: 500,
  /** Characters in one normalized entry. */
  entryMaxLength: 255,
  /** Characters in the optional note shown in the blocked page. */
  noteMaxLength: 120,
} as const

/**
 * How an entry matches: `suffix` covers the host and every subdomain (the
 * default, and what people mean by "block youtube"), `host` covers exactly one
 * hostname (for a single subdomain such as `mail.example.com`).
 */
export type BlockScope = 'host' | 'suffix'

/** One block list entry. `id` is present once the row is stored. */
export interface BlockEntry {
  id?: number
  /** Normalized hostname, never a URL. */
  pattern: string
  scope: BlockScope
  note?: string
  createdAt?: string
}

export type BlockEntryError = 'empty' | 'too-long' | 'credentials' | 'invalid' | 'list-full'

export interface BlockEntryParse {
  ok: boolean
  pattern: string
  scope: BlockScope
  note?: string
  error?: BlockEntryError
}

/**
 * Parses what the user typed into a stored entry.
 *
 * Accepts a URL, a host, or a host with a leading `.`/`*.` (suffix scope), and
 * refuses three things on purpose: an empty entry, an entry with credentials
 * (`user:pw@host`, which the allowlist path silently truncates — here it is a
 * refusal instead), and an entry that normalizes to nothing usable.
 */
export function parseBlockEntry(input: string, note?: string): BlockEntryParse {
  const raw = (input ?? '').trim()
  const trimmedNote = note?.trim()
  if (!raw) return { ok: false, pattern: '', scope: 'suffix', error: 'empty' }
  if (raw.length > BLOCKLIST_LIMITS.entryMaxLength) {
    return { ok: false, pattern: '', scope: 'suffix', error: 'too-long' }
  }
  // Credentials are a refusal, not a silent truncation (LOK-102 rule 2).
  const authority = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
  if (authority.includes('@')) {
    return { ok: false, pattern: '', scope: 'suffix', error: 'credentials' }
  }
  const pattern = normalizeDomain(raw.replace(/^\*\./, ''))
  if (!pattern || !pattern.includes('.') || /\s/.test(pattern)) {
    // A single label (`youtube`) or junk (`??`) is not a site: refusing is
    // kinder than storing an entry that never matches.
    return { ok: false, pattern, scope: 'suffix', error: 'invalid' }
  }
  if (trimmedNote && trimmedNote.length > BLOCKLIST_LIMITS.noteMaxLength) {
    return { ok: false, pattern, scope: 'suffix', error: 'too-long' }
  }
  return {
    ok: true,
    pattern,
    scope: 'suffix',
    note: trimmedNote || undefined,
  }
}

/**
 * Parses an entry that is explicitly scoped. A `host` scope is stored as
 * typed, without the subdomain wildcard, so `mail.example.com` blocks only
 * that host.
 */
export function parseScopedBlockEntry(
  input: string,
  scope: BlockScope,
  note?: string,
): BlockEntryParse {
  const parsed = parseBlockEntry(input, note)
  if (!parsed.ok) return parsed
  return { ...parsed, scope }
}

/** True when one entry matches a hostname, respecting label boundaries. */
export function matchesBlockEntry(host: string, entry: BlockEntry): boolean {
  const normHost = normalizeDomain(host)
  const pattern = normalizeDomain(entry.pattern)
  if (!normHost || !pattern) return false
  if (entry.scope === 'host') return normHost === pattern
  return normHost === pattern || normHost.endsWith('.' + pattern)
}

/**
 * The entry that blocks a host, or null. When several entries match (say
 * `youtube.com` and `music.youtube.com`) the most specific one wins, so the
 * blocked page can name the rule the user actually wrote.
 */
export function findBlockMatch(host: string, entries: BlockEntry[]): BlockEntry | null {
  let best: BlockEntry | null = null
  for (const entry of entries) {
    if (!matchesBlockEntry(host, entry)) continue
    if (!best || entry.pattern.length > best.pattern.length) best = entry
  }
  return best
}

/** True when the host is on the block list. */
export function isHostBlocked(host: string, entries: BlockEntry[]): boolean {
  return findBlockMatch(host, entries) !== null
}

/** Why a navigation was allowed or blocked; the code drives the blocked page copy. */
export type BlockReason = 'loopback' | 'lock-allowlist' | 'blocklist' | 'allowed'

/** Message catalog key for each reason (LOK-501: reason-specific wording). */
export const BLOCK_REASON_MESSAGE_KEYS: Record<BlockReason, string> = {
  loopback: 'focus.block.reason.loopback',
  'lock-allowlist': 'focus.block.reason.lock',
  blocklist: 'focus.block.reason.blocklist',
  allowed: 'focus.block.reason.allowed',
}

export interface NavigationDecision {
  outcome: 'allow' | 'block'
  reason: BlockReason
  /** The entry responsible, when the block list decided. */
  matched?: BlockEntry
  /** Catalog key the blocked page renders; present for both outcomes so the UI never branches on text. */
  messageKey: string
}

/** The lock view this module needs: whether it runs, and the domains it froze. */
export interface LockView {
  active: boolean
  domains: string[]
}

export interface NavigationInput {
  /** Hostname or URL of the top-level navigation. */
  host: string
  /** The running lock, or null when no lock is active. */
  lock?: LockView | null
  /** The user's block list. */
  blocklist: BlockEntry[]
}

/**
 * Decides one top-level navigation.
 *
 * Precedence, in order:
 * 1. Loopback is always allowed — the app itself must stay reachable during a
 *    lock (LOK-901: this includes the IPv6 literal, which `isDomainAllowed`
 *    now normalizes instead of truncating).
 * 2. A running lock is authoritative: allowlist yes means allow, no means
 *    block. The block list is not consulted, so a stale block entry can never
 *    close the app's own host or a host the user allowed for the session.
 * 3. With no lock, the block list decides; everything else is allowed.
 */
export function decideNavigation(input: NavigationInput): NavigationDecision {
  const host = normalizeDomain(input.host)
  if (isLoopback(host)) {
    return {
      outcome: 'allow',
      reason: 'loopback',
      messageKey: BLOCK_REASON_MESSAGE_KEYS.loopback,
    }
  }
  if (input.lock?.active) {
    if (isDomainAllowed(host, input.lock.domains)) {
      return {
        outcome: 'allow',
        reason: 'lock-allowlist',
        messageKey: BLOCK_REASON_MESSAGE_KEYS['lock-allowlist'],
      }
    }
    return {
      outcome: 'block',
      reason: 'lock-allowlist',
      messageKey: BLOCK_REASON_MESSAGE_KEYS['lock-allowlist'],
    }
  }
  const matched = findBlockMatch(host, input.blocklist)
  if (matched) {
    return {
      outcome: 'block',
      reason: 'blocklist',
      matched,
      messageKey: BLOCK_REASON_MESSAGE_KEYS.blocklist,
    }
  }
  return { outcome: 'allow', reason: 'allowed', messageKey: BLOCK_REASON_MESSAGE_KEYS.allowed }
}

/**
 * Entries that a saved allowlist already permits. Saving is allowed (the user
 * may be preparing a lock for later), but the response names them so the UI
 * can say the lock will win (LOK-103 rule 7).
 */
export function blocklistConflicts(
  entries: BlockEntry[],
  allowedDomains: string[],
): { entry: BlockEntry; allowedBy: string }[] {
  const conflicts: { entry: BlockEntry; allowedBy: string }[] = []
  for (const entry of entries) {
    // The allowlist matches by label the same way it does at navigation time:
    // an allowed `youtube.com` permits `music.youtube.com`, so blocking the
    // subdomain is a conflict even though the strings differ.
    const hit = allowedDomains.find((allowed) => {
      const norm = normalizeDomain(allowed)
      if (!norm) return false
      return isDomainAllowed(entry.pattern, [norm])
    })
    if (hit) conflicts.push({ entry, allowedBy: normalizeDomain(hit) })
  }
  return conflicts
}

/**
 * The allowlist every lock always carries, exposed for the block list UI so it
 * can warn before the user blocks video learning by accident.
 */
export function defaultAllowedDomains(): string[] {
  return [...DEFAULT_ALLOWED_DOMAINS]
}

/**
 * Chrome MV3 rules for the block list, to be merged with {@link buildDnrRules}.
 *
 * Deny rules sit at priority 3, above the allowlist's 2 and the catch-all
 * redirect's 1, so a blocked host is redirected even outside a lock and even
 * if some other extension's allow rule would otherwise win. Rule ids start at
 * `firstId` (the caller passes one past its own highest id) and never collide
 * with the fixed 999999 catch-all.
 */
export function buildBlockDnrRules(options: {
  blocked: BlockEntry[]
  firstId?: number
  extensionBlockedPath?: string
}): DnrRule[] {
  const blockedPath = options.extensionBlockedPath ?? '/blocked.html'
  let id = options.firstId ?? 1
  const rules: DnrRule[] = []
  const seen = new Set<string>()
  for (const entry of options.blocked) {
    const pattern = normalizeDomain(entry.pattern)
    if (!pattern || seen.has(pattern)) continue
    seen.add(pattern)
    rules.push({
      id: id++,
      priority: 3,
      action: { type: 'redirect', redirect: { extensionPath: blockedPath } },
      condition: {
        requestDomains: [pattern],
        resourceTypes: ['main_frame'],
        // `requestDomains` covers subdomains; a host-scoped entry narrows it
        // back to the one hostname the user named.
        ...(entry.scope === 'host' ? { urlFilter: `||${pattern}^` } : {}),
      },
    })
  }
  return rules
}

/**
 * Validates a whole list before it is saved: parses each line, de-duplicates
 * by pattern (keeping the first scope the user chose) and reports the refused
 * lines with their reason instead of throwing on the first bad one.
 */
export function parseBlockList(input: {
  entries: { pattern: string; scope?: BlockScope; note?: string }[]
}): { entries: BlockEntry[]; errors: { pattern: string; error: BlockEntryError }[] } {
  const out: BlockEntry[] = []
  const errors: { pattern: string; error: BlockEntryError }[] = []
  const seen = new Set<string>()
  for (const item of input.entries) {
    const parsed = parseScopedBlockEntry(item.pattern, item.scope ?? 'suffix', item.note)
    if (!parsed.ok) {
      errors.push({ pattern: item.pattern, error: parsed.error ?? 'invalid' })
      continue
    }
    const key = `${parsed.scope}:${parsed.pattern}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ pattern: parsed.pattern, scope: parsed.scope, note: parsed.note })
  }
  if (out.length > BLOCKLIST_LIMITS.maxEntries) {
    for (const dropped of out.slice(BLOCKLIST_LIMITS.maxEntries)) {
      errors.push({ pattern: dropped.pattern, error: 'list-full' })
    }
    out.length = BLOCKLIST_LIMITS.maxEntries
  }
  return { entries: out, errors }
}

function isLoopback(host: string): boolean {
  return (
    host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost')
  )
}
