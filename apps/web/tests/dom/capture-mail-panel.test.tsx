/**
 * Settings → Capture → the capture address (spec 17.07 CST-005).
 *
 * The panel is a reader of the receiver's rows: the address is masked until Copy takes the whole
 * one, an alias is added with its label, a blocked sender is unblocked from its own row, and a held
 * message is kept from its own row. Each action is one POST, and the usage line is the limits the
 * receiver applies, not a second copy of them.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const { sends, reads } = vi.hoisted(() => ({
  sends: [] as { body: Record<string, unknown> }[],
  reads: { failNext: false, calls: 0, settings: null as Record<string, unknown> | null },
}))

const SETTINGS = {
  addresses: [
    {
      id: 'addr-main',
      address: 'mainlocalpartvalue@in.learninghub.app',
      label: 'Main',
      tags: [],
      main: true,
      revokedAt: null,
      createdAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'addr-alias',
      address: 'aliaslocalpartvalue@in.learninghub.app',
      label: 'Newsletters',
      tags: [],
      main: false,
      revokedAt: null,
      createdAt: '2026-12-02T00:00:00.000Z',
    },
  ],
  rules: { allow: [], block: [{ rule: 'spam.example', items: 3 }] },
  held: [
    {
      id: '7',
      sender: 'busy@example.com',
      subject: 'Over the limit',
      receivedAt: Date.parse('2026-12-03T10:00:00.000Z'),
      reason: { key: 'capture.mail.hold.sender-hourly', namesSender: true },
      release: true,
      delete: true,
    },
  ],
  heldCount: 1,
  usage: { messages: { used: 12, limit: 200 }, megabytes: { used: 3, limit: 200 } },
  abuse: { reported: true, count: 4 },
  rotation: { hours: 24 },
  aliasLimit: 10,
  senderCount: 5,
  mailLive: true,
}

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string) => {
      if (path === '/api/decks')
        return Promise.resolve({
          decks: [
            { id: 1, name: 'Deck A' },
            { id: 2, name: 'Deck B' },
          ],
        })
      reads.calls += 1
      if (reads.failNext) {
        reads.failNext = false
        return Promise.reject(new Error('not signed in'))
      }
      return Promise.resolve(reads.settings ?? SETTINGS)
    },
    apiSend: (_path: string, _method: string, body: Record<string, unknown>) => {
      sends.push({ body })
      return Promise.resolve({ ok: true })
    },
  }
})

;(globalThis as unknown as { React: typeof React }).React = React

import { CaptureMailPanel } from '@/components/capture/CaptureMailPanel'
import { addressDisplay } from '@learning-hub/core/capture/addresses'

describe('settings → capture → the address', () => {
  beforeEach(() => {
    sends.length = 0
    reads.failNext = false
    reads.calls = 0
    reads.settings = null
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn(() => Promise.resolve()) },
    })
  })
  afterEach(cleanup)

  it('shows the address masked and copies the whole one', async () => {
    render(<CaptureMailPanel />)
    const shown = await screen.findByTestId('capture-mail-address')
    expect(shown.textContent).toBe('mai••••••ue@in.learninghub.app')
    fireEvent.click(screen.getByRole('button', { name: 'Copy address' }))
    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        'mainlocalpartvalue@in.learninghub.app',
      ),
    )
    await screen.findByRole('button', { name: 'Copied' })
  })

  it('adds an alias with the label the person typed', async () => {
    render(<CaptureMailPanel />)
    const input = await screen.findByLabelText('Name this alias')
    fireEvent.change(input, { target: { value: 'Receipts' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add an alias' }))
    await waitFor(() => expect(sends).toHaveLength(1))
    expect(sends[0].body).toEqual({ action: 'add-alias', label: 'Receipts' })
  })

  it('sends the destination and tags with the alias, and shows them on the row', async () => {
    reads.settings = {
      ...SETTINGS,
      addresses: [
        ...SETTINGS.addresses,
        {
          id: 'addr-recipes',
          address: 'recipeslocalpartvalue@in.learninghub.app',
          label: 'Recipes',
          tags: ['food'],
          destinationId: '1',
          main: false,
          revokedAt: null,
          createdAt: '2026-12-03T00:00:00.000Z',
        },
      ],
    }
    render(<CaptureMailPanel />)
    await screen.findByText('Files into Deck A')
    expect(screen.getByText('Tags: food')).toBeTruthy()
    await screen.findByRole('option', { name: 'Deck B' })
    fireEvent.change(screen.getByLabelText('Name this alias'), { target: { value: 'Recipes 2' } })
    fireEvent.change(screen.getByLabelText('Files into'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('Tags'), { target: { value: 'food, food, soup' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add an alias' }))
    await waitFor(() => expect(sends).toHaveLength(1))
    expect(sends[0].body).toEqual({
      action: 'add-alias',
      label: 'Recipes 2',
      destinationId: '2',
      tags: ['food', 'soup'],
    })
  })

  it('unblocks a sender from its own row, with the item count beside it', async () => {
    render(<CaptureMailPanel />)
    await screen.findByText('spam.example')
    expect(screen.getByText('covers 3 senders')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Unblock' }))
    await waitFor(() => expect(sends).toHaveLength(1))
    expect(sends[0].body).toEqual({ action: 'remove-rule', list: 'block', rule: 'spam.example' })
  })

  it('keeps a held message from its row and shows the day against the limits', async () => {
    render(<CaptureMailPanel />)
    await screen.findByText('Over the limit')
    expect(document.body.textContent).toContain('12 of 200 messages arrived today.')
    expect(document.body.textContent).toContain('Storage used: 3 of 200 MB.')
    expect(document.body.textContent).toContain('December 3, 2026')
    expect(screen.getByText('Held mail (1)')).toBeTruthy()
    // The hold reason is UI copy, and the hourly one names the sender the row already shows.
    expect(document.body.textContent).toContain('busy@example.com sent more than the hourly limit.')
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    await waitFor(() => expect(sends).toHaveLength(1))
    expect(sends[0].body).toEqual({ action: 'release-held', id: 7 })
  })

  it('asks before changing the address, and says what happens to the old one', async () => {
    render(<CaptureMailPanel />)
    await screen.findByTestId('capture-mail-address')
    fireEvent.click(screen.getByRole('button', { name: 'Change address' }))
    await screen.findByRole('button', { name: 'Change it' })
    expect(document.body.textContent).toContain('stops working after 24 hours')
    fireEvent.click(screen.getByRole('button', { name: 'Change it' }))
    await waitFor(() => expect(sends).toHaveLength(1))
    expect(sends[0].body).toEqual({ action: 'rotate-address' })
  })

  it('offers a retry when the address could not be loaded, and loads it on the second try', async () => {
    reads.failNext = true
    render(<CaptureMailPanel />)
    await screen.findByText('The capture address could not be loaded.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await screen.findByTestId('capture-mail-address')
    expect(reads.calls).toBe(2)
  })

  it('says the held heading and the day in Arabic, with no raw key left in the page', async () => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    try {
      render(<CaptureMailPanel />)
      await screen.findByText('بريد محتجَز (1)')
      // The translator wraps a Latin parameter in bidi isolates, so compare without them.
      const text = stripIsolates(document.body.textContent ?? '')
      expect(text).toContain('أرسل busy@example.com أكثر من الحد المسموح في الساعة.')
      expect(document.body.textContent).not.toMatch(/capture\.(mail|console)\./)
    } finally {
      window.localStorage.removeItem('language.locale')
    }
  })

  it('reports repeated refusals once the receiver has counted them', async () => {
    render(<CaptureMailPanel />)
    await screen.findByText('4 messages refused in the last day.')
  })

  it('says mail-in is off and offers no address to copy when the deployment is not receiving', async () => {
    reads.settings = { ...SETTINGS, mailLive: false }
    render(<CaptureMailPanel />)
    await screen.findByText(/not switched on for this deployment/)
    // A masked address that looks ready is how mail gets lost: nothing to copy, no copy button.
    expect(screen.queryByTestId('capture-mail-address')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Copy address' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Create address' })).toBeNull()
  })
  it('says under the address that anyone with it can add items', async () => {
    render(<CaptureMailPanel />)
    const warning = await screen.findByTestId('capture-mail-warning')
    expect(warning.textContent).toBe(addressDisplay('x', 'in.learninghub.app').warning)
    expect(screen.queryByTestId('capture-mail-previous')).toBeNull()
  })

  it('lists the previous address with its expiry while the grace period runs, and drops it after', async () => {
    const now = Date.parse('2026-12-04T10:00:00.000Z')
    const expiresAt = '2026-12-05T04:12:00.000Z'
    reads.settings = {
      ...SETTINGS,
      addresses: [
        ...SETTINGS.addresses,
        {
          id: 'addr-old',
          address: 'oldlocalpartvalue@in.learninghub.app',
          label: 'Main',
          tags: [],
          main: false,
          revokedAt: null,
          createdAt: '2026-12-02T00:00:00.000Z',
          expiresAt,
        },
      ],
    }
    const view = render(<CaptureMailPanel now={() => now} />)
    const line = await screen.findByTestId('capture-mail-previous')
    expect(line.textContent).toContain(
      'Old address old••••••ue@in.learninghub.app stops accepting mail at',
    )
    expect(line.textContent).toContain('December 5, 2026')
    // The rotated-away address is not also listed as an alias.
    expect(screen.queryByText('oldlocalpartvalue@in.learninghub.app')).toBeNull()
    view.unmount()
    render(<CaptureMailPanel now={() => Date.parse(expiresAt) + 1} />)
    await screen.findByTestId('capture-mail-address')
    expect(screen.queryByTestId('capture-mail-previous')).toBeNull()
  })

  it('expands a domain rule count into the senders it covers', async () => {
    reads.settings = {
      ...SETTINGS,
      rules: {
        allow: [],
        block: [
          {
            rule: 'spam.example',
            items: 2,
            senders: ['a@spam.example', 'b@spam.example'],
          },
        ],
      },
    }
    render(<CaptureMailPanel />)
    const count = await screen.findByRole('button', { name: 'covers 2 senders' })
    expect(screen.queryByTestId('capture-mail-rule-senders')).toBeNull()
    fireEvent.click(count)
    const list = await screen.findByTestId('capture-mail-rule-senders')
    expect(list.textContent).toBe('a@spam.exampleb@spam.example')
  })

  it('shows the held notice once with the count and reason, and not when notifications are off', async () => {
    const at = Date.parse('2026-12-04T09:00:00.000Z')
    reads.settings = { ...SETTINGS, heldNotice: { at, reason: 'sender-hourly' } }
    const shown: { count: number; title: string }[] = []
    const now = () => Date.parse('2026-12-04T10:00:00.000Z')
    window.localStorage.removeItem('capture.mail.heldNoticeShownAt')
    const first = render(<CaptureMailPanel now={now} onHeldNotice={(p) => shown.push(p)} />)
    await screen.findByTestId('capture-mail-address')
    expect(shown).toEqual([
      {
        count: 1,
        reasonKey: 'capture.mail.holdShort.sender-hourly',
        title: '1 message held (hourly limit)',
      },
    ])
    first.unmount()
    // A reload the same day shows nothing more, and the panel still counts the held mail.
    render(<CaptureMailPanel now={now} onHeldNotice={(p) => shown.push(p)} />)
    await screen.findByText('Held mail (1)')
    expect(shown).toHaveLength(1)
    cleanup()
    window.localStorage.removeItem('capture.mail.heldNoticeShownAt')
    render(
      <CaptureMailPanel
        now={now}
        notificationsEnabled={false}
        onHeldNotice={(p) => shown.push(p)}
      />,
    )
    await screen.findByText('Held mail (1)')
    expect(shown).toHaveLength(1)
  })
})
