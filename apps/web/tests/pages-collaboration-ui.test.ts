/**
 * The collaboration surfaces of spec 04 as the page renders them: the share dialog, the discussion
 * footer and the mention picker. Rendered to static markup, so every assertion is about what a
 * person actually sees: the empty state, the failed state, the count cap and the RTL-safe text.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ShareDialogView, shareUrl, type ShareState } from '../src/components/pages/ShareDialog'
import {
  DiscussionView,
  commentCountLabel,
  type DiscussionComment,
} from '../src/components/pages/DiscussionFooter'
import { filterMentions, mentionQuery } from '../src/components/pages/MentionPicker'
import { SuggestionPanelView, type SuggestionRow } from '../src/components/pages/SuggestionPanel'

const noop = () => undefined

const state: ShareState = {
  inheritPermissions: false,
  broken: true,
  link: { state: 'anyone', level: 'comment', address: 'abc123' },
  linkStates: [
    { state: 'off', enabled: true, reasonKey: null },
    { state: 'workspace', enabled: true, reasonKey: null },
    { state: 'anyone', enabled: true, reasonKey: null },
  ],
  people: [
    { id: 'local', displayName: 'Ag', level: 'full', isOwner: true },
    { id: 'u2', displayName: 'Sara', level: 'comment', isOwner: false },
  ],
}

const comment = (over: Partial<DiscussionComment> = {}): DiscussionComment => ({
  id: 'c1',
  body: 'First note',
  authorId: 'Ag',
  createdAt: Date.now() - 60_000,
  editedAt: null,
  deletedAt: null,
  replyToId: null,
  ...over,
})

describe('mention picker', () => {
  it('reads the word after an @ and stops at whitespace', () => {
    expect(mentionQuery('hi @sa', 7)).toBe('sa')
    expect(mentionQuery('@sa', 3)).toBe('sa')
    expect(mentionQuery('hi there', 8)).toBeNull()
    expect(mentionQuery('@', 1)).toBe('')
    expect(mentionQuery('مرحبا @سارة', 12)).toBe('سارة')
  })

  it('filters by name and hint, ignoring case, and caps the list', () => {
    const people = [
      { id: '1', name: 'Sara Ali', hint: 'edit' },
      { id: '2', name: 'Omar', hint: 'view' },
      { id: '3', name: 'Salma', hint: 'comment' },
    ]
    expect(filterMentions(people, 'SA').map((p) => p.id)).toEqual(['1', '3'])
    expect(filterMentions(people, 'view').map((p) => p.id)).toEqual(['2'])
    expect(filterMentions(people, '', 2)).toHaveLength(2)
  })
})

describe('discussion footer', () => {
  it('caps the count and shows the empty state', () => {
    expect(commentCountLabel(0)).toBe('Comments')
    expect(commentCountLabel(3)).toBe('3 comments')
    expect(commentCountLabel(150)).toBe('99+ comments')
    const html = renderToStaticMarkup(
      React.createElement(DiscussionView, {
        comments: [],
        count: 0,
        draft: '',
        onDraftChange: noop,
        onSend: noop,
        sending: false,
        error: null,
        people: [],
        mention: null,
        onMentionMove: noop,
        onMentionPick: noop,
      }),
    )
    expect(html).toContain('No comments yet')
    expect(html).toContain('text-start')
  })

  it('shows comments, the deleted stub, a failed send and the sending state', () => {
    const html = renderToStaticMarkup(
      React.createElement(DiscussionView, {
        comments: [comment(), comment({ id: 'c2', body: '', deletedAt: Date.now() })],
        count: 2,
        draft: 'still here',
        onDraftChange: noop,
        onSend: noop,
        sending: true,
        error: 'That comment did not send. Your text is still here.',
        people: [{ id: 'u2', name: 'Sara' }],
        mention: { query: 'sa', activeIndex: 0 },
        onMentionMove: noop,
        onMentionPick: noop,
      }),
    )
    expect(html).toContain('2 comments')
    expect(html).toContain('First note')
    expect(html).toContain('This comment was deleted.')
    expect(html).toContain('role="alert"')
    expect(html).toContain('Sending')
    expect(html).toContain('role="listbox"')
    expect(html).toContain('mention-option-u2')
  })
})

describe('share dialog', () => {
  it('builds the link address from the stored one', () => {
    expect(shareUrl(null)).toBeNull()
    expect(shareUrl('abc123')).toContain('/s/abc123')
  })

  it('renders nothing while closed and the saved state while open', () => {
    expect(
      renderToStaticMarkup(
        React.createElement(ShareDialogView, {
          open: false,
          state,
          loading: false,
          error: null,
          onClose: noop,
          onLevelChange: noop,
          onRemove: noop,
          onAdd: noop,
          onSetLink: noop,
          onRevoke: noop,
          onBreak: noop,
          onRestore: noop,
          needsRestoreConfirm: false,
          busy: false,
        }),
      ),
    ).toBe('')

    const html = renderToStaticMarkup(
      React.createElement(ShareDialogView, {
        open: true,
        state,
        loading: false,
        error: null,
        onClose: noop,
        onLevelChange: noop,
        onRemove: noop,
        onAdd: noop,
        onSetLink: noop,
        onRevoke: noop,
        onBreak: noop,
        onRestore: noop,
        needsRestoreConfirm: true,
        busy: false,
      }),
    )
    expect(html).toContain('Share this page')
    expect(html).toContain('Ag')
    expect(html).toContain('Owner')
    expect(html).toContain('Sara')
    expect(html).toContain('Can comment')
    expect(html).toContain('/s/abc123')
    expect(html).toContain('Restore inheritance')
    expect(html).toContain('Choose Restore again to confirm')
    expect(html).toContain('aria-modal="true"')
    expect(html).toContain('text-start')
  })

  it('shows the loading line and the failed state instead of a half-filled dialog', () => {
    const html = renderToStaticMarkup(
      React.createElement(ShareDialogView, {
        open: true,
        state: null,
        loading: true,
        error: 'The share settings could not be loaded.',
        onClose: noop,
        onLevelChange: noop,
        onRemove: noop,
        onAdd: noop,
        onSetLink: noop,
        onRevoke: noop,
        onBreak: noop,
        onRestore: noop,
        needsRestoreConfirm: false,
        busy: false,
      }),
    )
    expect(html).toContain('Loading who can open this page')
    expect(html).toContain('could not be loaded')
    expect(html).not.toContain('share-people')
  })
})

describe('suggestion panel', () => {
  const row = (over: Partial<SuggestionRow> = {}): SuggestionRow => ({
    id: 's1',
    pageId: 'p1',
    blockId: 'b1',
    kind: 'delete',
    payload: { startOffset: 0, endOffset: 5, text: 'Hello' },
    createdBy: 'Ag',
    state: 'open',
    ...over,
  })

  const render = (over: {
    suggestions?: SuggestionRow[]
    loading?: boolean
    error?: string | null
    busyId?: string | null
    canAcceptFromPanel?: boolean
  }) =>
    renderToStaticMarkup(
      React.createElement(SuggestionPanelView, {
        suggestions: over.suggestions ?? [],
        loading: over.loading ?? false,
        error: over.error ?? null,
        busyId: over.busyId ?? null,
        canAcceptFromPanel: over.canAcceptFromPanel ?? true,
        onAccept: noop,
        onReject: noop,
      }),
    )

  it('shows the empty state and the loading line', () => {
    expect(render({})).toContain('No suggested edits on this page.')
    expect(render({ loading: true })).toContain('Loading suggested edits')
  })

  it('lists a proposal with its action and both buttons', () => {
    const html = render({ suggestions: [row()] })
    expect(html).toContain('Removes')
    expect(html).toContain('Hello')
    expect(html).toContain('Accept')
    expect(html).toContain('Reject')
    expect(html).not.toContain('disabled=""')
  })

  it('marks a stale proposal and refuses accept on it', () => {
    const html = render({ suggestions: [row({ state: 'stale' })] })
    expect(html).toContain('Out of date, needs a rebase')
    expect(html).toContain('disabled=""')
  })

  it('asks for the editor before accepting an insert from the panel', () => {
    const html = render({ suggestions: [row({ kind: 'insert' })], canAcceptFromPanel: false })
    expect(html).toContain('Open the block in the editor to accept this edit.')
  })

  it('shows a failed load instead of an empty list', () => {
    const html = render({ error: 'The suggested edits could not be loaded.' })
    expect(html).toContain('role="alert"')
    expect(html).toContain('could not be loaded')
    expect(html).not.toContain('No suggested edits on this page.')
  })
})
