/**
 * Repos for the collaboration surface: comments, suggestions, page permission settings, access
 * requests, guests and the link index, over a real database.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addThreadComment,
  convertPageGuestToMember,
  countGuestPages,
  countPageComments,
  createAccessRequest,
  createCommentThread,
  createPageGuest,
  createPageSuggestion,
  decideAccessRequest,
  decidePageSuggestion,
  deleteThreadComment,
  ensureFooterThread,
  expireAccessRequests,
  findOpenAccessRequest,
  getLinkIndexState,
  getPageGrant,
  getPagePermissionSettings,
  grantGuestPage,
  initDb,
  listAccessRequests,
  listBacklinkRows,
  listCommentThreads,
  listGuestPages,
  listMentionedThreadIds,
  listPageDiscussion,
  listPageGrants,
  listPageGuests,
  listPageSuggestions,
  listPendingMentions,
  listThreadComments,
  markMentionsNotified,
  markPageSuggestionsStale,
  pageWorkspaces,
  removePageGrant,
  setPageGrant,
  pruneLinkIndexRows,
  rebasePageSuggestion,
  removePageGuest,
  replacePageLinkRows,
  resendPageGuestInvite,
  getCommentThread,
  reopenCommentThread,
  resolveCommentThread,
  rotatePageLink,
  setDb,
  setLinkIndexState,
  setPageInheritance,
  setPageLinkAccess,
  workspacePages,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const PAGE = 'page-1'
const OTHER = 'page-2'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-collab-')), 'c.db') })
  setDb(db)
  const now = 1000
  db.insert(pageWorkspaces).values({ id: 'ws-1', name: 'Workspace', createdAt: now }).run()
  for (const id of [PAGE, OTHER]) {
    db.insert(workspacePages)
      .values({
        id,
        workspaceId: 'ws-1',
        parentId: null,
        kind: 'doc',
        title: `Page ${id}`,
        icon: null,
        cover: null,
        properties: {},
        position: 'a',
        locked: false,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        deletedRootId: null,
      })
      .run()
  }
})

describe('comments', () => {
  it('keeps one footer discussion per page and counts its comments', () => {
    const thread = ensureFooterThread(
      { id: 'footer-1', workspaceId: 'ws-1', pageId: PAGE, createdBy: 'u1' },
      { db, now: 10 },
    )
    const again = ensureFooterThread(
      { id: 'footer-2', workspaceId: 'ws-1', pageId: PAGE, createdBy: 'u1' },
      { db, now: 11 },
    )
    expect(again.id).toBe(thread.id)

    addThreadComment(
      { id: 'c1', threadId: thread.id, body: 'first', authorId: 'u1' },
      { db, now: 20 },
    )
    addThreadComment(
      { id: 'c2', threadId: thread.id, body: 'reply', authorId: 'u2', replyToId: 'c1' },
      { db, now: 21 },
    )
    expect(listPageDiscussion(PAGE, { db }).map((row) => row.body)).toEqual(['first', 'reply'])
    expect(countPageComments(PAGE, { db })).toBe(2)
  })

  it('resolves an inline thread and a reply reopens it', () => {
    const thread = createCommentThread(
      {
        id: 'inline-1',
        workspaceId: 'ws-1',
        pageId: PAGE,
        blockId: 'b1',
        startOffset: 0,
        endOffset: 4,
        quote: 'text',
        createdBy: 'u1',
      },
      { db, now: 30 },
    )
    expect(listCommentThreads({ pageId: PAGE, scope: 'inline' }, { db })).toHaveLength(1)
    expect(listCommentThreads({ pageId: PAGE, scope: 'footer' }, { db })).toHaveLength(1)

    const resolved = resolveCommentThread(
      { id: thread.id, workspaceId: 'ws-1', actorId: 'u2' },
      { db, now: 40 },
    )
    expect(resolved?.resolvedAt).toBe(40)
    expect(
      listCommentThreads({ pageId: PAGE, scope: 'inline', filter: 'resolved' }, { db }),
    ).toHaveLength(1)

    const added = addThreadComment(
      { id: 'c3', threadId: thread.id, body: 'still here', authorId: 'u3' },
      { db, now: 50 },
    )
    expect(added.thread?.resolvedAt).toBeNull()
    expect(listThreadComments(thread.id, { db })).toHaveLength(1)
  })

  it('refuses to resolve or reopen a thread through another workspace', () => {
    const thread = createCommentThread(
      {
        id: 'inline-x',
        workspaceId: 'ws-1',
        pageId: PAGE,
        blockId: 'b1',
        startOffset: 0,
        endOffset: 4,
        quote: 'text',
        createdBy: 'u1',
      },
      { db, now: 30 },
    )
    expect(
      resolveCommentThread(
        { id: thread.id, workspaceId: 'ws-other', actorId: 'u2' },
        { db, now: 40 },
      ),
    ).toBeNull()
    expect(getCommentThread({ id: thread.id, workspaceId: 'ws-1' }, { db })?.resolvedAt).toBeNull()
    expect(getCommentThread({ id: thread.id, workspaceId: 'ws-other' }, { db })).toBeNull()

    expect(
      resolveCommentThread({ id: thread.id, workspaceId: 'ws-1', actorId: 'u2' }, { db, now: 50 }),
    ).toMatchObject({ resolvedAt: 50 })
    expect(reopenCommentThread({ id: thread.id, workspaceId: 'ws-other' }, { db })).toBeNull()
    expect(getCommentThread({ id: thread.id, workspaceId: 'ws-1' }, { db })?.resolvedAt).toBe(50)
    expect(reopenCommentThread({ id: thread.id, workspaceId: 'ws-1' }, { db })).toMatchObject({
      resolvedAt: null,
    })
  })

  it('stores mentions, lists them per person and marks them notified once', () => {
    const thread = createCommentThread(
      { id: 'inline-2', workspaceId: 'ws-1', pageId: PAGE, blockId: 'b2', createdBy: 'u1' },
      { db, now: 60 },
    )
    addThreadComment(
      {
        id: 'c4',
        threadId: thread.id,
        body: 'hi @[Sara](u9)',
        authorId: 'u1',
        mentionedUserIds: ['u9', 'u10', 'u9'],
      },
      { db, now: 61 },
    )
    const pending = listPendingMentions({ db })
    expect(pending.map((row) => row.userId).sort()).toEqual(['u10', 'u9'])
    expect(listMentionedThreadIds('u9', PAGE, { db })).toEqual([thread.id])
    expect(markMentionsNotified('c4', { db, now: 70 })).toBe(2)
    expect(listPendingMentions({ db })).toHaveLength(0)
  })

  it('leaves a stub and cancels pending mentions when a comment is deleted', () => {
    const thread = createCommentThread(
      { id: 'inline-3', workspaceId: 'ws-1', pageId: PAGE, blockId: 'b3', createdBy: 'u1' },
      { db, now: 80 },
    )
    addThreadComment(
      { id: 'c5', threadId: thread.id, body: 'bye', authorId: 'u1', mentionedUserIds: ['u11'] },
      { db, now: 81 },
    )
    const result = deleteThreadComment('c5', { db, now: 90 })
    expect(result.deleted).toBe(true)
    expect(result.pendingMentions).toBe(1)
    const rows = listThreadComments(thread.id, { db })
    expect(rows[0]?.deletedAt).toBe(90)
    expect(rows[0]?.body).toBe('')
    expect(listPendingMentions({ db })).toHaveLength(0)
  })
})

describe('suggestions', () => {
  it('creates, decides, stales and rebases a suggestion', () => {
    const created = createPageSuggestion(
      {
        id: 's1',
        workspaceId: 'ws-1',
        pageId: PAGE,
        blockId: 'b1',
        kind: 'insert',
        payload: { startOffset: 1, endOffset: 1, text: 'XY' },
        createdBy: 'u1',
        baseRevision: 1,
      },
      { db, now: 100 },
    )
    expect(created.state).toBe('open')

    expect(markPageSuggestionsStale(['s1'], { db })).toBe(1)
    expect(listPageSuggestions(PAGE, { db, states: ['stale'] })).toHaveLength(1)

    const rebased = rebasePageSuggestion(
      { id: 's1', startOffset: 3, endOffset: 3 },
      { db, now: 110 },
    )
    expect(rebased?.state).toBe('open')
    expect(rebased?.baseRevision).toBe(2)

    const decided = decidePageSuggestion(
      { id: 's1', actorId: 'u2', action: 'accept' },
      { db, now: 120 },
    )
    expect(decided?.state).toBe('accepted')
    expect(decided?.decidedBy).toBe('u2')
    expect(listPageSuggestions(PAGE, { db, states: ['open'] })).toHaveLength(0)
  })
})

describe('page permission settings', () => {
  it('starts with inheritance on and the link off, then stores a break and a link', () => {
    const defaults = getPagePermissionSettings(PAGE, { db })
    expect(defaults.inheritPermissions).toBe(true)
    expect(defaults.linkState).toBe('off')

    expect(
      setPageInheritance({ pageId: PAGE, inherit: false }, { db, now: 200 }).inheritPermissions,
    ).toBe(false)
    const link = setPageLinkAccess(
      { pageId: PAGE, state: 'workspace', level: 'comment', address: 'https://x/abc' },
      { db, now: 210 },
    )
    expect(link.linkState).toBe('workspace')
    expect(link.linkLevel).toBe('comment')
    expect(link.linkAddress).toBe('https://x/abc')

    const rotated = rotatePageLink({ pageId: PAGE, address: 'https://x/new' }, { db, now: 220 })
    expect(rotated.linkAddress).toBe('https://x/new')
    expect(rotated.linkState).toBe('workspace')
  })
})

describe('direct share rows', () => {
  it('adds a person, changes the level in place, lists and removes them', () => {
    expect(listPageGrants(PAGE, { db })).toEqual([])
    const first = setPageGrant(
      { pageId: PAGE, principalId: 'u20', level: 'view' },
      { db, now: 230 },
    )
    expect(first.level).toBe('view')
    expect(first.createdAt).toBe(230)

    const changed = setPageGrant(
      { pageId: PAGE, principalId: 'u20', level: 'edit' },
      { db, now: 240 },
    )
    expect(changed.level).toBe('edit')
    // The upsert keeps the first row, so the dialog order does not jump.
    expect(changed.createdAt).toBe(230)
    expect(getPageGrant({ pageId: PAGE, principalId: 'u20' }, { db })?.level).toBe('edit')

    setPageGrant({ pageId: PAGE, principalId: 'u21', level: 'comment' }, { db, now: 250 })
    expect(listPageGrants(PAGE, { db }).map((row) => row.principalId)).toEqual(['u20', 'u21'])

    expect(removePageGrant({ pageId: PAGE, principalId: 'u20' }, { db })).toBe(true)
    expect(removePageGrant({ pageId: PAGE, principalId: 'u20' }, { db })).toBe(false)
    expect(getPageGrant({ pageId: PAGE, principalId: 'u20' }, { db })).toBeNull()
  })
})

describe('access requests', () => {
  it('keeps one open request, decides it once and expires old ones', () => {
    const created = createAccessRequest(
      { id: 'r1', pageId: OTHER, userId: 'u5', level: 'comment', note: 'please' },
      { db, now: 300 },
    )
    expect(created.state).toBe('open')
    expect(findOpenAccessRequest({ pageId: OTHER, userId: 'u5' }, { db })?.id).toBe('r1')

    const decided = decideAccessRequest(
      { id: 'r1', approverId: 'owner', approve: true },
      { db, now: 310 },
    )
    expect(decided?.state).toBe('approved')
    expect(
      decideAccessRequest({ id: 'r1', approverId: 'other', approve: false }, { db, now: 320 }),
    ).toBeNull()
    expect(findOpenAccessRequest({ pageId: OTHER, userId: 'u5' }, { db })).toBeNull()

    createAccessRequest(
      { id: 'r2', pageId: OTHER, userId: 'u6', level: 'view', note: '' },
      { db, now: 1000 },
    )
    const expired = expireAccessRequests(500, { db, now: 2000 })
    expect(expired).toEqual(['r2'])
    expect(listAccessRequests({ pageId: OTHER, state: 'expired' }, { db })).toHaveLength(1)
  })
})

describe('guests', () => {
  it('invites, grants pages, resends and removes with the access', () => {
    const guest = createPageGuest(
      {
        id: 'g1',
        workspaceId: 'ws-1',
        email: 'Guest@Example.com ',
        level: 'view',
        language: 'ar',
        invitedBy: 'u1',
        expiresAt: 5000,
      },
      { db, now: 400 },
    )
    expect(guest.email).toBe('guest@example.com')
    grantGuestPage({ guestId: 'g1', pageId: PAGE }, { db, now: 401 })
    grantGuestPage({ guestId: 'g1', pageId: OTHER }, { db, now: 402 })
    expect(countGuestPages('g1', { db })).toBe(2)
    expect(listGuestPages('g1', { db })).toEqual([PAGE, OTHER])

    // A guest of another workspace is not resent, converted or removed by knowing its id: the route
    // that reaches these passes the workspace its guard proved (#7936).
    expect(
      resendPageGuestInvite({ id: 'g1', workspaceId: 'ws-2', expiresAt: 9000 }, { db, now: 450 }),
    ).toBeNull()
    expect(removePageGuest({ id: 'g1', workspaceId: 'ws-2' }, { db, now: 460 })).toBe(false)

    const resent = resendPageGuestInvite(
      { id: 'g1', workspaceId: 'ws-1', expiresAt: 9000 },
      { db, now: 500 },
    )
    expect(resent?.expiresAt).toBe(9000)

    expect(
      convertPageGuestToMember(
        { id: 'g1', workspaceId: 'ws-2', userId: 'u20', level: 'comment' },
        { db, now: 550 },
      ),
    ).toBeNull()

    const converted = convertPageGuestToMember(
      { id: 'g1', workspaceId: 'ws-1', userId: 'u20', level: 'comment' },
      { db, now: 600 },
    )
    expect(converted?.userId).toBe('u20')
    expect(listPageGuests({ workspaceId: 'ws-1' }, { db })).toHaveLength(1)

    expect(removePageGuest({ id: 'g1', workspaceId: 'ws-1' }, { db, now: 700 })).toBe(true)
    expect(listGuestPages('g1', { db })).toEqual([])
    expect(listPageGuests({ workspaceId: 'ws-1' }, { db })).toHaveLength(0)
    expect(listPageGuests({ workspaceId: 'ws-1', includeRemoved: true }, { db })).toHaveLength(1)
  })
})

describe('link index', () => {
  it('replaces a page rows, answers backlinks, keeps state and prunes dead pages', () => {
    replacePageLinkRows(
      {
        workspaceId: 'ws-1',
        pageId: PAGE,
        rows: [
          {
            id: 'row-1',
            targetKind: 'page',
            targetId: OTHER,
            linkType: 'link',
            context: 'body',
            displayText: 'Other',
            line: 3,
            contentHash: 'h1',
          },
        ],
      },
      { db, now: 800 },
    )
    expect(listBacklinkRows({ workspaceId: 'ws-1', targetId: OTHER }, { db })).toHaveLength(1)

    replacePageLinkRows({ workspaceId: 'ws-1', pageId: PAGE, rows: [] }, { db, now: 801 })
    expect(listBacklinkRows({ workspaceId: 'ws-1', targetId: OTHER }, { db })).toHaveLength(0)

    expect(getLinkIndexState('ws-1', { db })).toEqual({
      workspaceId: 'ws-1',
      builtAt: null,
      lastRunAt: null,
      contentHashes: {},
      indexVersion: null,
    })
    setLinkIndexState(
      { workspaceId: 'ws-1', builtAt: 900, contentHashes: { [PAGE]: 'h1' } },
      { db, now: 900 },
    )
    expect(getLinkIndexState('ws-1', { db }).contentHashes).toEqual({ [PAGE]: 'h1' })

    replacePageLinkRows(
      {
        workspaceId: 'ws-1',
        pageId: OTHER,
        rows: [
          {
            id: 'row-2',
            targetKind: 'page',
            targetId: PAGE,
            linkType: 'embed',
            context: 'body',
            displayText: 'Page',
            line: 1,
            contentHash: 'h2',
          },
        ],
      },
      { db, now: 910 },
    )
    expect(pruneLinkIndexRows({ workspaceId: 'ws-1', keepPageIds: [PAGE] }, { db })).toBe(1)
    expect(listBacklinkRows({ workspaceId: 'ws-1', targetId: PAGE }, { db })).toHaveLength(0)
  })
})
