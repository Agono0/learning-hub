/**
 * Every control on the five surfaces #3172 named has an accessible name.
 *
 * The sweep that filed #3172 found controls carrying a placeholder and nothing else: no label, no
 * aria-label, no aria-labelledby. A placeholder is not an accessible name and it disappears the
 * moment the field has content, so Shift+Tab back into a filled field announced an empty edit box.
 *
 * This test does not pin the fix; it pins the rule. It mounts each surface, walks every input,
 * select and textarea that renders, and fails on any control whose computed accessible name is
 * empty. A future field added without a label fails here whether or not anyone remembers the sweep.
 *
 * The tabs are clicked because the fields behind them are the ones the sweep named: the Toulmin and
 * Lakatos controls only exist inside their tabs, and the palace locus fields only exist once a
 * palace is open.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { computeAccessibleName } from 'dom-accessibility-api'

const get = vi.hoisted(() => vi.fn())

vi.mock('@/lib/transport', () => ({
  apiGet: get,
  apiSend: vi.fn(async () => ({ ok: true })),
  apiSendWithProgress: vi.fn(async () => ({ ok: true })),
  isTauri: false,
}))

import HabitsPage from '../../app/habits/page'
import IdeasPage from '../../app/ideas/page'
import MemoryPalacePage from '../../app/palace/page'
import { SocraticDialecticStudio } from '../../src/components/SocraticDialecticStudio'
import { WorkedExampleStudio } from '../../src/components/WorkedExampleStudio'

/** The controls a screen reader would announce with nothing to name them. */
function unnamedControls(): string[] {
  return Array.from(document.querySelectorAll<HTMLElement>('input, select, textarea'))
    .filter((el) => (el as HTMLInputElement).type !== 'hidden')
    .filter((el) => computeAccessibleName(el).trim() === '')
    .map((el) => el.outerHTML.slice(0, 160))
}

function mount(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  window.localStorage.clear()
  get.mockImplementation(async (path: string) => {
    if (path.startsWith('/api/habits')) return { habits: [] }
    if (path.startsWith('/api/ideas')) return { ideas: [] }
    if (path.startsWith('/api/ai/status')) return { configured: false }
    if (path === '/api/palace') return { palaces: [{ palace: { id: 1, name: 'Home' }, items: [] }] }
    if (path.startsWith('/api/palace/1'))
      return {
        palace: { id: 1, name: 'Home' },
        items: [
          { lociIndex: 0, name: 'front door', vividImage: 'a singing doormat', cardId: null },
        ],
      }
    if (path.startsWith('/api/cards')) return { cards: [] }
    return {}
  })
})

afterEach(cleanup)

describe('accessible names across the #3172 field sweep', () => {
  it('labels every control on /habits', async () => {
    mount(<HabitsPage />)
    await screen.findByText(/New habit/i)
    expect(unnamedControls()).toEqual([])
  })

  it('labels every control on /ideas, including the manual brainwriting fields', async () => {
    mount(<IdeasPage />)
    await screen.findByText(/Brainwriting session/i)
    expect(unnamedControls()).toEqual([])
  })

  it('labels every control on /palace once a palace with a locus is open', async () => {
    mount(<MemoryPalacePage />)
    const palace = await screen.findByRole('button', { name: /^Home/i })
    fireEvent.click(palace)
    await waitFor(() => expect(screen.getByDisplayValue('front door')).toBeTruthy())
    expect(unnamedControls()).toEqual([])
  })

  it('labels every control in each Socratic tab', async () => {
    mount(<SocraticDialecticStudio />)
    for (const tab of [
      'Arena Transcript & Fallacy Spotter',
      'Toulmin Argument HUD & Graph',
      'Lakatos Socratic Lab',
      'Protégé Peer (Alex)',
    ]) {
      fireEvent.click(screen.getByText(tab))
      await waitFor(() => expect(unnamedControls()).toEqual([]), { timeout: 4000 })
    }
  })

  it('labels every control in each worked-example tab', async () => {
    mount(<WorkedExampleStudio />)
    for (const tab of [
      'Derivation & Scaffolding Canvas',
      'Self-Explanation Lab (Chi 1989)',
      'Erroneous Example Crucible (Große 2007)',
    ]) {
      fireEvent.click(screen.getByText(tab))
      await waitFor(() => expect(unnamedControls()).toEqual([]), { timeout: 4000 })
    }
  })
})
