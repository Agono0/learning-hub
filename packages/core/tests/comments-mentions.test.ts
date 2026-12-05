import { describe, expect, it } from 'vitest'
import {
  MAX_MENTIONS_PER_COMMENT,
  accessWarning,
  cancelPendingForComment,
  checkMentions,
  foldName,
  groupMentionNotifications,
  mentionDisplay,
  mentionNotifications,
  mentionQuery,
  parseMentions,
  rankCandidates,
  renderMentions,
  type MentionPerson,
  type PendingMention,
} from '../src/comments/mention-picker'

function person(overrides: Partial<MentionPerson> = {}): MentionPerson {
  return {
    id: 'u1',
    displayName: 'Sara',
    lastKnownName: 'Sara',
    hasPageAccess: true,
    lastInteractionAt: 0,
    ...overrides,
  }
}

describe('name folding', () => {
  it('matches an Arabic name typed without its hamza', () => {
    expect(foldName('أحمد')).toBe(foldName('احمد'))
  })

  it('strips diacritics and unifies ta marbuta and alef maqsura', () => {
    expect(foldName('مُحَمَّد')).toBe('محمد')
    expect(foldName('سارة')).toBe(foldName('ساره'))
    expect(foldName('ليلى')).toBe(foldName('ليلي'))
  })

  it('folds Latin case and extra spaces', () => {
    expect(foldName('  Sara   Lee ')).toBe('sara lee')
  })
})

describe('the trigger', () => {
  it('returns the query behind the caret', () => {
    expect(mentionQuery('hi @sa', 6)).toBe('sa')
    expect(mentionQuery('@', 1)).toBe('')
  })

  it('stays closed inside a word and after a space', () => {
    expect(mentionQuery('mail me@host', 11)).toBeNull()
    expect(mentionQuery('hi there ', 9)).toBeNull()
  })

  it('finds an Arabic query', () => {
    expect(mentionQuery('مرحبا @سا', 9)).toBe('سا')
  })
})

describe('picker order', () => {
  it('puts names that start with the query first, then the most recent', () => {
    const people = [
      person({ id: 'a', displayName: 'Samir', lastInteractionAt: 10 }),
      person({ id: 'b', displayName: 'Sara', lastInteractionAt: 1 }),
      person({ id: 'c', displayName: 'Omar Sara', lastInteractionAt: 50 }),
    ]
    // Samir and Sara both start with the query, so the more recent one leads;
    // Omar Sara only contains it, so it comes last despite being the newest.
    expect(rankCandidates(people, 'sa').map((p) => p.id)).toEqual(['a', 'b', 'c'])
  })

  it('puts people with access ahead when recency ties', () => {
    const people = [
      person({ id: 'no', displayName: 'Sara B', hasPageAccess: false, lastInteractionAt: 5 }),
      person({ id: 'yes', displayName: 'Sara A', hasPageAccess: true, lastInteractionAt: 5 }),
    ]
    expect(rankCandidates(people, 'sara').map((p) => p.id)).toEqual(['yes', 'no'])
  })

  it('matches an Arabic name typed without diacritics', () => {
    const people = [person({ id: 'ahmed', displayName: 'أحمد' })]
    expect(rankCandidates(people, 'احمد').map((p) => p.id)).toEqual(['ahmed'])
  })
})

describe('mention tokens', () => {
  it('parses stored mentions and ignores a plain at sign', () => {
    const body = 'hi @[Sara](u1) and @[أحمد](u2), mail me@host'
    expect(parseMentions(body)).toEqual([
      { userId: 'u1', displayName: 'Sara' },
      { userId: 'u2', displayName: 'أحمد' },
    ])
  })

  it('renders a current person by display name and a removed person muted', () => {
    const body = '@[Old Name](gone) and @[Sara](u1)'
    expect(renderMentions(body, [person()])).toEqual([
      { text: 'Old Name', muted: true },
      { text: 'Sara', muted: false },
    ])
  })

  it('uses the last known name for a removed person', () => {
    const names = new Map([['gone', 'Sara Before']])
    expect(mentionDisplay({ userId: 'gone', displayName: 'Old' }, [], names)).toEqual({
      text: 'Sara Before',
      muted: true,
    })
  })
})

describe('the mention limit', () => {
  it('deduplicates and allows 20 people', () => {
    const ids = Array.from({ length: MAX_MENTIONS_PER_COMMENT }, (_, index) => `u${index}`)
    const result = checkMentions([...ids, 'u0'])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.userIds).toHaveLength(MAX_MENTIONS_PER_COMMENT)
  })

  it('refuses the 21st person', () => {
    const ids = Array.from({ length: MAX_MENTIONS_PER_COMMENT + 1 }, (_, index) => `u${index}`)
    expect(checkMentions(ids)).toEqual({
      ok: false,
      key: 'comments.mentions.limit',
      params: { limit: MAX_MENTIONS_PER_COMMENT },
    })
  })
})

describe('mentioning someone without access', () => {
  const people = [person({ id: 'u1' }), person({ id: 'u2', hasPageAccess: false })]

  it('asks first and shares nothing without a choice', () => {
    expect(accessWarning({ mentionedIds: ['u1', 'u2'], people, choice: null })).toEqual({
      needsChoice: true,
      userIds: ['u2'],
      key: 'comments.mentions.no-access',
    })
  })

  it('shares exactly the named people on share and shares nothing on continue', () => {
    expect(accessWarning({ mentionedIds: ['u2'], people, choice: 'share' })).toEqual({
      needsChoice: false,
      shareUserIds: ['u2'],
      continueUserIds: [],
    })
    expect(accessWarning({ mentionedIds: ['u2'], people, choice: 'continue' })).toEqual({
      needsChoice: false,
      shareUserIds: [],
      continueUserIds: ['u2'],
    })
  })

  it('asks nothing when everyone already has access', () => {
    expect(accessWarning({ mentionedIds: ['u1'], people, choice: null })).toEqual({
      needsChoice: false,
      shareUserIds: [],
      continueUserIds: [],
    })
  })

  it('treats an unknown person as having no access', () => {
    const result = accessWarning({ mentionedIds: ['stranger'], people, choice: null })
    expect(result).toEqual({
      needsChoice: true,
      userIds: ['stranger'],
      key: 'comments.mentions.no-access',
    })
  })
})

describe('notifications', () => {
  it('notifies a new mention once and sends nothing on an edit that keeps it', () => {
    expect(
      mentionNotifications({ previousMentions: [], currentMentions: ['u1'], at: 5, muted: false }),
    ).toEqual([{ userId: 'u1', at: 5, memberCount: null }])
    expect(
      mentionNotifications({
        previousMentions: ['u1'],
        currentMentions: ['u1'],
        at: 6,
        muted: false,
      }),
    ).toEqual([])
  })

  it('notifies again when a mention is removed and added back', () => {
    expect(
      mentionNotifications({ previousMentions: [], currentMentions: ['u1'], at: 9, muted: false }),
    ).toHaveLength(1)
  })

  it('sends nothing on a muted page', () => {
    expect(
      mentionNotifications({ previousMentions: [], currentMentions: ['u1'], at: 5, muted: true }),
    ).toEqual([])
  })

  it('notifies each group member once with the member count', () => {
    const result = groupMentionNotifications({ memberIds: ['u1', 'u2', 'u2'], at: 3, muted: false })
    expect(result).toEqual([
      { userId: 'u1', at: 3, memberCount: 2 },
      { userId: 'u2', at: 3, memberCount: 2 },
    ])
  })
})

describe('deleting a comment', () => {
  const pending: PendingMention[] = [
    { commentId: 'c1', userId: 'u1', at: 1, memberCount: null, notifiedAt: null },
    { commentId: 'c1', userId: 'u2', at: 1, memberCount: null, notifiedAt: 2 },
    { commentId: 'c2', userId: 'u3', at: 1, memberCount: null, notifiedAt: null },
  ]

  it('cancels pending mentions and keeps delivered ones', () => {
    expect(cancelPendingForComment(pending, 'c1')).toEqual([
      { commentId: 'c1', userId: 'u2', at: 1, memberCount: null, notifiedAt: 2 },
      { commentId: 'c2', userId: 'u3', at: 1, memberCount: null, notifiedAt: null },
    ])
  })
})
