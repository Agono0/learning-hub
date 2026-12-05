/**
 * What a share link actually granted, on the reader's own surface: the capability bar states what the
 * visitor can do, and the page's blocks render as blocks instead of a list of lines. A link shared for
 * comments still says "sign in first", because an anonymous visitor never holds `page.comment`.
 */
import React from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { Translator } from '@learning-hub/core/i18n/index'
import { ShareReaderPage, type ShareReaderView } from '../../src/components/pages/ShareReader'

const LABELS: Record<string, string> = {
  'share.reader.from': 'Shared from {workspace}',
  'share.reader.onlyRead': 'You can read this page. Nothing you do here is saved.',
  'share.reader.caps.title': 'What this link lets you do',
  'share.reader.caps.read': 'Read the page',
  'share.reader.caps.comment': 'Comment',
  'share.reader.caps.commentLocked': 'Comment (sign in first)',
  'share.reader.comment': 'Sign in to comment',
  'share.reader.commentHint': 'This page was shared with comments.',
  'share.reader.empty': 'This page has no content yet.',
}

const t = {
  locale: 'en',
  dir: 'ltr',
  t: (key: string) => LABELS[key] ?? key,
  has: (key: string) => key in LABELS,
} as unknown as Translator

const blocks = [
  { type: 'heading', props: { level: 2 }, text: 'Weekly plan' },
  { type: 'paragraph', text: 'Three sessions this week.' },
  { type: 'code', props: { language: 'ts' }, text: 'const sessions = 3' },
  { type: 'divider' },
]

function view(over: Partial<ShareReaderView> = {}): ShareReaderView {
  return {
    title: 'Chemistry notes',
    workspaceName: 'Study group',
    text: ['Weekly plan', 'Three sessions this week.'],
    direction: 'ltr',
    role: 'viewer',
    capabilities: ['page.read'],
    blocks,
    ...over,
  }
}

describe('share reader capabilities and blocks', () => {
  it('renders the page blocks as blocks, not as lines of text', () => {
    render(<ShareReaderPage view={view()} t={t} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Weekly plan' })).toBeTruthy()
    expect(screen.getByText('Three sessions this week.')).toBeTruthy()
    expect(screen.getByText('const sessions = 3')).toBeTruthy()
    expect(screen.getByTestId('share-capabilities')).toBeTruthy()
  })

  it('states what the link grants, and that commenting needs a sign-in', () => {
    render(<ShareReaderPage view={view({ role: 'commenter' })} t={t} />)
    expect(screen.getByText('Read the page')).toBeTruthy()
    expect(screen.getByTestId('cap-comment-locked').textContent).toContain('sign in first')
    expect(screen.getByText('Sign in to comment')).toBeTruthy()
  })

  it('shows a granted comment capability when the route says the visitor holds it', () => {
    render(
      <ShareReaderPage
        view={view({ role: 'commenter', capabilities: ['page.read', 'page.comment'] })}
        t={t}
      />,
    )
    expect(screen.getByTestId('cap-comment').textContent).toBe('Comment')
    expect(screen.queryByText('Sign in to comment')).toBeNull()
  })

  it('falls back to the flattened lines when a link carries no blocks', () => {
    render(<ShareReaderPage view={view({ blocks: undefined })} t={t} />)
    expect(screen.getByText('Three sessions this week.')).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
  })
})
