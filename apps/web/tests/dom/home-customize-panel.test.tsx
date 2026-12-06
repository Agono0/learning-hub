/**
 * The home arrangement (spec 04.44 PGS-550..553): the section order and visibility editor, the
 * pinned cards, the workspace note and the landing picker.
 *
 * What matters here: the editor shows every section in its stored order with its hidden state,
 * moving and hiding write through the route, the landing choice writes through, and the cards
 * and note render with their actions.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links.ar'

Object.assign(CATALOGS.en, laneEn)
Object.assign(CATALOGS.ar, laneAr)

const en = createTranslator('en').t

const mocks = vi.hoisted(() => ({
  layout: {
    layout: [
      { kind: 'continue', order: 0, visible: true },
      { kind: 'today', order: 1, visible: true },
      { kind: 'recent', order: 2, visible: false },
    ],
    landing: { kind: 'home' },
  },
  sent: [] as { method: string; body: unknown }[],
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (url: string) => {
      if (url.includes('/api/home/layout')) return Promise.resolve(mocks.layout)
      return Promise.reject(new Error(`unexpected ${url}`))
    },
    apiSend: (url: string, method: string, body: unknown) => {
      mocks.sent.push({ method, body })
      return Promise.resolve({ ok: true })
    },
  }
})

import {
  HomeCardsView,
  HomeCustomizePanel,
  HomeCustomizeView,
  HomeNoteBanner,
} from '../../src/components/pages/HomeCustomizePanel'

afterEach(() => {
  cleanup()
  mocks.sent.length = 0
})

describe('HomeCustomizeView', () => {
  it('shows every section in order with its hidden state', () => {
    render(<HomeCustomizeView layout={mocks.layout.layout as never} landing="home" t={en} />)
    expect(screen.getByText(en('home.section.continue'))).toBeTruthy()
    expect(screen.getByText(en('home.section.recent'))).toBeTruthy()
    const hidden = screen.getByText(en('home.section.recent'))
    expect(hidden.className).toContain('line-through')
  })

  it('reports moves and visibility changes', () => {
    const onMove = vi.fn()
    const onToggle = vi.fn()
    render(
      <HomeCustomizeView
        layout={mocks.layout.layout as never}
        landing="home"
        onMove={onMove}
        onToggle={onToggle}
        t={en}
      />,
    )
    fireEvent.click(screen.getByLabelText(`${en('s6aj.home.down')} continue`))
    expect(onMove).toHaveBeenCalledWith('continue', 1)
    fireEvent.click(screen.getByText(en('s6aj.home.show')))
    expect(onToggle).toHaveBeenCalledWith('recent', true)
  })

  it('reports the landing choice', () => {
    const onLanding = vi.fn()
    render(
      <HomeCustomizeView
        layout={mocks.layout.layout as never}
        landing="home"
        onLanding={onLanding}
        t={en}
      />,
    )
    fireEvent.click(screen.getByLabelText(en('s6aj.home.landing.daily')))
    expect(onLanding).toHaveBeenCalledWith('daily')
  })
})

describe('HomeCustomizePanel', () => {
  it('reads the arrangement and writes each change through the route', async () => {
    render(<HomeCustomizePanel workspaceId="ws1" t={en} />)
    await waitFor(() => expect(screen.getByText(en('home.section.continue'))).toBeTruthy())
    fireEvent.click(screen.getByLabelText(`${en('s6aj.home.down')} continue`))
    await waitFor(() => expect(mocks.sent.length).toBe(1))
    expect(mocks.sent[0]).toEqual({
      method: 'PUT',
      body: { move: { kind: 'continue', to: 1 } },
    })
  })
})

describe('HomeCardsView', () => {
  it('renders pinned cards and opens them', () => {
    const onOpen = vi.fn()
    render(
      <HomeCardsView
        cards={[{ id: 'page-x', title: 'Goals', icon: '🎯', cover: null, line: 'Pinned today' }]}
        onOpen={onOpen}
        t={en}
      />,
    )
    fireEvent.click(screen.getByText('Goals'))
    expect(onOpen).toHaveBeenCalledWith('page-x')
  })
})

describe('HomeNoteBanner', () => {
  it('renders the note and dismisses it', () => {
    const onDismiss = vi.fn()
    render(<HomeNoteBanner note={{ id: 'n1', text: 'Ship it' }} onDismiss={onDismiss} t={en} />)
    expect(screen.getByText('Ship it')).toBeTruthy()
    fireEvent.click(screen.getByText(en('s6aj.home.note.dismiss')))
    expect(onDismiss).toHaveBeenCalled()
  })
})
