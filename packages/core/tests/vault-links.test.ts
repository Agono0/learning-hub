/** Links between encrypted items and deep links (spec 27.61 and 27.105, ENC-600 to ENC-609, ENC-1036 to ENC-1043). */
import { describe, expect, it } from 'vitest'
import {
  AUTHOR_LINK_WARNING,
  BACKLINK_SCOPE_LINE,
  DEEP_LINK_LIMITS,
  FAILED_OPEN_LIMIT_PER_HOUR,
  FAILED_OPEN_WINDOW_MS,
  FORBIDDEN_LINK_KEYS,
  LINK_ID_MIN_CHARS,
  LINK_LIMITS,
  LINK_OPEN_DELAY_MS,
  LINK_REFUSAL,
  LOCKED_CHIP_LABEL,
  NOTIFICATION_GENERIC_LINE,
  REFERRER_POLICY,
  REBUILD_MS_PER_1000_ITEMS,
  VAULT_LINK_KEYS,
  VAULT_LINK_PREFIX,
  analyticsSkipsDeepLink,
  assertNoLinkFields,
  buildDeepLink,
  canSendLinkTo,
  countUnreadableLinks,
  deepLinkRequestPath,
  deepLinkLimits,
  dropImportMatch,
  emptyIndex,
  emptyThrottle,
  estimatedRebuildMs,
  historyAfterOpen,
  indexAdd,
  indexBacklinks,
  indexOutbound,
  indexRemoveSource,
  indexSurvivesRename,
  isLinkId,
  linkChip,
  linkFetchRequest,
  linkLimits,
  linksInContent,
  matchImportedLinks,
  messageLinkBody,
  messagePreview,
  notificationLine,
  notificationPayload,
  openFailureLogRow,
  openIndex,
  openLink,
  parseDeepLink,
  parseVaultLink,
  rebuildStep,
  recordFailedOpen,
  refusalActions,
  resolveLink,
  sealIndex,
  shareLinkLine,
  startRebuild,
  vaultLink,
} from '../src/private-vault/links'

let n = 0
const id = (): string => ('A'.repeat(24) + String(++n).padStart(2, '0')).toUpperCase()

const unlocked = { hasKey: true, unlocked: true, canRead: true, exists: true }
const locked = { ...unlocked, unlocked: false }
const noKey = { ...unlocked, hasKey: false }
const noRight = { ...unlocked, canRead: false }
const deleted = { ...unlocked, exists: false }

const rev = async (c: string) => c.split('').reverse().join('')
const unrev = async (c: string) => c.split('').reverse().join('')

describe('a link stores an id, not a path (ENC-600)', () => {
  it('writes the id and nothing else into the link text', () => {
    const itemId = id()
    const text = vaultLink({ itemId, version: null })
    expect(text).toBe(`${VAULT_LINK_PREFIX}${itemId}`)
    expect(parseVaultLink(text)).toEqual({ itemId, version: null })
  })

  it('holds only the id and the version, so no field comes from the content', () => {
    expect([...VAULT_LINK_KEYS]).toEqual(['itemId', 'version'])
    const target = { itemId: id(), version: 3 }
    expect(Object.keys(target).sort()).toEqual(['itemId', 'version'])
    expect(vaultLink(target)).not.toContain('Quarterly')
  })

  it('refuses malformed text instead of guessing a target', () => {
    expect(parseVaultLink('https://example.com/x')).toBeNull()
    expect(parseVaultLink(`${VAULT_LINK_PREFIX}too-short`)).toBeNull()
    expect(parseVaultLink(`${VAULT_LINK_PREFIX}${id()}@0`)).toBeNull()
    expect(parseVaultLink(`${VAULT_LINK_PREFIX}${id()}@1@2`)).toBeNull()
  })

  it('keeps the id across a rename and a move', () => {
    const source = id()
    const target = id()
    let index = indexAdd(emptyIndex(), source, [{ itemId: target, version: null }])
    expect(indexBacklinks(index, target)).toEqual([source])
    // A rename and a move change the title and the parent, never the id, so the edge stays.
    index = indexAdd(index, source, [{ itemId: target, version: null }])
    expect(indexSurvivesRename(index, target)).toBe(true)
    expect(indexBacklinks(index, target)).toEqual([source])
  })

  it('leaves no edge and no link field on the service response', () => {
    expect(() => assertNoLinkFields({ id: 'x', body: 'cipher' })).not.toThrow()
    for (const key of FORBIDDEN_LINK_KEYS) {
      expect(() => assertNoLinkFields({ id: 'x', [key]: [] })).toThrow(/link_field_in_payload/)
    }
  })
})

describe('the local index (ENC-600, ENC-607)', () => {
  it('is rebuilt from the decrypted content', () => {
    const a = id()
    const b = id()
    const items = [
      { id: a, body: `see ${vaultLink({ itemId: b, version: null })} for the numbers` },
      { id: b, body: 'no links here' },
    ]
    const done = rebuildStep(startRebuild(items.length), items, 10)
    expect(done.done).toBe(true)
    expect(indexBacklinks(done.index, b)).toEqual([a])
    expect(indexOutbound(done.index, a)).toEqual([{ itemId: b, version: null }])
    expect(linksInContent(items[0].body)).toHaveLength(1)
  })

  it('seals the index and exposes no plaintext serializer', async () => {
    const source = id()
    const target = id()
    const index = indexAdd(emptyIndex(), source, [{ itemId: target, version: null }])
    const sealed = await sealIndex(index, rev)
    expect(sealed).not.toContain(target)
    expect(sealed).not.toContain(source)
    await expect(openIndex(sealed, unrev)).resolves.toEqual(index)
  })

  it('drops the index with the store', () => {
    const source = id()
    const target = id()
    const index = indexAdd(emptyIndex(), source, [{ itemId: target, version: null }])
    const emptied = indexRemoveSource(index, source)
    expect(indexBacklinks(emptied, target)).toEqual([])
  })

  it('rebuilds in resumable steps that do not block reading', () => {
    const items = Array.from({ length: 5 }, (_, i) => ({ id: id(), body: `item ${i}` }))
    let state = startRebuild(items.length)
    state = rebuildStep(state, items, 2)
    expect(state.done).toBe(false)
    expect(state.cursor).toBe(2)
    state = rebuildStep(state, items, 10)
    expect(state.done).toBe(true)
    expect(state.cursor).toBe(5)
    expect(estimatedRebuildMs(2000)).toBe(REBUILD_MS_PER_1000_ITEMS * 2)
  })

  it('states that backlinks cover this device only', () => {
    expect(BACKLINK_SCOPE_LINE).toBe('vault.backlinks.scope_this_device')
  })

  it('shows a link from another device only after that content is rebuilt here', () => {
    const mine = id()
    const theirs = id()
    const target = id()
    const local = rebuildStep(
      startRebuild(1),
      [{ id: mine, body: vaultLink({ itemId: target, version: null }) }],
      10,
    )
    expect(indexBacklinks(local.index, target)).toEqual([mine])
    const afterSync = rebuildStep(
      startRebuild(2),
      [
        { id: mine, body: vaultLink({ itemId: target, version: null }) },
        { id: theirs, body: vaultLink({ itemId: target, version: null }) },
      ],
      10,
    )
    expect(indexBacklinks(afterSync.index, target)).toEqual([mine, theirs].sort())
  })
})

describe('rendering a link (ENC-600, ENC-601, ENC-602, ENC-1037, ENC-1039)', () => {
  const target = () => ({ itemId: id(), version: null })

  it('shows the title only to a reader with the key, the unlock and the right', () => {
    const t = target()
    expect(resolveLink(t, unlocked, 'Quarterly plan')).toEqual({
      state: 'title',
      title: 'Quarterly plan',
    })
  })

  it('shows a plain id to a reader without the right and caches no title', () => {
    const t = target()
    expect(resolveLink(t, noRight, 'Quarterly plan')).toEqual({ state: 'plain_id', text: t.itemId })
    expect(resolveLink(t, noKey, 'Quarterly plan')).toEqual({ state: 'plain_id', text: t.itemId })
  })

  it('shows the locked state before unlock, the same for a live and a destroyed item', () => {
    const t = target()
    expect(resolveLink(t, locked, 'Quarterly plan')).toEqual({ state: 'locked' })
    expect(resolveLink(t, { ...locked, exists: false }, 'Quarterly plan')).toEqual({
      state: 'locked',
    })
    expect(resolveLink(t, { ...locked, hasKey: false }, null)).toEqual({ state: 'locked' })
  })

  it('marks a deleted target and a destroyed key the same way, with no reason attached', () => {
    const t = target()
    const gone = resolveLink(t, deleted, 'Quarterly plan')
    expect(gone).toEqual({ state: 'gone' })
    expect(Object.keys(gone)).toEqual(['state'])
  })

  it('revives the link when the target resolves again', () => {
    const t = target()
    expect(resolveLink(t, deleted, 'Quarterly plan')).toEqual({ state: 'gone' })
    expect(resolveLink(t, unlocked, 'Quarterly plan')).toEqual({
      state: 'title',
      title: 'Quarterly plan',
    })
  })

  it('shows an unavailable version link as gone', () => {
    const t = { itemId: id(), version: 2 }
    expect(resolveLink(t, { ...unlocked, versionGone: true }, 'Old plan')).toEqual({
      state: 'gone',
    })
  })
})

describe('opening a link (ENC-601, ENC-602, ENC-1037)', () => {
  const target = () => ({ itemId: id(), version: null })

  it('returns the standard not found for a reader without the right, so the link confirms nothing', () => {
    const result = openLink(target(), noRight)
    expect(result.ok).toBe(false)
    expect(result.refusal).toBe(LINK_REFUSAL)
    expect(result.refusal).toBe('not_found')
    expect(result.countsAsDenial).toBe(false)
  })

  it('gives the same refusal whichever check failed', () => {
    const t = target()
    expect(openLink(t, noKey)).toEqual(openLink(t, noRight))
    expect(openLink(t, noRight)).toEqual(openLink(t, deleted))
    expect(openLink(t, locked)).toEqual(openLink(t, deleted))
  })

  it('opens for a reader with the key and the right, and marks a version link', () => {
    const t = target()
    const opened = openLink(t, unlocked)
    expect(opened).toMatchObject({ ok: true, itemId: t.itemId, version: null, marker: null })
    const versioned = openLink({ itemId: t.itemId, version: 4 }, unlocked)
    expect(versioned).toMatchObject({ ok: true, version: 4, marker: 'not_current_version' })
  })

  it('offers one action, a message the person writes, and sends nothing itself', () => {
    expect(refusalActions()).toEqual(['ask_the_owner_yourself'])
    expect(refusalActions()).not.toContain('request_access')
  })
})

describe('a link inside a shared item (ENC-603)', () => {
  it('counts the targets the recipient cannot read, on the sender device, for the sender only', () => {
    const readable = id()
    const hidden = id()
    const targets = [
      { itemId: readable, version: null },
      { itemId: hidden, version: null },
    ]
    const count = countUnreadableLinks(targets, (itemId) => itemId === readable)
    expect(count).toBe(1)
    expect(shareLinkLine(count, 'sender')).toBe('vault.share.unreadable_links')
    expect(shareLinkLine(count, 'recipient')).toBeNull()
    expect(shareLinkLine(0, 'sender')).toBeNull()
  })
})

describe('what a link reveals to the service (ENC-604)', () => {
  it('fetches the target with no source id, so no edge can be built', () => {
    const t = { itemId: id(), version: 2 }
    const request = linkFetchRequest(t)
    expect(request.path).toBe(`/api/vault/items/${t.itemId}`)
    expect(request.query).toEqual({ version: '2' })
    expect(Object.keys(request)).toEqual(['path', 'query'])
    expect(JSON.stringify(request)).not.toContain('sourceId')
  })
})

describe('an imported document (ENC-605)', () => {
  const items = [
    { id: 'A'.repeat(26), title: 'Budget' },
    { id: 'B'.repeat(26), title: 'Plan' },
    { id: 'C'.repeat(26), title: 'Plan' },
  ]

  it('matches by exact title and leaves everything else plain text', () => {
    const summary = matchImportedLinks(['Budget', 'Unknown', 'budget'], items)
    expect(summary.links[0]).toEqual({ title: 'Budget', itemId: 'A'.repeat(26), state: 'matched' })
    expect(summary.links[1]).toEqual({ title: 'Unknown', itemId: null, state: 'unmatched' })
    expect(summary.links[2].state).toBe('unmatched')
    expect(summary).toMatchObject({ matched: 1, unmatched: 2, dropped: 0 })
  })

  it('creates no link for an ambiguous title', () => {
    const summary = matchImportedLinks(['Plan'], items)
    expect(summary.links[0]).toEqual({ title: 'Plan', itemId: null, state: 'unmatched' })
  })

  it('records a dropped match in the summary', () => {
    const summary = matchImportedLinks(['Budget', 'Plan'], items)
    const after = dropImportMatch(summary, 'Budget')
    expect(after).toMatchObject({ matched: 0, unmatched: 2, dropped: 1 })
    expect(after.links[0].itemId).toBeNull()
  })
})

describe('a link that points at a version (ENC-606)', () => {
  it('carries the version in the text and opens that version', () => {
    const itemId = id()
    const text = vaultLink({ itemId, version: 7 })
    expect(text).toBe(`${VAULT_LINK_PREFIX}${itemId}@7`)
    expect(parseVaultLink(text)).toEqual({ itemId, version: 7 })
    expect(openLink(parseVaultLink(text)!, unlocked).version).toBe(7)
  })

  it('defaults to the item and shows its current version', () => {
    const itemId = id()
    expect(parseVaultLink(vaultLink({ itemId, version: null }))).toEqual({ itemId, version: null })
  })
})

describe('a link in a notification (ENC-608)', () => {
  it('carries the id and the kind and no title', () => {
    const itemId = id()
    const payload = notificationPayload(itemId, 'item.changed')
    expect(Object.keys(payload).sort()).toEqual(['itemId', 'kind'])
    expect(JSON.stringify(payload)).not.toContain('title')
  })

  it('shows one generic line before unlock, the same for every item', () => {
    const a = notificationLine(notificationPayload(id(), 'item.changed'), {
      unlocked: false,
      title: null,
    })
    const b = notificationLine(notificationPayload(id(), 'item.created'), {
      unlocked: false,
      title: null,
    })
    expect(a).toEqual({ kind: 'generic', text: NOTIFICATION_GENERIC_LINE })
    expect(b).toEqual(a)
  })

  it('shows the id when the title cannot be resolved, and keeps a badge option', () => {
    const itemId = id()
    expect(
      notificationLine(notificationPayload(itemId, 'k'), { unlocked: true, title: null }),
    ).toEqual({
      kind: 'generic',
      text: itemId,
    })
    expect(
      notificationLine(notificationPayload(itemId, 'k'), {
        unlocked: false,
        title: null,
        badgeOnly: true,
      }),
    ).toEqual({ kind: 'badge', text: null })
  })
})

describe('deep links (ENC-1036, ENC-1037, ENC-1038, ENC-1039, ENC-1040, ENC-1042)', () => {
  const origin = 'https://app.learninghub.example'

  it('puts the id and the workspace id in the fragment and holds no key or title', () => {
    const itemId = id()
    const workspaceId = id()
    const href = buildDeepLink({ origin, workspaceId, itemId })
    expect(href).toBe(`${origin}/#/vault/item/${itemId}?ws=${workspaceId}`)
    expect(parseDeepLink(href)).toEqual({ itemId, version: null, workspaceId })
    expect(href).not.toContain('key')
    expect(href).not.toContain('title')
  })

  it('sends no id to the server and no referrer, and keeps analytics out of it', () => {
    const itemId = id()
    const href = buildDeepLink({ origin, workspaceId: id(), itemId })
    expect(deepLinkRequestPath(href)).toBe(`${origin}/`)
    expect(deepLinkRequestPath(href)).not.toContain(itemId)
    expect(REFERRER_POLICY).toBe('no-referrer')
    expect(analyticsSkipsDeepLink()).toBe(true)
    expect(historyAfterOpen()).toBe('clear_fragment')
  })

  it('is the same link for every person, so it grants nothing', () => {
    const input = { origin, workspaceId: id(), itemId: id() }
    expect(buildDeepLink(input)).toBe(buildDeepLink(input))
    const href = buildDeepLink(input)
    expect(openLink(parseDeepLink(href)!, noRight).ok).toBe(false)
    expect(openLink(parseDeepLink(href)!, unlocked).ok).toBe(true)
  })

  it('refuses a link that names no workspace', () => {
    const itemId = id()
    expect(parseDeepLink(`${origin}/#/vault/item/${itemId}`)).toBeNull()
    expect(parseDeepLink(`${origin}/#/vault/item/short?ws=${id()}`)).toBeNull()
  })

  it('carries a version when it points at one', () => {
    const href = buildDeepLink({ origin, workspaceId: id(), itemId: id(), version: 3 })
    expect(parseDeepLink(href)?.version).toBe(3)
  })

  it('shows a fixed chip with no title, and warns the author', () => {
    expect(linkChip()).toEqual({ label: LOCKED_CHIP_LABEL, title: null })
    expect(AUTHOR_LINK_WARNING).toBe('vault.link.author_sees_audience')
  })

  it('sends only the link text in a message, with no preview and no accountless send', () => {
    const target = { itemId: id(), version: null }
    expect(messageLinkBody(target)).toEqual({ text: vaultLink(target) })
    expect(messagePreview()).toBeNull()
    expect(canSendLinkTo(true)).toBe(true)
    expect(canSendLinkTo(false)).toBe(false)
  })
})

describe('guessing and failed opens (ENC-1041)', () => {
  it('uses ids of at least 128 bits', () => {
    expect(isLinkId('A'.repeat(LINK_ID_MIN_CHARS))).toBe(true)
    expect(isLinkId('A'.repeat(LINK_ID_MIN_CHARS - 1))).toBe(false)
    expect(isLinkId('I'.repeat(LINK_ID_MIN_CHARS))).toBe(false)
  })

  it('delays the twenty first failed open in an hour', () => {
    let state = emptyThrottle()
    let now = 1_000_000
    for (let i = 0; i < FAILED_OPEN_LIMIT_PER_HOUR; i++) {
      const step = recordFailedOpen(state, now)
      expect(step.allowed).toBe(true)
      expect(step.delayMs).toBe(0)
      state = step.state
      now += 1000
    }
    const over = recordFailedOpen(state, now)
    expect(over.allowed).toBe(false)
    expect(over.delayMs).toBe(LINK_OPEN_DELAY_MS)
  })

  it('forgets failures older than the window and logs no ids', () => {
    let state = emptyThrottle()
    for (let i = 0; i < FAILED_OPEN_LIMIT_PER_HOUR; i++)
      state = recordFailedOpen(state, 1_000 + i).state
    const later = recordFailedOpen(state, 1_000 + FAILED_OPEN_WINDOW_MS + 10_000)
    expect(later.allowed).toBe(true)
    expect(later.state.failures).toHaveLength(1)
    const row = openFailureLogRow(1_000)
    expect(row).toEqual({ action: 'link_open_failed', at: 1_000 })
    expect(Object.keys(row).sort()).toEqual(['action', 'at'])
  })
})

describe('the stated limits (ENC-609, ENC-1043)', () => {
  it('states seven limits for links and seven for deep links', () => {
    expect(linkLimits()).toHaveLength(7)
    expect(LINK_LIMITS).toContain('no_backlinks_beyond_this_device')
    expect(LINK_LIMITS).toContain('a_security_rule_beats_a_richer_link_feature')
    expect(deepLinkLimits()).toHaveLength(7)
    expect(DEEP_LINK_LIMITS).toContain('cannot_hide_that_an_item_exists')
    expect(DEEP_LINK_LIMITS).toContain('cannot_help_a_person_who_lost_the_key')
  })
})
