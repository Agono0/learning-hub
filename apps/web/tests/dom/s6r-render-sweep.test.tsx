/**
 * S6-R render sweep (RND-1): the operator console, the invite accept screen with the terms box, /print
 * (deck sheet and page sheet), /settings/accessibility and the inbox with the conversion report, each
 * rendered in English and Arabic. A real browser could not hold the dev server in this box, so this is
 * the DOM render: it proves no screen shows a raw translation key, every button, link and field has an
 * accessible name, and no screen hard-codes a left/right physical class that breaks RTL.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const push = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}))

const items = [
  {
    id: 1,
    text: 'Spaced repetition article',
    sourceUrl: 'https://example.com/a',
    sourceTitle: 'Spaced repetition',
    tags: [],
    createdAt: '2026-12-01T10:00:00.000Z',
    state: 'new',
    deferredUntil: null,
    acceptedRef: null,
    conversion: {
      state: 'lossy',
      losses: { image: 4, table: 2, link: 1 },
      sourceChars: 9000,
      textChars: 6000,
    },
  },
]
const actions = {
  rows: [
    {
      name: 'resend-invite',
      effect: 'Sends the invite again.',
      undo: 'none',
      secondConfirmation: false,
      enabled: true,
      why: '',
    },
    {
      name: 'unlock-account',
      effect: 'Clears a lockout.',
      undo: 'available',
      secondConfirmation: true,
      enabled: true,
      why: '',
    },
    {
      name: 'export-content',
      effect: 'Exports content.',
      undo: 'none',
      secondConfirmation: true,
      enabled: false,
      why: 'Refused for operators.',
    },
  ],
  contentActions: ['export-content'],
  canBulk: false,
  counts: { total: 3, refused: 1 },
}

const answer = async (path: string): Promise<unknown> => {
  if (path === '/api/workspaces') return { workspaces: [{ id: 'w1', name: 'Team' }] }
  if (path === '/api/operator/actions') return actions
  if (path === '/api/operator/audit')
    return {
      rows: [
        {
          id: 'a1',
          actor: 'op',
          target: 'w1',
          action: 'resend-invite',
          reason: 'asked',
          allowed: true,
          at: 1_700_000_000_000,
        },
      ],
    }
  if (path.startsWith('/api/invites/'))
    return {
      state: 'acceptable',
      workspaceName: 'Team',
      role: 'editor',
      inviterName: 'Sam',
      email: 'a@b.test',
      expiresAt: '2027-01-01T00:00:00Z',
    }
  if (path === '/api/cards')
    return {
      cards: Array.from({ length: 12 }, (_, i) => ({
        id: i + 1,
        type: 'basic',
        content: { front: `front ${i}`, back: `back ${i}` },
      })),
    }
  if (path === '/api/decks') return { decks: [{ id: 7, name: 'Biology' }] }
  if (path === '/api/snapshots')
    return {
      workspaceId: 'w1',
      setting: { keepSource: true, updatedAt: '2026-12-01T00:00:00Z', updatedBy: null },
      defaultKeepSource: true,
      explainerKey: 's6l.snapshot.settingExplainer',
      retentionDays: 30,
      items: [
        {
          captureId: 1,
          snapshotBytes: 2048,
          keptAt: '2026-12-01T00:00:00Z',
          expiresAt: '2026-12-31T00:00:00Z',
          daysLeft: 27,
        },
      ],
      totalBytes: 2048,
    }
  if (path.startsWith('/api/capture/items'))
    return { items, counts: { new: 1, deferred: 0, accepted: 0, discarded: 0 } }
  return {}
}
const apiGet = vi.fn(async (path: string) => answer(path))
const apiSend = vi.fn(async (_p: string, _m: string, _b?: unknown) => ({}))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (...a: unknown[]) => apiGet(...(a as [string])),
    apiSend: (...a: unknown[]) => apiSend(...(a as [string, string, unknown])),
  }
})

import { HubApiError } from '@/lib/transport'
import { OperatorConsole } from '@/components/OperatorConsole'
import { InviteAcceptance } from '@/components/InviteAcceptance'
import PrintPage from '../../app/print/page'
import AccessibilitySettingsPage from '../../app/settings/accessibility/page'
import InboxPage from '../../app/inbox/page'

const RAW_KEY = /^[a-z][a-z0-9]*(\.[a-zA-Z0-9-]+){1,}$/
const PHYSICAL =
  /(^|\s)(ml|mr|pl|pr|left|right|text-left|text-right|rounded-l|rounded-r|border-l|border-r)-/

function sweep(root: HTMLElement) {
  const rawKeys: string[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = (n.textContent ?? '').trim()
    if (t && RAW_KEY.test(t)) rawKeys.push(t)
  }
  const unnamed: string[] = []
  root
    .querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [role="switch"]')
    .forEach((el) => {
      if ((el as HTMLInputElement).type === 'hidden') return
      const id = el.getAttribute('id')
      const labelled =
        el.getAttribute('aria-label') ||
        el.getAttribute('aria-labelledby') ||
        el.getAttribute('title') ||
        (el.textContent ?? '').trim() ||
        el.closest('label')?.textContent?.trim() ||
        (id && root.querySelector(`label[for="${id}"]`))
      if (!labelled) unnamed.push(el.outerHTML.slice(0, 120))
    })
  const physical: string[] = []
  root.querySelectorAll<HTMLElement>('[class]').forEach((el) => {
    if (PHYSICAL.test(el.getAttribute('class') ?? ''))
      physical.push(el.getAttribute('class')!.slice(0, 80))
  })
  return { rawKeys, unnamed, physical, text: root.textContent ?? '' }
}

const LOCALES = ['en', 'ar'] as const

function wrap(node: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{node}</QueryClientProvider>
}

beforeEach(() => {
  window.localStorage.clear()
  window.history.replaceState(null, '', '/')
})
afterEach(cleanup)

describe.each(LOCALES)('render sweep (%s)', (locale) => {
  // Each screen must really draw: Arabic letters appear only in the Arabic run, so a screen that fell
  // back to English (or drew nothing) fails instead of passing the key scan vacuously.
  const prime = () => window.localStorage.setItem('language.locale', JSON.stringify(locale))

  it('operator console: actions, audit trail, labels', async () => {
    prime()
    const { container } = render(wrap(<OperatorConsole />))
    await waitFor(() =>
      expect(container.querySelectorAll('li, tr, [data-action-row]').length).toBeGreaterThan(0),
    )
    const found = sweep(container)
    expect(found.text.length).toBeGreaterThan(40)
    expect(/[\u0600-\u06FF]/.test(found.text)).toBe(locale === 'ar')
    expect(found.rawKeys).toEqual([])
    expect(found.unnamed).toEqual([])
    expect(found.physical).toEqual([])
  })

  it('invite accept screen: terms text and the checkbox gate the button', async () => {
    prime()
    apiSend.mockRejectedValueOnce(
      new HubApiError(
        409,
        'terms required',
        { terms: { version: 3, text: 'No sharing outside.' } },
        'terms_required',
      ),
    )
    const { container } = render(<InviteAcceptance token="tok" />)
    await waitFor(() => expect(screen.getByTestId('invite-state-acceptable')).toBeTruthy())
    fireEvent.click(container.querySelector('button')!)
    await waitFor(() => expect(container.querySelector('input[type="checkbox"]')).not.toBeNull())
    const box = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!
    expect(container.querySelector('button')!.hasAttribute('disabled')).toBe(true)
    expect(container.querySelector('pre')!.getAttribute('dir')).toBe('auto')
    fireEvent.click(box)
    expect(container.querySelector('button')!.hasAttribute('disabled')).toBe(false)
    const found = sweep(container)
    expect(found.text.length).toBeGreaterThan(40)
    expect(/[\u0600-\u06FF]/.test(found.text)).toBe(locale === 'ar')
    expect(found.rawKeys).toEqual([])
    expect(found.unnamed).toEqual([])
    expect(found.physical).toEqual([])
  })

  it('/print deck sheet and page sheet', async () => {
    prime()
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      height: 400,
      width: 700,
      top: 0,
      left: 0,
      bottom: 400,
      right: 700,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect)
    const { container } = render(<PrintPage />)
    await waitFor(() => expect(container.textContent).toContain('front 0'))
    const found = sweep(container)
    expect(found.text.length).toBeGreaterThan(40)
    expect(/[\u0600-\u06FF]/.test(found.text)).toBe(locale === 'ar')
    expect(found.rawKeys).toEqual([])
    expect(found.unnamed).toEqual([])
    expect(found.physical).toEqual([])
  })

  it('/settings/accessibility', () => {
    prime()
    const { container } = render(<AccessibilitySettingsPage />)
    const found = sweep(container)
    expect(found.text.length).toBeGreaterThan(40)
    expect(/[\u0600-\u06FF]/.test(found.text)).toBe(locale === 'ar')
    expect(found.rawKeys).toEqual([])
    expect(found.unnamed).toEqual([])
    expect(found.physical).toEqual([])
  })

  it('inbox page with the conversion report', async () => {
    prime()
    const { container } = render(wrap(<InboxPage />))
    await waitFor(() => expect(container.textContent).toContain('Spaced repetition article'))
    const found = sweep(container)
    expect(found.text.length).toBeGreaterThan(40)
    expect(/[\u0600-\u06FF]/.test(found.text)).toBe(locale === 'ar')
    expect(found.rawKeys).toEqual([])
    expect(found.unnamed).toEqual([])
    expect(found.physical).toEqual([])
  })
})
