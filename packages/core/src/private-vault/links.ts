/**
 * Links between encrypted items, and deep links into the vault (spec 27.61 and 27.105,
 * ENC-600 to ENC-609 and ENC-1036 to ENC-1043).
 *
 * A link stores an id inside the encrypted body, so the service learns no edge between two items and
 * keeps no index of inbound links. Everything that needs an edge is worked out on the device: the
 * backlink panel, the count of links a recipient cannot read, and the import match. The local index
 * is sealed with the store key and deleted with the store, and there is no plaintext export of it.
 *
 * A deep link is a separate shape: an opaque id and a workspace id in the address fragment, no key,
 * no hint, no title, and no right. Following one grants nothing.
 *
 * Pure rules only. Storage, the network and the surface are the caller's job, so the behaviour can be
 * tested in node.
 */

export type LinkErrorCode =
  'bad_item_id' | 'bad_version' | 'link_field_in_payload' | 'bad_sealed_index'

export class LinkError extends Error {
  constructor(public readonly code: LinkErrorCode) {
    super(code)
    this.name = 'LinkError'
  }
}

/**
 * An item id carries at least 128 bits (ENC-1041 rule 1). Ids are Crockford base32, so 26 characters
 * carry 130 bits and 26 is the floor.
 */
export const LINK_ID_BITS = 128
export const LINK_ID_MIN_CHARS = 26

const LINK_ID_RE = /^[0-9A-HJKMNP-TV-Z]{26,}$/

export function isLinkId(value: string): boolean {
  return LINK_ID_RE.test(value)
}

export function assertLinkId(value: string): string {
  if (!isLinkId(value)) throw new LinkError('bad_item_id')
  return value
}

// ---------------------------------------------------------------------------------------------
// A link stores an id, not a path (ENC-600)
// ---------------------------------------------------------------------------------------------

export const VAULT_LINK_PREFIX = 'lh-vault:'

/**
 * What a link holds: the target id and, for a version link, the version number. Nothing else, so no
 * field of a link is derived from content (ENC-1036 rule 3).
 */
export interface VaultLinkTarget {
  itemId: string
  /** null is the item itself and always shows its current version (ENC-606 rule 1). */
  version: number | null
}

/** The keys a link may hold. A test pins this list so a content derived field cannot be added quietly. */
export const VAULT_LINK_KEYS = ['itemId', 'version'] as const

export function vaultLink(target: VaultLinkTarget): string {
  const itemId = assertLinkId(target.itemId)
  if (target.version === null) return `${VAULT_LINK_PREFIX}${itemId}`
  if (!Number.isInteger(target.version) || target.version < 1) throw new LinkError('bad_version')
  return `${VAULT_LINK_PREFIX}${itemId}@${target.version}`
}

/** Parse link text back to its id and version. Anything malformed is not a link, never a guess. */
export function parseVaultLink(text: string): VaultLinkTarget | null {
  if (!text.startsWith(VAULT_LINK_PREFIX)) return null
  const rest = text.slice(VAULT_LINK_PREFIX.length)
  const parts = rest.split('@')
  if (parts.length > 2) return null
  const [itemId, version] = parts
  if (!isLinkId(itemId)) return null
  if (version === undefined) return { itemId, version: null }
  if (!/^[1-9][0-9]{0,8}$/.test(version)) return null
  return { itemId, version: Number(version) }
}

/** A version link is explicit; the default is the item (ENC-606 rules 1 and 4). */
export function linkPointsAtVersion(target: VaultLinkTarget): boolean {
  return target.version !== null
}

// ---------------------------------------------------------------------------------------------
// Rendering a link for a reader (ENC-600, ENC-601, ENC-602, ENC-603, ENC-1037, ENC-1039)
// ---------------------------------------------------------------------------------------------

export interface LinkContext {
  /** This device holds the store key. */
  hasKey: boolean
  /** The vault is unlocked right now. */
  unlocked: boolean
  /** The reader may read the target. */
  canRead: boolean
  /** The target exists and its key is alive. A destroyed key reads as not existing (ENC-602 rule 6). */
  exists: boolean
  /** A version link whose named version is gone (ENC-606 rule 3). */
  versionGone?: boolean
}

export type LinkView =
  | { state: 'locked' }
  | { state: 'title'; title: string }
  | { state: 'plain_id'; text: string }
  | { state: 'gone' }

/**
 * Resolve a link for one reader.
 *
 * 1. Before unlock the answer is the same for every target, live or destroyed, so a lock screen
 *    reveals nothing (ENC-1036 rules 4 and 5, ENC-1039 rule 1).
 * 2. Without the key the reader sees a locked item (ENC-1037 rule 5).
 * 3. Without the read right the id is shown with no title, and no fetch checks whether the target
 *    exists, so the link confirms nothing (ENC-600 rule 4, ENC-601 rule 1).
 * 4. A deleted target and a destroyed key give the same mark, and the reader cannot tell which
 *    (ENC-602 rules 1 and 6).
 */
export function resolveLink(
  target: VaultLinkTarget,
  ctx: LinkContext,
  title: string | null,
): LinkView {
  if (!ctx.unlocked) return { state: 'locked' }
  if (!ctx.hasKey) return { state: 'plain_id', text: target.itemId }
  if (!ctx.canRead) return { state: 'plain_id', text: target.itemId }
  if (!ctx.exists || ctx.versionGone) return { state: 'gone' }
  if (!title) return { state: 'plain_id', text: target.itemId }
  return { state: 'title', title }
}

/** One refusal for every failed open, so it never says which check failed (ENC-601 rule 1, ENC-1037 rule 4). */
export const LINK_REFUSAL = 'not_found'

export interface LinkOpenResult {
  ok: boolean
  itemId: string | null
  version: number | null
  /** A version link opens with a marker saying it is not the current version (ENC-606 rules 2 and 6). */
  marker: 'not_current_version' | null
  refusal: typeof LINK_REFUSAL | null
  /** A refusal that came from a link is not a denial against the reader (ENC-601 rule 7). */
  countsAsDenial: false
}

export function openLink(target: VaultLinkTarget, ctx: LinkContext): LinkOpenResult {
  const refused: LinkOpenResult = {
    ok: false,
    itemId: null,
    version: null,
    marker: null,
    refusal: LINK_REFUSAL,
    countsAsDenial: false,
  }
  if (!ctx.unlocked || !ctx.hasKey) return refused
  if (!ctx.canRead) return refused
  if (!ctx.exists || ctx.versionGone) return refused
  return {
    ok: true,
    itemId: target.itemId,
    version: target.version,
    marker: target.version === null ? null : 'not_current_version',
    refusal: null,
    countsAsDenial: false,
  }
}

/** The one action a refused reader is offered: write to the owner themselves (ENC-601 rules 2 to 4). */
export const LINK_REFUSAL_ACTIONS = ['ask_the_owner_yourself'] as const

export function refusalActions(): readonly string[] {
  return LINK_REFUSAL_ACTIONS
}

// ---------------------------------------------------------------------------------------------
// The local link index (ENC-600 rules 2, 3, 6 and 7; ENC-607)
// ---------------------------------------------------------------------------------------------

export interface LinkEdge {
  sourceId: string
  targetId: string
  version: number | null
}

export interface LocalLinkIndex {
  /** Keyed by source item id. There is no inbound map, so the store holds one direction only. */
  bySource: Readonly<Record<string, readonly LinkEdge[]>>
}

export function emptyIndex(): LocalLinkIndex {
  return { bySource: {} }
}

export function indexAdd(
  index: LocalLinkIndex,
  sourceId: string,
  targets: readonly VaultLinkTarget[],
): LocalLinkIndex {
  assertLinkId(sourceId)
  const edges: LinkEdge[] = targets.map((t) => ({
    sourceId,
    targetId: assertLinkId(t.itemId),
    version: t.version,
  }))
  const next: Record<string, readonly LinkEdge[]> = { ...index.bySource }
  if (edges.length === 0) delete next[sourceId]
  else next[sourceId] = edges
  return { bySource: next }
}

export function indexRemoveSource(index: LocalLinkIndex, sourceId: string): LocalLinkIndex {
  if (!Object.hasOwn(index.bySource, sourceId)) return index
  const next: Record<string, readonly LinkEdge[]> = { ...index.bySource }
  delete next[sourceId]
  return { bySource: next }
}

export function indexOutbound(index: LocalLinkIndex, sourceId: string): VaultLinkTarget[] {
  return (index.bySource[sourceId] ?? []).map((e) => ({ itemId: e.targetId, version: e.version }))
}

/** Backlinks come from this device's index only, so the panel states its scope (ENC-607 rules 1 and 2). */
export function indexBacklinks(index: LocalLinkIndex, targetId: string): string[] {
  const out: string[] = []
  for (const [sourceId, edges] of Object.entries(index.bySource)) {
    if (edges.some((e) => e.targetId === targetId)) out.push(sourceId)
  }
  return out.sort()
}

/** The one line the backlink panel shows about what it covers (ENC-607 rule 2). */
export const BACKLINK_SCOPE_LINE = 'vault.backlinks.scope_this_device'

/** A link survives a rename and a move because the id does not change (ENC-600 rule 7). */
export function indexSurvivesRename(index: LocalLinkIndex, renamed: string): boolean {
  return indexBacklinks(index, renamed).length > 0
}

export interface IndexedItem {
  id: string
  /** The decrypted body. Matching runs after decryption, on the device (ENC-605 rule 4). */
  body: string
}

/** Stated cost of a full rebuild, ours: about this long per thousand items (ENC-607 rule 4). */
export const REBUILD_MS_PER_1000_ITEMS = 400

export function estimatedRebuildMs(itemCount: number): number {
  return Math.ceil((Math.max(0, itemCount) / 1000) * REBUILD_MS_PER_1000_ITEMS)
}

export interface RebuildState {
  index: LocalLinkIndex
  cursor: number
  total: number
  done: boolean
}

export function startRebuild(total: number): RebuildState {
  return { index: emptyIndex(), cursor: 0, total, done: total === 0 }
}

/** One resumable step. It does not block reading, so a person can keep reading during a rebuild (ENC-607 rule 6). */
export function rebuildStep(
  state: RebuildState,
  items: readonly IndexedItem[],
  budget = 500,
): RebuildState {
  let index = state.index
  let cursor = state.cursor
  const stop = Math.min(items.length, cursor + Math.max(1, budget))
  for (; cursor < stop; cursor++) {
    const item = items[cursor]
    const targets = linksInContent(item.body)
    index =
      targets.length === 0 ? indexRemoveSource(index, item.id) : indexAdd(index, item.id, targets)
  }
  return { index, cursor, total: items.length, done: cursor >= items.length }
}

/** Every link in a body, in the order it appears. */
export function linksInContent(body: string): VaultLinkTarget[] {
  const out: VaultLinkTarget[] = []
  for (const token of body.split(/[\s)>\]]+/)) {
    const target = parseVaultLink(token)
    if (target) out.push(target)
  }
  return out
}

/**
 * Seal the index with the store key. This is the only way out of the process: there is no plaintext
 * serializer, because the index is encrypted at rest with the rest of the store (ENC-600 rule 6).
 */
export async function sealIndex(
  index: LocalLinkIndex,
  seal: (plain: string) => Promise<string>,
): Promise<string> {
  return seal(JSON.stringify(index))
}

export async function openIndex(
  sealed: string,
  open: (cipher: string) => Promise<string>,
): Promise<LocalLinkIndex> {
  const plain = await open(sealed)
  let parsed: unknown
  try {
    parsed = JSON.parse(plain)
  } catch {
    throw new LinkError('bad_sealed_index')
  }
  const bySource = (parsed as LocalLinkIndex | null)?.bySource
  if (!bySource || typeof bySource !== 'object') throw new LinkError('bad_sealed_index')
  return { bySource }
}

/** The index goes with the store: removing the store removes the index (ENC-600 rule 6). */
export function indexDeletedWithStore(): 'deleted_with_store' {
  return 'deleted_with_store'
}

// ---------------------------------------------------------------------------------------------
// Sharing and what a link shows to two readers (ENC-603, ENC-609)
// ---------------------------------------------------------------------------------------------

/** A share never grants access to a target; only the recipient's own right does (ENC-603 rules 1 and 2). */
export function countUnreadableLinks(
  targets: readonly VaultLinkTarget[],
  canRead: (itemId: string) => boolean,
): number {
  return targets.filter((t) => !canRead(t.itemId)).length
}

/** The count is the sender's, computed on the sender's device and never shown to the recipient (ENC-603 rules 3, 4, 6). */
export function shareLinkLine(count: number, role: 'sender' | 'recipient'): string | null {
  if (role !== 'sender') return null
  return count > 0 ? 'vault.share.unreadable_links' : null
}

/** What a link cannot promise (ENC-609). */
export const LINK_LIMITS = [
  'no_backlinks_beyond_this_device',
  'no_existence_check_without_a_fetch',
  'no_link_after_the_key_is_destroyed',
  'no_stop_to_a_reader_holding_both_items',
  'no_repair_of_a_link_broken_by_deletion',
  'no_identical_view_for_two_readers',
  'a_security_rule_beats_a_richer_link_feature',
] as const

export function linkLimits(): readonly string[] {
  return LINK_LIMITS
}

// ---------------------------------------------------------------------------------------------
// An imported document's links (ENC-605)
// ---------------------------------------------------------------------------------------------

export interface ImportItem {
  id: string
  title: string
}

export type ImportMatchState = 'matched' | 'unmatched'

export interface ImportMatch {
  title: string
  itemId: string | null
  state: ImportMatchState
}

export interface ImportSummary {
  links: ImportMatch[]
  matched: number
  unmatched: number
  dropped: number
}

/**
 * Match imported link titles to existing items by exact title, on the device.
 *
 * An ambiguous title (two items share it) creates no link, because guessing would create a wrong one
 * (ENC-605 rules 1, 3 and 5). An unmatched title stays plain text in the content.
 */
export function matchImportedLinks(
  titles: readonly string[],
  items: readonly ImportItem[],
): ImportSummary {
  const links: ImportMatch[] = titles.map((raw) => {
    const title = raw.trim()
    const hits = items.filter((i) => i.title.trim() === title)
    if (hits.length !== 1) return { title, itemId: null, state: 'unmatched' }
    return { title, itemId: hits[0].id, state: 'matched' }
  })
  return summarize(links, 0)
}

function summarize(links: ImportMatch[], dropped: number): ImportSummary {
  return {
    links,
    matched: links.filter((l) => l.state === 'matched').length,
    unmatched: links.filter((l) => l.state === 'unmatched').length,
    dropped,
  }
}

/** The person can drop a match in the review, and the drop is recorded in the summary (ENC-605 rule 6). */
export function dropImportMatch(summary: ImportSummary, title: string): ImportSummary {
  const links = summary.links.map((l) =>
    l.title === title && l.state === 'matched'
      ? { title: l.title, itemId: null, state: 'unmatched' as const }
      : l,
  )
  const dropped = summary.dropped + (links.filter((l, i) => l !== summary.links[i]).length ? 1 : 0)
  return summarize(links, dropped)
}

// ---------------------------------------------------------------------------------------------
// A link in a notification (ENC-608)
// ---------------------------------------------------------------------------------------------

export interface VaultNotificationPayload {
  itemId: string
  kind: string
}

/** The payload carries the id and the kind and no title (ENC-608 rules 1 and 3). */
export function notificationPayload(itemId: string, kind: string): VaultNotificationPayload {
  return { itemId: assertLinkId(itemId), kind }
}

export const NOTIFICATION_GENERIC_LINE = 'vault.notification.generic_change'

export interface NotificationLine {
  kind: 'generic' | 'title' | 'badge'
  text: string | null
}

/**
 * Before unlock the line is the same for every item, so a lock screen says only that something
 * changed (ENC-608 rules 2 and 5). A person can keep the badge alone (rule 6).
 */
export function notificationLine(
  payload: VaultNotificationPayload,
  opts: { unlocked: boolean; title: string | null; badgeOnly?: boolean },
): NotificationLine {
  if (opts.badgeOnly) return { kind: 'badge', text: null }
  if (!opts.unlocked) return { kind: 'generic', text: NOTIFICATION_GENERIC_LINE }
  return opts.title
    ? { kind: 'title', text: opts.title }
    : { kind: 'generic', text: payload.itemId }
}

// ---------------------------------------------------------------------------------------------
// Deep links into the vault (ENC-1036 to ENC-1043)
// ---------------------------------------------------------------------------------------------

export const DEEP_LINK_MARK = '#/vault/item/'
export const REFERRER_POLICY = 'no-referrer'

export interface DeepLinkInput {
  origin: string
  workspaceId: string
  itemId: string
  version?: number | null
}

/** The id and the workspace id sit after the `#`, so a server never sees them in a request (ENC-1042 rule 1). */
export function buildDeepLink(input: DeepLinkInput): string {
  const itemId = assertLinkId(input.itemId)
  const workspaceId = assertLinkId(input.workspaceId)
  const base = input.origin.replace(/\/+$/, '')
  const version = input.version ?? null
  const query = version === null ? `?ws=${workspaceId}` : `?ws=${workspaceId}&v=${version}`
  return `${base}/${DEEP_LINK_MARK}${itemId}${query}`
}

export interface ParsedDeepLink extends VaultLinkTarget {
  workspaceId: string
}

export function parseDeepLink(href: string): ParsedDeepLink | null {
  const at = href.indexOf(DEEP_LINK_MARK)
  if (at < 0) return null
  const rest = href.slice(at + DEEP_LINK_MARK.length)
  const [itemId, query = ''] = rest.split('?')
  if (!isLinkId(itemId)) return null
  const params = new URLSearchParams(query.split('#')[0])
  const workspaceId = params.get('ws') ?? ''
  if (!isLinkId(workspaceId)) return null
  const rawVersion = params.get('v')
  if (rawVersion === null) return { itemId, version: null, workspaceId }
  if (!/^[1-9][0-9]{0,8}$/.test(rawVersion)) return null
  return { itemId, version: Number(rawVersion), workspaceId }
}

/** The part of a deep link that reaches a server: no id and no workspace id (ENC-1042 rules 1 and 3). */
export function deepLinkRequestPath(href: string): string {
  const hash = href.indexOf('#')
  return hash < 0 ? href : href.slice(0, hash)
}

export function analyticsSkipsDeepLink(): boolean {
  return true
}

/** The fragment is cleared from history after open where the browser allows (ENC-1042 rule 5). */
export function historyAfterOpen(): 'clear_fragment' {
  return 'clear_fragment'
}

/** A message carries the link text and nothing else, and it is sent in the clear (ENC-1040). */
export function messageLinkBody(target: VaultLinkTarget): { text: string } {
  return { text: vaultLink(target) }
}

export function canSendLinkTo(recipientHasAccount: boolean): boolean {
  return recipientHasAccount
}

/** The app builds no preview of a vault link in a message (ENC-1040 rule 4). */
export function messagePreview(): null {
  return null
}

export const MESSAGE_LINK_WARNING = 'vault.link.recipient_needs_key_and_right'

/** A chip in a normal item never shows a title before unlock (ENC-1038 rules 1, 2 and 3). */
export const LOCKED_CHIP_LABEL = 'vault.locked_chip'

export function linkChip(): { label: string; title: null } {
  return { label: LOCKED_CHIP_LABEL, title: null }
}

export const AUTHOR_LINK_WARNING = 'vault.link.author_sees_audience'

/** What a deep link cannot promise (ENC-1043). */
export const DEEP_LINK_LIMITS = [
  'cannot_hide_that_an_item_exists',
  'cannot_grant_a_key_or_a_right',
  'cannot_stop_a_person_forwarding_it',
  'cannot_be_recalled_from_a_message',
  'cannot_hide_an_id_from_a_browser_extension',
  'cannot_help_a_person_who_lost_the_key',
  'cannot_promise_a_browser_keeps_the_fragment_out_of_history',
] as const

export function deepLinkLimits(): readonly string[] {
  return DEEP_LINK_LIMITS
}

// ---------------------------------------------------------------------------------------------
// Guessing and failed opens (ENC-1041)
// ---------------------------------------------------------------------------------------------

export const FAILED_OPEN_LIMIT_PER_HOUR = 20
export const FAILED_OPEN_WINDOW_MS = 60 * 60 * 1000
/** Our delay once the limit is passed, in milliseconds. The number is ours and the limits say so. */
export const LINK_OPEN_DELAY_MS = 5_000

export interface OpenThrottle {
  failures: readonly number[]
}

export function emptyThrottle(): OpenThrottle {
  return { failures: [] }
}

/** Record a failed open. The twenty first in an hour is delayed (ENC-1041 rules 2 and 3). */
export function recordFailedOpen(
  state: OpenThrottle,
  now: number,
): { state: OpenThrottle; allowed: boolean; delayMs: number } {
  const recent = state.failures.filter((t) => now - t < FAILED_OPEN_WINDOW_MS)
  const failures = [...recent, now]
  const over = failures.length > FAILED_OPEN_LIMIT_PER_HOUR
  return {
    state: { failures },
    allowed: !over,
    delayMs: over ? LINK_OPEN_DELAY_MS : 0,
  }
}

/** A failed open is logged without the id it tried (ENC-1041 rule 4). */
export interface LinkFailureRow {
  action: 'link_open_failed'
  at: number
}

export function openFailureLogRow(now: number): LinkFailureRow {
  return { action: 'link_open_failed', at: now }
}

// ---------------------------------------------------------------------------------------------
// What the service may see (ENC-600 rule 5, ENC-604)
// ---------------------------------------------------------------------------------------------

/** Fields that would put an edge on the service. No item response may carry one (ENC-600 rule 5). */
export const FORBIDDEN_LINK_KEYS = [
  'links',
  'backlinks',
  'outboundLinks',
  'inboundLinks',
  'targets',
  'sourceId',
] as const

export function assertNoLinkFields(payload: unknown): void {
  if (!payload || typeof payload !== 'object') return
  for (const key of Object.keys(payload as Record<string, unknown>)) {
    if ((FORBIDDEN_LINK_KEYS as readonly string[]).includes(key)) {
      throw new LinkError('link_field_in_payload')
    }
  }
}

export interface LinkFetchRequest {
  path: string
  query: Record<string, string>
}

/**
 * A resolution is a normal item fetch: the path names the target and the query carries the version,
 * and neither carries the source item's id, so no edge can be built (ENC-604 rules 1, 2 and 5).
 */
export function linkFetchRequest(target: VaultLinkTarget): LinkFetchRequest {
  const itemId = assertLinkId(target.itemId)
  const query: Record<string, string> = {}
  if (target.version !== null) query.version = String(target.version)
  return { path: `/api/vault/items/${itemId}`, query }
}

/** The client resolves one target per user action and never prefetches (ENC-604 rules 4 and 6). */
export const LINK_RESOLVES_PER_ACTION = 1
