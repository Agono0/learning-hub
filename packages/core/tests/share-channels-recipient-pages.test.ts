/**
 * The rules behind the share-link recipient pages (spec 52, SLK-101 to SLK-104): title and
 * preview cuts, the caps, the per-version diff and the link parsing.
 */
import { describe, expect, it } from 'vitest'
import {
  CURRENT_ITEMS_CAP,
  VERSION_ITEMS_CAP,
  capList,
  diffRecipientVersions,
  isLocalBehind,
  parseJoinLink,
  recipientItemPreview,
  recipientItemTitle,
} from '../src/share-channels/recipient-pages'

const item = (id: string, content: Record<string, unknown> = { front: id }, revision = 1) => ({
  id,
  content,
  revision,
})

describe('item title and preview', () => {
  it('takes the first non-empty string among front, title, name, question', () => {
    expect(recipientItemTitle({ front: '', title: 'T', name: 'N' })).toBe('T')
    expect(recipientItemTitle({ front: 3, question: 'Q?' })).toBe('Q?')
  })
  it('is null with no usable field, and cuts at 120', () => {
    expect(recipientItemTitle({ other: 'x' })).toBeNull()
    expect(recipientItemTitle({ front: 'a'.repeat(200) })).toHaveLength(120)
    expect(recipientItemTitle({ front: 'a'.repeat(200) }, 80)).toHaveLength(80)
  })
  it('previews four string fields, each cut at 60', () => {
    const p = recipientItemPreview({ a: 'x'.repeat(100), b: 1, c: 'c', d: 'd', e: 'e', f: 'f' })
    expect(p.split(' · ')).toEqual([`a: ${'x'.repeat(60)}`, 'c: c', 'd: d', 'e: e'])
  })
})

describe('caps', () => {
  it('shows the first 100 current items and counts the rest', () => {
    const items = Array.from({ length: 101 }, (_, i) => item(`i${i}`))
    const r = capList(items, CURRENT_ITEMS_CAP)
    expect(r.shown).toHaveLength(100)
    expect(r.hidden).toBe(1)
    expect(r.shown.at(-1)!.id).toBe('i99')
  })
  it('shows 50 per expanded version and nothing hidden under the cap', () => {
    expect(
      capList(
        Array.from({ length: 60 }, (_, i) => i),
        VERSION_ITEMS_CAP,
      ).hidden,
    ).toBe(10)
    expect(capList([1, 2], VERSION_ITEMS_CAP).hidden).toBe(0)
  })
})

describe('diffRecipientVersions', () => {
  const v1 = { version: 1, items: [item('a'), item('b')] }
  const v2 = { version: 2, items: [item('a', { front: 'a2' }), item('c')] }
  it('lists newest first and marks the current one', () => {
    const rows = diffRecipientVersions([v1, v2], 2)
    expect(rows.map((r) => r.version)).toEqual([2, 1])
    expect(rows.map((r) => r.isCurrent)).toEqual([true, false])
  })
  it('counts added, removed and changed against the previous version', () => {
    const [second] = diffRecipientVersions([v1, v2], 2)
    expect(second).toMatchObject({ added: 1, removed: 1, changed: 1, itemCount: 2 })
  })
  it('reports the first version as all added and none removed', () => {
    const rows = diffRecipientVersions([v1, v2], 2)
    expect(rows[1]).toMatchObject({ added: 2, removed: 0, changed: 0 })
  })
  it('reports one edited item as ~1 with +0 / -0', () => {
    const rows = diffRecipientVersions(
      [
        { version: 1, items: [item('a'), item('b')] },
        { version: 2, items: [item('a', { front: 'new' }), item('b')] },
      ],
      2,
    )
    expect(rows[0]).toMatchObject({ added: 0, removed: 0, changed: 1 })
  })
})

describe('isLocalBehind', () => {
  it('is true only below the current version', () => {
    expect(isLocalBehind(1, 2)).toBe(true)
    expect(isLocalBehind(2, 2)).toBe(false)
  })
})

describe('parseJoinLink', () => {
  it('reads the channel and host from the query and the token from the fragment', () => {
    expect(parseJoinLink('?v=2&c=ch1&h=https%3A%2F%2Fhost.example', '#t=tok')).toEqual({
      channelId: 'ch1',
      host: 'https://host.example',
      token: 'tok',
    })
  })
  it('never reads the token from the query', () => {
    expect(parseJoinLink('?c=ch1&t=leak', '').token).toBeNull()
  })
  it('turns an empty host and an empty or blank token into null', () => {
    expect(parseJoinLink('?c=ch1&h=', '#t=%20').host).toBeNull()
    expect(parseJoinLink('?c=ch1&h=%20', '#t=%20').token).toBeNull()
  })
  it('gives an empty channel id for an incomplete link', () => {
    expect(parseJoinLink('?v=2', '#t=x').channelId).toBe('')
  })
})
