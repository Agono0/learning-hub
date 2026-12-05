/** Comment moderation and reactions (spec 09 COL-026, COL-027). */
import { describe, expect, it } from 'vitest'
import {
  COMMENT_EDIT_WINDOW_MS,
  HIDE_REASONS,
  MAX_PREVIOUS_VERSIONS,
  appendPreviousVersion,
  checkCommentEdit,
  canHideComment,
  canReportComment,
  commentQuoteable,
  commentStub,
  editWindowOpen,
  type ModerateComment,
} from '../src/comments/moderation'
import {
  MAX_CUSTOM_EMOJIS,
  QUESTION_EMOJI,
  REACTION_EMOJIS,
  aggregateReactions,
  allowedEmojis,
  mergeReactions,
  toggleReaction,
  type ReactionRow,
} from '../src/comments/reactions'

const comment = (over: Partial<ModerateComment> = {}): ModerateComment => ({
  id: 'c1',
  authorId: 'me',
  createdAt: 1_000,
  editedAt: null,
  deletedAt: null,
  hiddenAt: null,
  ...over,
})

describe('edit window and history', () => {
  it('lets the author edit inside 24 hours and closes the action after', () => {
    const now = 1_000 + COMMENT_EDIT_WINDOW_MS - 1
    expect(checkCommentEdit({ comment: comment(), actorId: 'me', now })).toEqual({ ok: true })
    expect(editWindowOpen(comment(), now)).toBe(true)
    const late = 1_000 + COMMENT_EDIT_WINDOW_MS
    expect(checkCommentEdit({ comment: comment(), actorId: 'me', now: late })).toEqual({
      ok: false,
      key: 'comments.edit.window-closed',
    })
    expect(editWindowOpen(comment(), late)).toBe(false)
  })

  it('refuses someone else and a hidden or deleted comment', () => {
    expect(checkCommentEdit({ comment: comment(), actorId: 'other', now: 2_000 }).ok).toBe(false)
    expect(
      checkCommentEdit({ comment: comment({ hiddenAt: 1 }), actorId: 'me', now: 2_000 }).ok,
    ).toBe(false)
    expect(
      checkCommentEdit({ comment: comment({ deletedAt: 1 }), actorId: 'me', now: 2_000 }).ok,
    ).toBe(false)
  })

  it('keeps at most five previous bodies, newest last', () => {
    let history = appendPreviousVersion([], 'v0', 1)
    for (let i = 1; i <= 7; i += 1) history = appendPreviousVersion(history, `v${i}`, i + 1)
    expect(history).toHaveLength(MAX_PREVIOUS_VERSIONS)
    expect(history[history.length - 1]!.body).toBe('v7')
    expect(history[0]!.body).toBe('v3')
  })
})

describe('hide and report', () => {
  it('hides only with a reason from the list and write access', () => {
    expect(HIDE_REASONS).toEqual(['spam', 'abuse', 'off-topic', 'personal-data'])
    expect(canHideComment({ comment: comment(), canWrite: true, reason: 'spam' })).toEqual({
      ok: true,
    })
    expect(canHideComment({ comment: comment(), canWrite: false, reason: 'spam' })).toEqual({
      ok: false,
      key: 'comments.hide.forbidden',
    })
    expect(canHideComment({ comment: comment(), canWrite: true, reason: 'meh' })).toEqual({
      ok: false,
      key: 'comments.hide.reason',
    })
  })

  it('reports other people’s live comments with a reason, never your own', () => {
    expect(canReportComment({ comment: comment(), reporterId: 'other', reason: 'abuse' })).toEqual({
      ok: true,
    })
    expect(canReportComment({ comment: comment(), reporterId: 'me', reason: 'abuse' })).toEqual({
      ok: false,
      key: 'comments.report.self',
    })
    expect(
      canReportComment({ comment: comment({ hiddenAt: 1 }), reporterId: 'other', reason: 'abuse' }),
    ).toEqual({ ok: false, key: 'comments.report.forbidden' })
  })

  it('a hidden or deleted comment cannot be quoted again and shows a stub', () => {
    expect(commentQuoteable(comment())).toBe(true)
    expect(commentQuoteable(comment({ hiddenAt: 1 }))).toBe(false)
    expect(commentQuoteable(comment({ deletedAt: 1 }))).toBe(false)
    expect(commentStub(comment())).toBe('none')
    expect(commentStub(comment({ deletedAt: 1 }))).toBe('deleted')
    expect(commentStub(comment({ hiddenAt: 1 }))).toBe('hidden')
  })
})

describe('reactions', () => {
  const row = (userId: string, emoji: string, createdAt = 1): ReactionRow => ({
    commentId: 'c1',
    userId,
    emoji,
    createdAt,
  })

  it('allows the fixed set plus at most ten custom emoji', () => {
    expect(REACTION_EMOJIS).toEqual(['👍', '❤️', '❓'])
    expect(allowedEmojis()).toHaveLength(3)
    const custom = Array.from({ length: 14 }, (_, i) => `e${i}`)
    expect(allowedEmojis(custom)).toHaveLength(3 + MAX_CUSTOM_EMOJIS)
  })

  it('toggles on and off and only the question emoji notifies the author', () => {
    const on = toggleReaction({
      existing: [],
      commentId: 'c1',
      userId: 'me',
      emoji: '👍',
      canReact: true,
    })
    expect(on).toEqual({ ok: true, action: 'added', notifyAuthor: false })
    const q = toggleReaction({
      existing: [],
      commentId: 'c1',
      userId: 'me',
      emoji: QUESTION_EMOJI,
      canReact: true,
    })
    expect(q).toEqual({ ok: true, action: 'added', notifyAuthor: true })
    const off = toggleReaction({
      existing: [row('me', '👍')],
      commentId: 'c1',
      userId: 'me',
      emoji: '👍',
      canReact: true,
    })
    expect(off).toEqual({ ok: true, action: 'removed', notifyAuthor: false })
  })

  it('refuses an emoji outside the set and a reader without comment rights', () => {
    expect(
      toggleReaction({ existing: [], commentId: 'c1', userId: 'me', emoji: '🦄', canReact: true }),
    ).toEqual({ ok: false, key: 'comments.reaction.emoji' })
    expect(
      toggleReaction({ existing: [], commentId: 'c1', userId: 'me', emoji: '👍', canReact: false }),
    ).toEqual({ ok: false, key: 'comments.reaction.forbidden' })
  })

  it('aggregates counts in display order with the first three names', () => {
    const rows = [row('a', '❤️', 2), row('b', '👍', 1), row('c', '👍', 3), row('d', '👍', 4)]
    const counts = aggregateReactions({
      rows,
      commentId: 'c1',
      viewerId: 'c',
      nameOf: (id) => id.toUpperCase(),
    })
    expect(counts.map((c) => c.emoji)).toEqual(['👍', '❤️'])
    expect(counts[0]).toMatchObject({ count: 3, names: ['B', 'C', 'D'], more: false, mine: true })
    expect(counts[1]).toMatchObject({ count: 1, mine: false })
  })

  it('merges three-device copies without duplicating a reaction', () => {
    const merged = mergeReactions(
      [row('a', '👍'), row('b', '👍')],
      [row('a', '👍'), row('c', '❤️')],
    )
    expect(merged).toHaveLength(3)
  })
})
