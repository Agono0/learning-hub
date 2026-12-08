/**
 * "Study with someone" on the /focus draft state (spec 08 file 36, AMB-3400 and AMB-3402, F20).
 *
 * What it proves: the invite carries the member the person picked, a confirmation goes to that
 * pairing's confirm route, an end goes to its end route, and a finished pairing says it ended
 * instead of offering a button. The transport is a stub, so this proves what the card sends and
 * shows, not that the routes answer - the handlers' own tests own that half.
 *
 * The words are catalog keys, so the second half checks the catalog: every key the card paints
 * exists in English and in Arabic with the same placeholders.
 *
 * Run: npx vitest run apps/web/tests/study-with-someone.test.tsx
 */
import React from 'react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/foc-phone'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/foc-phone.ar'

const stub = vi.hoisted(() => ({
  get: vi.fn(),
  send: vi.fn(),
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  // The card destructures `t` off the hook's result, so a bare function here throws
  // "t is not a function" on the first render.
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string) => key,
  }),
}))
const device = vi.hoisted(() => ({ shared: false }))
vi.mock('@/lib/settings-store', () => ({
  // The card reads two settings: the locale, and the shared-device flag that decides whether a name
  // may be painted at all (AMB-3406 rule 2).
  useStoredSetting: (key: string) => (key === 'focus.shared.enabled' ? device.shared : 'en'),
}))

import { StudyWithSomeone } from '@/components/focus/StudyWithSomeone'

function mountCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <StudyWithSomeone />
    </QueryClientProvider>,
  )
}

/** No pairing yet, and one other person in the workspace to invite. */
function noPairing() {
  stub.get.mockImplementation(async (path: string) => {
    if (path === '/api/focus/pairings') return { ok: true, pairing: null }
    return { ok: true, members: [{ actorId: 'actor-2', name: 'Sam' }] }
  })
}

/**
 * A live pairing in one of its three states, with one other person in the workspace.
 *
 * The record route answers too: the card names the other side by joining that record to the roster,
 * so a stub that answered only the poll would leave the name unreachable and the join untested.
 */
function pairingIn(status: 'invited' | 'running' | 'ended', plannedEndMs = 0) {
  stub.get.mockImplementation(async (path: string) => {
    if (path === '/api/focus/pairings/members')
      return { ok: true, members: [{ actorId: 'actor-9', name: 'Nour' }] }
    if (path === '/api/focus/pairings/pairing-1')
      return {
        ok: true,
        pairing: {
          pairingId: 'pairing-1',
          status,
          invitedBy: 'actor-9',
          peerActorId: 'actor-9',
          startsAtMs: null,
        },
      }
    if (path !== '/api/focus/pairings') return { ok: true, members: [] }
    return {
      ok: true,
      pairingId: 'pairing-1',
      status,
      inviteExpiresAtMs: null,
      frame: { running: status === 'running', ended: status === 'ended', plannedEndMs },
    }
  })
}

beforeEach(() => {
  device.shared = false
  stub.get.mockReset()
  stub.send.mockReset()
  stub.send.mockResolvedValue({ ok: true })
})

afterEach(() => cleanup())

describe('the pairing card', () => {
  it('offers the workspace roster and invites the person picked', async () => {
    noPairing()
    mountCard()
    const picker = (await screen.findByRole('combobox')) as HTMLSelectElement
    await waitFor(() => expect(screen.getByText('Sam')).toBeTruthy())
    fireEvent.change(picker, { target: { value: 'actor-2' } })
    fireEvent.click(screen.getByRole('button', { name: 'focPhone.pair.invite' }))
    await waitFor(() =>
      expect(stub.send).toHaveBeenCalledWith('/api/focus/pairings', 'POST', {
        invitedActorId: 'actor-2',
      }),
    )
  })

  it('confirms the pairing it is looking at', async () => {
    pairingIn('invited')
    mountCard()
    fireEvent.click(await screen.findByRole('button', { name: 'focPhone.pair.confirm' }))
    await waitFor(() =>
      expect(stub.send).toHaveBeenCalledWith('/api/focus/pairings/pairing-1/confirm', 'POST'),
    )
  })

  it('names the person who asked, from the invite record joined to the roster', async () => {
    pairingIn('invited')
    mountCard()
    // The record is the invite's own, not a fourth fact on the poll frame, and the name comes from
    // the roster - so the line only appears when both reads land and the ids match.
    await waitFor(() =>
      expect(stub.get).toHaveBeenCalledWith('/api/focus/pairings/pairing-1'),
    )
    expect(await screen.findByText('focPhone.pair.invitedBy')).toBeTruthy()
  })

  it('says the line the end route answered with, not a second copy of it', async () => {
    let status: 'invited' | 'running' | 'ended' = 'running'
    stub.get.mockImplementation(async (path: string) => {
      if (path === '/api/focus/pairings/members') return { ok: true, members: [] }
      if (path === '/api/focus/pairings/pairing-1')
        return {
          ok: true,
          pairing: {
            pairingId: 'pairing-1',
            status,
            invitedBy: 'actor-9',
            peerActorId: 'actor-9',
            startsAtMs: null,
          },
        }
      return {
        ok: true,
        pairingId: 'pairing-1',
        status,
        inviteExpiresAtMs: null,
        frame: { running: status === 'running', ended: status === 'ended', plannedEndMs: 0 },
      }
    })
    stub.send.mockImplementation(async () => {
      status = 'ended'
      return { ok: true, notice: 'The pairing ended.' }
    })
    mountCard()
    fireEvent.click(await screen.findByRole('button', { name: 'focPhone.pair.end' }))
    // The sentence comes from `early-end.ts` through the route: a card carrying its own copy would
    // show the catalog key here instead, because that is all its own copy is.
    await waitFor(() => expect(screen.getByText('The pairing ended.')).toBeTruthy())
  })

  it('states what never exists between the two while a pairing is live', async () => {
    pairingIn('invited')
    mountCard()
    await waitFor(() => expect(screen.getByText('focPhone.pair.scope')).toBeTruthy())
  })

  it('hides every name on a shared device and says where the invite belongs', async () => {
    device.shared = true
    noPairing()
    mountCard()
    await waitFor(() => expect(stub.get).toHaveBeenCalledWith('/api/focus/pairings/members'))
    expect(await screen.findByText('focPhone.pair.sharedNoPick')).toBeTruthy()
    // A picker is nothing but names, so on a shared display there is none.
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByText('Sam')).toBeNull()
  })

  it('does not name the inviter on a shared device', async () => {
    device.shared = true
    pairingIn('invited')
    mountCard()
    await waitFor(() => expect(screen.getByText('focPhone.pair.confirm')).toBeTruthy())
    expect(screen.queryByText('focPhone.pair.invitedBy')).toBeNull()
  })

  it('ends the pairing for both', async () => {
    pairingIn('running', Date.now() + 20 * 60_000)
    mountCard()
    fireEvent.click(await screen.findByRole('button', { name: 'focPhone.pair.end' }))
    await waitFor(() =>
      expect(stub.send).toHaveBeenCalledWith('/api/focus/pairings/pairing-1/end', 'POST'),
    )
  })

  it('says a finished pairing ended instead of offering a button', async () => {
    pairingIn('ended')
    mountCard()
    await waitFor(() => expect(screen.getByText('focPhone.pair.ended')).toBeTruthy())
    expect(screen.queryByRole('button', { name: 'focPhone.pair.end' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'focPhone.pair.confirm' })).toBeNull()
  })
})

describe('the card copy', () => {
  /** Every `focPhone.pair.*` key the card paints, read from the card itself. */
  const source = readFileSync(join(__dirname, '..', 'src/components/focus/StudyWithSomeone.tsx'), 'utf8')
  const keys = [...new Set(source.match(/'(focPhone\.pair\.[A-Za-z]+)'/g) ?? [])].map((match) =>
    match.slice(1, -1),
  )

  it('reads at least one key, so an empty list cannot pass as a clean catalog', () => {
    expect(keys.length).toBeGreaterThan(0)
  })

  it('has every key in English and in Arabic', () => {
    for (const key of keys) {
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
    }
  })

  it('carries the same placeholders in both locales', () => {
    const names = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
    for (const key of keys) {
      expect(names(ar[key]), `ar ${key}`).toEqual(names(en[key]))
    }
  })
})
