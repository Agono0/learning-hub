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
import { ThreadPanelView, type CommentThreadRow } from '../src/components/pages/ThreadPanel'
import {
  AccessRequestPanelView,
  type AccessRequestRow,
} from '../src/components/pages/AccessRequestPanel'
import { GuestPanelView, guestExpiryLabel, type GuestRow } from '../src/components/pages/GuestPanel'
import { ShortcutHelpOverlayView, scopeHeading } from '../src/components/pages/ShortcutHelpOverlay'
import type { HelpEntry, HelpOverlay } from '@learning-hub/core/pages/shortcut-help'
import { LinkIndexPanelView, diagnosticsStamp } from '../src/components/pages/LinkIndexPanel'
import {
  BackupPlanPanelView,
  type BackupRunResult,
  type RestorePlanResult,
  nextRunLabel,
  partCountLabel,
  type BackupPlan,
} from '../src/components/pages/BackupPlanPanel'
import { copy } from './support/copy'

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

describe('thread panel', () => {
  const thread = (over: Partial<CommentThreadRow> = {}): CommentThreadRow => ({
    id: 't1',
    pageId: 'p1',
    blockId: 'b1',
    startOffset: 0,
    endOffset: 5,
    quote: 'Hello',
    resolvedAt: null,
    createdBy: 'Ag',
    comments: [
      {
        id: 'c1',
        body: 'On the quote',
        authorId: 'Ag',
        createdAt: Date.now(),
        editedAt: null,
        deletedAt: null,
        replyToId: null,
      },
    ],
    ...over,
  })

  const render = (over: {
    threads?: CommentThreadRow[]
    loading?: boolean
    error?: string | null
    drafts?: Record<string, string>
  }) =>
    renderToStaticMarkup(
      React.createElement(ThreadPanelView, {
        threads: over.threads ?? [],
        loading: over.loading ?? false,
        error: over.error ?? null,
        busyId: null,
        drafts: over.drafts ?? {},
        onDraftChange: noop,
        onReply: noop,
        onResolve: noop,
        onReopen: noop,
      }),
    )

  it('shows the empty state and the loading line', () => {
    expect(render({})).toContain('No comments on the text yet.')
    expect(render({ loading: true })).toContain('Loading comments on the text')
  })

  it('lists the quote, the replies and the resolve bar', () => {
    const html = render({ threads: [thread()] })
    expect(html).toContain('Hello')
    expect(html).toContain('On the quote')
    expect(html).toContain('Resolve')
    expect(html).toContain('Reply')
  })

  it('offers reopen on a resolved thread and drops its reply box', () => {
    const html = render({ threads: [thread({ resolvedAt: Date.now() })] })
    expect(html).toContain('Resolved')
    expect(html).toContain('Reopen')
    expect(html).not.toContain('id="reply-t1"')
  })

  it('keeps the typed reply and enables the button once there is text', () => {
    const html = render({ threads: [thread()], drafts: { t1: 'Thanks' } })
    expect(html).toContain('value="Thanks"')
    expect(html).not.toContain('disabled=""')
  })

  it('shows a failed load instead of an empty list', () => {
    const html = render({ error: 'The comments on the text could not be loaded.' })
    expect(html).toContain('role="alert"')
    expect(html).not.toContain('No comments on the text yet.')
  })
})

describe('access request panel', () => {
  const request = (over: Partial<AccessRequestRow> = {}): AccessRequestRow => ({
    id: 'r1',
    pageId: 'p1',
    userId: 'Sara',
    level: 'comment',
    note: 'I need to add the meeting notes.',
    state: 'open',
    createdAt: Date.now(),
    decidedBy: null,
    decidedAt: null,
    ...over,
  })

  const render = (over: {
    requests?: AccessRequestRow[]
    loading?: boolean
    error?: string | null
  }) =>
    renderToStaticMarkup(
      React.createElement(AccessRequestPanelView, {
        requests: over.requests ?? [],
        loading: over.loading ?? false,
        error: over.error ?? null,
        busyId: null,
        onDecide: noop,
      }),
    )

  it('shows the empty state and the loading line', () => {
    expect(render({})).toContain('Nobody is waiting for access.')
    expect(render({ loading: true })).toContain('Loading access requests')
  })

  it('lists who is asking, what level and why, with both decisions', () => {
    const html = render({ requests: [request()] })
    expect(html).toContain('Sara')
    expect(html).toContain('Can comment')
    expect(html).toContain('I need to add the meeting notes.')
    expect(html).toContain('Approve')
    expect(html).toContain('Deny')
  })

  it('stops offering a decision once the request is decided', () => {
    const html = render({ requests: [request({ state: 'approved' })] })
    expect(html).toContain('Approved')
    expect(html).not.toContain('Approve</button>')
  })

  it('shows a failed load instead of an empty list', () => {
    const html = render({ error: 'The access requests could not be loaded.' })
    expect(html).toContain('role="alert"')
    expect(html).not.toContain('Nobody is waiting for access.')
  })
})

describe('guest panel', () => {
  const guest = (over: Partial<GuestRow> = {}): GuestRow => ({
    id: 'g1',
    email: 'sara@example.com',
    level: 'view',
    language: 'en',
    invitedAt: Date.now(),
    expiresAt: Date.now() + 7 * 86_400_000,
    removedAt: null,
    ...over,
  })

  const render = (over: {
    guests?: GuestRow[]
    loading?: boolean
    error?: string | null
    email?: string
  }) =>
    renderToStaticMarkup(
      React.createElement(GuestPanelView, {
        guests: over.guests ?? [],
        loading: over.loading ?? false,
        error: over.error ?? null,
        busyId: null,
        draftEmail: over.email ?? '',
        draftLevel: 'view' as const,
        draftLanguage: 'en' as const,
        onEmailChange: noop,
        onLevelChange: noop,
        onLanguageChange: noop,
        onInvite: noop,
        onResend: noop,
        onRemove: noop,
      }),
    )

  it('formats an expiry date and a missing one', () => {
    expect(guestExpiryLabel(0)).toBe('-')
    expect(guestExpiryLabel(new Date('2027-01-05T00:00:00Z').getTime())).toContain('Jan')
  })

  it('shows the empty state, the loading line and the invite form', () => {
    expect(render({})).toContain('No guests on this page yet.')
    expect(render({ loading: true })).toContain('Loading guests')
    const html = render({})
    expect(html).toContain('id="guest-email"')
    expect(html).toContain('id="guest-level"')
    expect(html).toContain('id="guest-language"')
    expect(html).toContain('Invite')
  })

  it('lists a guest with their level, expiry and both actions', () => {
    const html = render({ guests: [guest()] })
    expect(html).toContain('sara@example.com')
    expect(html).toContain('Can view')
    expect(html).toContain('Invite ends')
    expect(html).toContain('Resend')
    expect(html).toContain('Remove')
  })

  it('keeps the invite button disabled until there is an email', () => {
    expect(render({})).toContain('disabled=""')
    expect(render({ email: 'a@b.co' })).not.toContain('disabled=""')
  })

  it('shows a failed load instead of an empty list', () => {
    const html = render({ error: 'The guests could not be loaded.' })
    expect(html).toContain('role="alert"')
    expect(html).not.toContain('No guests on this page yet.')
  })
})

describe('shortcut help overlay', () => {
  const entry = (
    over: Partial<HelpEntry> & Pick<HelpEntry, 'id' | 'titleKey' | 'scope'>,
  ): HelpEntry => ({
    chord: null,
    keycaps: [],
    display: '',
    bound: false,
    disabled: false,
    disabledReason: null,
    active: true,
    menuPath: null,
    keywords: [],
    ...over,
  })
  const overlay: HelpOverlay = {
    scopeOrder: ['global', 'note'],
    entries: [
      entry({
        id: 'page.search',
        titleKey: 'Search pages',
        scope: 'global',
        chord: 'mod+k',
        keycaps: [['Command', 'K']],
        display: 'Command K',
        bound: true,
      }),
      entry({ id: 'page.export', titleKey: 'Export page', scope: 'note' }),
    ],
    skipped: [],
    noMatch: null,
  }

  const render = (over: { overlay?: typeof overlay; query?: string }) =>
    renderToStaticMarkup(
      React.createElement(ShortcutHelpOverlayView, {
        overlay: over.overlay ?? overlay,
        query: over.query ?? '',
        onQueryChange: noop,
        onClose: noop,
      }),
    )

  it('names a scope from the catalog', () => {
    expect(scopeHeading('note')).toBe('On a page')
    expect(scopeHeading('global')).toBe('Anywhere')
  })

  it('groups entries by scope and draws the keycaps', () => {
    const html = render({})
    expect(html).toContain('Anywhere')
    expect(html).toContain('On a page')
    expect(html).toContain('Search pages')
    expect(html).toContain('<kbd')
    expect(html).toContain('Command')
    expect(html).toContain('Export page')
  })

  it('marks an action with nothing bound instead of an empty chip', () => {
    expect(render({})).toContain('Not set')
  })

  it('says when a search matches nothing', () => {
    const html = render({
      overlay: {
        ...overlay,
        entries: [],
        noMatch: { key: 'help.no-match', query: 'zzz' },
      },
    })
    expect(html).toContain('No shortcut matches that search.')
  })

  it('is a modal dialog that says how to close it', () => {
    const html = render({})
    expect(html).toContain('aria-modal="true"')
    expect(html).toContain('Press Escape to close')
  })
})

describe('link index diagnostics', () => {
  const values = [
    { key: 'diagnostics.rows', value: 42, unavailable: false, measuredAt: 1 },
    { key: 'diagnostics.pages', value: 7, unavailable: false, measuredAt: 1 },
    { key: 'diagnostics.lagSeconds', value: null, unavailable: true, measuredAt: 1 },
  ]

  const render = (over: { loading?: boolean; error?: string | null; notice?: string | null }) =>
    renderToStaticMarkup(
      React.createElement(LinkIndexPanelView, {
        values,
        loading: over.loading ?? false,
        error: over.error ?? null,
        notice: over.notice ?? null,
        busy: false,
        onPrune: noop,
        onRebuild: noop,
      }),
    )

  it('formats a stamp and the unavailable case', () => {
    expect(diagnosticsStamp(null)).toBe('Not measured')
    expect(diagnosticsStamp(new Date('2027-02-01T10:00:00Z').getTime())).toContain('2027')
  })

  it('shows each measured number with its label', () => {
    const html = render({})
    expect(html).toContain('Link rows')
    expect(html).toContain('42')
    expect(html).toContain('Pages indexed')
    expect(html).toContain('7')
  })

  it('says a value is not measured instead of showing zero', () => {
    expect(render({})).toContain('Not measured')
  })

  it('offers the prune action and reports what it removed', () => {
    expect(render({})).toContain('Remove rows for deleted pages')
    expect(render({ notice: 'Removed 3 rows.' })).toContain('Removed 3 rows.')
  })

  it('shows a failed read instead of bare numbers', () => {
    const html = render({ error: 'The link index numbers could not be read.' })
    expect(html).toContain('role="alert"')
  })
})

describe('backup plan panel', () => {
  const now = new Date('2027-03-01T09:00:00Z').getTime()
  const plan: BackupPlan = { frequency: 'weekly', keep: 7, destination: '/Volumes/Backup' }
  const render = (over: Partial<BackupPlan> = {}, estimateBytes = 0, appDataDir = '/app/data') =>
    renderToStaticMarkup(
      React.createElement(BackupPlanPanelView, {
        plan: { ...plan, ...over },
        now,
        estimateBytes,
        appDataDir,
        onChange: noop,
      }),
    )

  it('labels the next run from the frequency', () => {
    expect(nextRunLabel('daily', now)).toContain('Mar')
    expect(nextRunLabel('weekly', now)).toContain('Mar')
  })

  it('splits only a backup past the threshold', () => {
    expect(partCountLabel(1024)).toBeNull()
    expect(partCountLabel(3 * 1024 ** 3)).toBe(3)
  })

  it('renders the plan with one file and no errors', () => {
    const html = render()
    expect(html).toContain('Backups')
    expect(html).toContain('One file')
    expect(html).not.toContain('role="alert"')
    expect(html).toContain('/Volumes/Backup')
  })

  it('refuses a keep count outside the range', () => {
    expect(render({ keep: 0 })).toContain(copy('backup.plan.keep-range', { min: 1, max: 30 }))
    expect(render({ keep: 40 })).toContain('role="alert"')
  })

  it('refuses a destination inside the app data directory', () => {
    const html = render({ destination: '/app/data/backups' })
    expect(html).toContain('That destination cannot hold a backup.')
  })
})

describe('backup run and restore plan', () => {
  const now = new Date('2027-03-01T09:00:00Z').getTime()
  const plan: BackupPlan = { frequency: 'weekly', keep: 7, destination: '/Volumes/Backup' }
  const render = (
    run: BackupRunResult | null = null,
    restore: RestorePlanResult | null = null,
    over: Partial<BackupPlan> = {},
  ) =>
    renderToStaticMarkup(
      React.createElement(BackupPlanPanelView, {
        plan: { ...plan, ...over },
        now,
        estimateBytes: 0,
        appDataDir: '/app/data',
        onChange: noop,
        run,
        restore,
        onRun: noop,
        onPlanRestore: noop,
      }),
    )

  it('offers the run and restore actions when the destination is usable', () => {
    const html = render()
    expect(html).toContain('Back up now')
    expect(html).toContain('Plan a restore')
    expect(html).not.toContain('disabled=""')
  })

  it('disables both actions without a usable destination', () => {
    const html = render(null, null, { destination: '/app/data/backups' })
    expect(html).toContain('disabled=""')
    expect(html).toContain('Set a destination first.')
  })

  it('reports a verified run with its file and page counts', () => {
    const html = render({
      dir: '/Volumes/Backup',
      files: 4,
      pages: 3,
      bytes: 2048,
      parts: [2048],
      verdict: 'verified',
      missing: 0,
      corrupt: 0,
    })
    expect(html).toContain('Verified: 4 files, 3 pages.')
    expect(html).not.toContain('Written in')
  })

  it('reports a failed verify with the missing and corrupt counts', () => {
    const html = render({
      dir: '/Volumes/Backup',
      files: 4,
      pages: 3,
      bytes: 2048,
      parts: [2048],
      verdict: 'failed',
      missing: 2,
      corrupt: 1,
    })
    expect(html).toContain(copy('backup.run.failed', { missing: 2, corrupt: 1 }))
  })

  it('names the part count only when the backup splits', () => {
    const html = render({
      dir: '/Volumes/Backup',
      files: 4,
      pages: 3,
      bytes: 3 * 1024 ** 3,
      parts: [1024 ** 3, 1024 ** 3, 1024 ** 3],
      verdict: 'verified',
      missing: 0,
      corrupt: 0,
    })
    expect(html).toContain('Written in 3 part(s).')
  })

  it('shows the restore plan with renames, dead links and the schema verdict', () => {
    const html = render(null, { pages: 5, renamed: 2, deadLinks: 1, schema: 'migrate', steps: 3 })
    expect(html).toContain(copy('backup.restore.summary', { pages: 5, renamed: 2, dead: 1 }))
    expect(html).toContain(copy('backup.restore.migrate', { steps: 3 }))
    const newer = render(null, {
      pages: 1,
      renamed: 0,
      deadLinks: 0,
      schema: 'refuse-newer',
      steps: 0,
    })
    expect(newer).toContain('The backup is newer than this app and cannot be restored.')
  })
})
