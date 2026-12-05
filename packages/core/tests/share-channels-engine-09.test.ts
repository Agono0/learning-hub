/**
 * Collab spec pages 11, 19, 128, 129, 131, 132 and 133 (share-channels engine).
 *
 * Only the rows the pages mark [x] or [~] are asserted here, and each assertion runs the real
 * engine functions. Rows marked [ ] (preview screens, badges, publish screens, labels) are not built
 * and are not tested here: the pages list them as not proven.
 */
import { describe, expect, it } from 'vitest'
import {
  CourseLessonPayloadSchema,
  ChannelVisibilitySchema,
  DeckCardPayloadSchema,
  INVITE_TOKEN_FORMAT,
  INVITE_TOKEN_PREFIX,
  MIN_INVITE_SECRET_LENGTH,
  applyAllPendingVersions,
  applyChannelUpdate,
  canSubscribe,
  createChannel,
  diffVersions,
  issueInviteToken,
  pendingVersions,
  publishUpdate,
  subscribeToChannel,
  validateManifestPayloads,
  validateVersionPayloads,
  verifyInviteToken,
  verifyManifest,
  type ChannelVersion,
  type LocalItem,
} from '../src/share-channels/engine'

const T0 = '2026-01-01T00:00:00Z'
const T1 = '2026-02-01T00:00:00Z'
const T2 = '2026-03-01T00:00:00Z'
const SECRET = 'secret-123'

function deckManifest(visibility: 'link' | 'invite' = 'link') {
  return createChannel({
    channelId: 'ch-09',
    type: 'deck',
    title: 'Biology deck',
    authorHandle: 'heron',
    visibility,
    items: [
      { id: 'a', content: { front: 'Q-a', back: 'A-a' } },
      { id: 'b', content: { front: 'Q-b', back: 'A-b' } },
      { id: 'c', content: { front: 'Q-c', back: 'A-c' } },
    ],
    now: T0,
  })
}

/** A learner's copy of every item in a version, as a first apply would create it. */
function firstApply(version: ChannelVersion): LocalItem[] {
  return applyChannelUpdate([], version).items
}

describe('COL 11 channel engine versions items and protects learner state [~]', () => {
  it('a clean update adopts the new publisher content and keeps the learner state', () => {
    const m1 = deckManifest()
    const local = firstApply(m1.versions[0]).map((item) =>
      item.channelItemId === 'a' ? { ...item, learnerState: { due: '2026-01-05' } } : item,
    )
    const m2 = publishUpdate(m1, [
      { id: 'a', content: { front: 'Q-a', back: 'A-a corrected' } },
      { id: 'b', content: { front: 'Q-b', back: 'A-b' } },
      { id: 'c', content: { front: 'Q-c', back: 'A-c' } },
    ], 'Fix', T1)
    const { items, result } = applyChannelUpdate(local, m2.versions[1])
    const a = items.find((i) => i.channelItemId === 'a')
    expect(a?.localContent).toEqual({ front: 'Q-a', back: 'A-a corrected' })
    expect(a?.learnerState).toEqual({ due: '2026-01-05' })
    expect(result.updatedCount).toBe(1)
    expect(result.conflictCount).toBe(0)
  })

  it('an item the publisher removed stays locally with its learner state', () => {
    const m1 = deckManifest()
    const local = firstApply(m1.versions[0]).map((item) =>
      item.channelItemId === 'b' ? { ...item, learnerState: { reps: 3 } } : item,
    )
    const m2 = publishUpdate(m1, [
      { id: 'a', content: { front: 'Q-a', back: 'A-a' } },
      { id: 'c', content: { front: 'Q-c', back: 'A-c' } },
    ], 'Drop b', T1)
    const { items } = applyChannelUpdate(local, m2.versions[1])
    const b = items.find((i) => i.channelItemId === 'b')
    expect(b?.learnerState).toEqual({ reps: 3 })
    expect(b?.localContent).toEqual({ front: 'Q-b', back: 'A-b' })
  })
})

describe('COL 19 link and invite visibility with signed invite tokens [~]', () => {
  it('the channel visibility is one of the two modes', () => {
    expect(ChannelVisibilitySchema.options).toEqual(['link', 'invite'])
    expect(ChannelVisibilitySchema.safeParse('public').success).toBe(false)
  })

  it('a link channel opens to anyone holding the manifest, with no token', () => {
    expect(canSubscribe(deckManifest('link'))).toEqual({ allowed: true })
  })

  it('an invite channel refuses a subscriber with no token', () => {
    const result = canSubscribe(deckManifest('invite'))
    expect(result.allowed).toBe(false)
    expect(result.reason).toMatch(/invite-only/)
  })

  it('an invite channel admits the holder of a token signed with the creator secret', () => {
    const token = issueInviteToken('ch-09', SECRET)
    expect(canSubscribe(deckManifest('invite'), token, SECRET)).toEqual({ allowed: true })
  })
})

describe('COL 128 channel invite tokens [x]', () => {
  it('issues a token in the exact format: prefix plus 22 base64url characters', () => {
    const token = issueInviteToken('ch-09', SECRET)
    expect(token).toMatch(INVITE_TOKEN_FORMAT)
    expect(token.startsWith(INVITE_TOKEN_PREFIX)).toBe(true)
    expect(token).toHaveLength(INVITE_TOKEN_PREFIX.length + 22)
  })

  it('is deterministic for the same channel and secret', () => {
    expect(issueInviteToken('ch-09', SECRET)).toBe(issueInviteToken('ch-09', SECRET))
  })

  it('is bound to its channel: a token for one channel fails on another', () => {
    const token = issueInviteToken('ch-a', SECRET)
    expect(verifyInviteToken('ch-a', SECRET, token)).toBe(true)
    expect(verifyInviteToken('ch-b', SECRET, token)).toBe(false)
  })

  it('a new secret invalidates the outstanding token', () => {
    const token = issueInviteToken('ch-a', SECRET)
    expect(verifyInviteToken('ch-a', 'rotated-secret', token)).toBe(false)
  })

  it('the minimum secret length is 8 and issuing under it throws', () => {
    expect(MIN_INVITE_SECRET_LENGTH).toBe(8)
    expect(() => issueInviteToken('ch-a', 'short')).toThrow(/at least 8/)
  })

  it('verify is false for a secret under 8 characters', () => {
    expect(verifyInviteToken('ch-a', 'short', `${INVITE_TOKEN_PREFIX}${'a'.repeat(22)}`)).toBe(false)
  })

  it('refuses an old 8 hex token with a re-issue reason', () => {
    const result = canSubscribe(deckManifest('invite'), 'deadbeef', SECRET)
    expect(result.allowed).toBe(false)
    expect(result.reason).toMatch(/not in the current format/)
    expect(result.reason).toMatch(/ask the creator/i)
  })

  it('refuses a well-formed token issued for another channel, and names the next step', () => {
    const other = issueInviteToken('ch-other', SECRET)
    const result = canSubscribe(deckManifest('invite'), other, SECRET)
    expect(result.allowed).toBe(false)
    expect(result.reason).toMatch(/does not match this channel/)
    expect(result.reason).toMatch(/ask the creator/i)
  })

  it('without the creator secret a well-formed token is accepted locally', () => {
    const token = issueInviteToken('ch-09', SECRET)
    expect(canSubscribe(deckManifest('invite'), token)).toEqual({ allowed: true })
  })
})

describe('COL 129 channel update preview and migration [x]', () => {
  it('diffs two versions into added, removed, changed and unchanged groups', () => {
    const m1 = deckManifest()
    const m2 = publishUpdate(m1, [
      { id: 'a', content: { front: 'Q-a', back: 'A-a' } },
      { id: 'b', content: { front: 'Q-b', back: 'A-b changed' } },
      { id: 'd', content: { front: 'Q-d', back: 'A-d' } },
    ], 'Diff', T1)
    expect(diffVersions(m1.versions[0], m2.versions[1])).toEqual({
      addedIds: ['d'],
      removedIds: ['c'],
      changedIds: ['b'],
      unchangedIds: ['a'],
    })
  })

  it('the revision decides what counts as changed', () => {
    const m1 = deckManifest()
    const v1 = m1.versions[0]
    const bumped: ChannelVersion = {
      ...v1,
      items: v1.items.map((i) => (i.id === 'a' ? { ...i, revision: 2 } : i)),
    }
    expect(diffVersions(v1, bumped).changedIds).toEqual(['a'])
  })

  it('pending versions come back oldest first and are empty when the subscriber is current', () => {
    const m1 = deckManifest()
    const m2 = publishUpdate(m1, [{ id: 'a', content: { front: 'Q', back: 'x' } }], 'two', T1)
    const m3 = publishUpdate(m2, [{ id: 'a', content: { front: 'Q', back: 'y' } }], 'three', T2)
    const behind = { ...subscribeToChannel('ch-09', T0), localVersion: 1 }
    expect(pendingVersions(behind, m3).map((v) => v.version)).toEqual([2, 3])
    const current = { ...subscribeToChannel('ch-09', T0), localVersion: 3 }
    expect(pendingVersions(current, m3)).toEqual([])
  })

  it('folds the counts of several pending versions and dedupes a conflict on one item', () => {
    const m1 = createChannel({
      channelId: 'ch-09',
      type: 'deck',
      title: 'Deck',
      authorHandle: 'heron',
      visibility: 'link',
      items: [{ id: 'x', content: { front: 'Q', back: 'A' } }],
      now: T0,
    })
    const m2 = publishUpdate(m1, [{ id: 'x', content: { front: 'Q', back: 'A2' } }], 'two', T1)
    const m3 = publishUpdate(m2, [{ id: 'x', content: { front: 'Q', back: 'A3' } }], 'three', T2)
    const local: LocalItem[] = [
      {
        channelItemId: 'x',
        channelContent: { front: 'Q', back: 'A' },
        channelRevision: 1,
        localContent: { front: 'Q', back: 'mine' },
        learnerState: {},
      },
    ]
    const sub = { ...subscribeToChannel('ch-09', T0), localVersion: 1 }
    const out = applyAllPendingVersions(local, sub, m3)
    expect(out.appliedVersions).toEqual([2, 3])
    expect(out.result.conflictCount).toBe(1)
    expect(out.result.conflicts).toEqual(['x'])
    expect(out.result.newVersion).toBe(3)
    expect(out.items[0]?.localContent).toEqual({ front: 'Q', back: 'mine' })
  })
})

describe('COL 131 channel payload validation [x]', () => {
  it('a deck card needs a front and a back, and tags default to an empty list', () => {
    expect(DeckCardPayloadSchema.parse({ front: 'Q', back: 'A' }).tags).toEqual([])
    expect(DeckCardPayloadSchema.safeParse({ front: '', back: 'A' }).success).toBe(false)
    expect(DeckCardPayloadSchema.safeParse({ front: 'Q' }).success).toBe(false)
  })

  it('a course lesson needs positive whole minutes when given', () => {
    const base = { title: 'Lesson', body: 'Text' }
    expect(CourseLessonPayloadSchema.safeParse({ ...base, estimatedMinutes: 15 }).success).toBe(true)
    expect(CourseLessonPayloadSchema.safeParse({ ...base, estimatedMinutes: 0 }).success).toBe(false)
    expect(CourseLessonPayloadSchema.safeParse({ ...base, estimatedMinutes: -5 }).success).toBe(false)
    expect(CourseLessonPayloadSchema.safeParse({ ...base, estimatedMinutes: 2.5 }).success).toBe(false)
  })

  it('reports one issue per invalid item, naming the item', () => {
    const version: ChannelVersion = {
      version: 1,
      publishedAt: T0,
      changelog: '',
      checksum: 'abcd',
      items: [
        { id: 'ok', content: { front: 'Q', back: 'A' }, revision: 1 },
        { id: 'bad', content: { back: 'A' }, revision: 1 },
      ],
    }
    const issues = validateVersionPayloads('deck', version)
    expect(issues).toHaveLength(1)
    expect(issues[0]?.itemId).toBe('bad')
    expect(issues[0]?.message).toMatch(/front/)
  })

  it('marks a non-object payload with the root marker', () => {
    const version: ChannelVersion = {
      version: 1,
      publishedAt: T0,
      changelog: '',
      checksum: 'abcd',
      items: [{ id: 'r', content: 'oops' as unknown as Record<string, unknown>, revision: 1 }],
    }
    const issues = validateVersionPayloads('course', version)
    expect(issues).toHaveLength(1)
    expect(issues[0]?.message).toMatch(/^\(root\)/)
  })

  it('verifies the checksum of every version, and a changed item breaks that version only', () => {
    const m1 = deckManifest()
    const m2 = publishUpdate(m1, [{ id: 'a', content: { front: 'Q-a', back: 'changed' } }], 'two', T1)
    expect(verifyManifest(m2)).toEqual({ ok: true, badVersions: [] })
    const tampered = {
      ...m2,
      versions: m2.versions.map((v) =>
        v.version === 2
          ? { ...v, items: [{ ...v.items[0]!, content: { front: 'Q-a', back: 'tampered' } }] }
          : v,
      ),
    }
    expect(verifyManifest(tampered)).toEqual({ ok: false, badVersions: [2] })
  })

  it('checks every version of a manifest, and only reads it', () => {
    const m1 = createChannel({
      channelId: 'ch-09',
      type: 'course',
      title: 'Course',
      authorHandle: 'heron',
      visibility: 'link',
      items: [{ id: 'l1', content: { title: 'Lesson', body: 'Text', estimatedMinutes: 10 } }],
      now: T0,
    })
    const m2 = publishUpdate(m1, [{ id: 'l1', content: { body: 'No title here' } }], 'two', T1)
    const before = JSON.stringify(m2)
    const report = validateManifestPayloads(m2)
    expect(report.ok).toBe(false)
    expect(report.issues).toHaveLength(1)
    expect(report.issues[0]).toMatchObject({ version: 2, itemId: 'l1' })
    expect(JSON.stringify(m2)).toBe(before)
  })
})

describe('COL 132 channel publishing rules [x]', () => {
  it('a new channel starts at revision 1 with the default changelog and no update note', () => {
    const m = deckManifest()
    const v = m.versions[0]
    expect(v?.items.every((i) => i.revision === 1)).toBe(true)
    expect(v?.changelog).toBe('Initial publication')
    expect('updateNote' in (v ?? {})).toBe(false)
  })

  it('a version without a note carries no note key, and a note is kept when given', () => {
    const m1 = deckManifest()
    const plain = publishUpdate(m1, [{ id: 'a', content: { front: 'Q', back: 'x' } }], 'plain', T1)
    expect('updateNote' in plain.versions[1]!).toBe(false)
    const noted = publishUpdate(m1, [{ id: 'a', content: { front: 'Q', back: 'x' } }], 'noted', T1, 'Fixed a typo')
    expect(noted.versions[1]?.updateNote).toBe('Fixed a typo')
  })

  it('an unchanged item keeps its revision', () => {
    const m1 = deckManifest()
    const m2 = publishUpdate(m1, [{ id: 'a', content: { front: 'Q-a', back: 'A-a' } }], 'same', T1)
    expect(m2.versions[1]?.items[0]?.revision).toBe(1)
  })

  it('a changed item bumps its revision', () => {
    const m1 = deckManifest()
    const m2 = publishUpdate(m1, [{ id: 'a', content: { front: 'Q-a', back: 'changed' } }], 'changed', T1)
    expect(m2.versions[1]?.items[0]?.revision).toBe(2)
  })

  it('a change of key order alone bumps the revision', () => {
    const m1 = createChannel({
      channelId: 'ch-09',
      type: 'deck',
      title: 'Deck',
      authorHandle: 'heron',
      visibility: 'link',
      items: [{ id: 'k', content: { a: 1, b: 2 } }],
      now: T0,
    })
    const m2 = publishUpdate(m1, [{ id: 'k', content: { b: 2, a: 1 } }], 'order', T1)
    expect(m2.versions[1]?.items[0]?.revision).toBe(2)
  })

  it('an item left out of the new version is removed, and older versions keep it', () => {
    const m1 = deckManifest()
    const m2 = publishUpdate(m1, [{ id: 'a', content: { front: 'Q-a', back: 'A-a' } }], 'trim', T1)
    expect(m2.versions[1]?.items.map((i) => i.id)).toEqual(['a'])
    expect(m2.versions[0]?.items.map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })

  it('a changelog over 500 characters is cut to 500 without an error', () => {
    const m1 = deckManifest()
    const m2 = publishUpdate(m1, [{ id: 'a', content: { front: 'Q-a', back: 'A-a' } }], 'x'.repeat(600), T1)
    expect(m2.versions[1]?.changelog).toHaveLength(500)
  })
})

describe('COL 133 channel merge outcomes [x]', () => {
  it('a learner-created item is left untouched and is not counted', () => {
    const m1 = deckManifest()
    const mine: LocalItem = {
      channelItemId: null,
      channelContent: null,
      channelRevision: null,
      localContent: { front: 'my own card', back: 'yes' },
      learnerState: {},
    }
    const { items, result } = applyChannelUpdate([mine], m1.versions[0])
    expect(items[0]).toEqual(mine)
    expect(result.updatedCount).toBe(0)
    expect(result.removedCount).toBe(0)
  })

  it('a removed item is kept locally and counted once per apply', () => {
    const m1 = deckManifest()
    const local = firstApply(m1.versions[0])
    const m2 = publishUpdate(m1, [], 'empty', T1)
    const { items, result } = applyChannelUpdate(local, m2.versions[1])
    expect(items).toHaveLength(3)
    expect(result.removedCount).toBe(3)
  })

  it('applying the same version twice changes nothing the second time', () => {
    const m1 = deckManifest()
    const m2 = publishUpdate(m1, [{ id: 'a', content: { front: 'Q-a', back: 'A-a2' } }], 'two', T1)
    const once = applyChannelUpdate(firstApply(m1.versions[0]), m2.versions[1])
    const twice = applyChannelUpdate(once.items, m2.versions[1])
    expect(once.result.updatedCount).toBe(1)
    expect(twice.result.updatedCount).toBe(0)
    expect(twice.result.addedCount).toBe(0)
    expect(twice.items).toEqual(once.items)
  })

  it('a null channel revision counts as changed and is fast-forwarded', () => {
    const m1 = deckManifest()
    const m2 = publishUpdate(m1, [{ id: 'a', content: { front: 'Q-a', back: 'new' } }], 'two', T1)
    const local: LocalItem[] = [
      {
        channelItemId: 'a',
        channelContent: null,
        channelRevision: null,
        localContent: { front: 'Q-a', back: 'A-a' },
        learnerState: { reps: 1 },
      },
    ]
    const { items, result } = applyChannelUpdate(local, m2.versions[1])
    expect(result.updatedCount).toBe(1)
    expect(items[0]?.localContent).toEqual({ front: 'Q-a', back: 'new' })
    expect(items[0]?.learnerState).toEqual({ reps: 1 })
  })
})
