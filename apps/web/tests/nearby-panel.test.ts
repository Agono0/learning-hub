/**
 * Nearby devices panel (spec 26-local-sync DISC-031..035), rendered as static markup: the
 * trusted device list shows the local label, its sync state and a revoked pair, and the empty
 * state offers the next step. Arabic renders the same rows with the translated strings.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core'
import {
  NearbyPanel,
  SyncSessionCard,
  TrustedDevicesList,
  type PeerRow,
  type SessionView,
} from '../src/components/NearbyPanel'

const peers: PeerRow[] = [
  {
    pairId: 'pair-a',
    deviceId: 'device-a',
    displayName: 'Kitchen laptop',
    alias: 'Desk Mac',
    label: 'Desk Mac',
    active: true,
    pairedAt: 1_800_000_000_000,
    lastSyncAt: 1_800_000_500_000,
    revokedAt: null,
  },
  {
    pairId: 'pair-b',
    deviceId: 'device-b',
    displayName: 'Hallway tablet',
    alias: null,
    label: 'Hallway tablet',
    active: true,
    pairedAt: 1_800_000_000_000,
    lastSyncAt: null,
    revokedAt: null,
  },
  {
    pairId: 'pair-c',
    deviceId: 'device-c',
    displayName: 'Old phone',
    alias: null,
    label: 'Old phone',
    active: false,
    pairedAt: 1_800_000_000_000,
    lastSyncAt: 1_800_000_100_000,
    revokedAt: 1_800_000_900_000,
  },
]

function render(locale: string, rows: PeerRow[]) {
  const { t } = createTranslator(locale)
  return renderToStaticMarkup(
    React.createElement(TrustedDevicesList, {
      peers: rows,
      t,
      formatTime: (at: number) => `time:${at}`,
      onRename: () => undefined,
      onRevoke: () => undefined,
      onSync: () => undefined,
    }),
  )
}

describe('trusted devices list', () => {
  it('shows the local label, the last sync and the revoked state', () => {
    const html = render('en', peers)
    expect(html).toContain('Desk Mac')
    expect(html).toContain('Last synced time:1800000500000')
    expect(html).toContain('Not synced yet')
    expect(html).toContain('Pairing revoked')
    // A revoked pair offers no rename or revoke control.
    const revokedRow = html.slice(html.indexOf('Old phone'))
    expect(revokedRow).not.toContain('Rename')
    expect(revokedRow).not.toContain('Revoke')
  })

  it('renders the empty state with a next step', () => {
    const html = render('en', [])
    expect(html).toContain('No paired devices yet')
    expect(html).toContain('Pair a device to see it here and sync with it.')
  })

  it('renders the page shell before the list arrives', () => {
    const html = renderToStaticMarkup(React.createElement(NearbyPanel, { locale: 'en' }))
    expect(html).toContain('Nearby devices')
    expect(html).toContain('Pair a device')
    expect(html).toContain('Loading devices')
  })

  it('renders the Arabic strings when the locale is Arabic', () => {
    const html = render('ar', peers)
    expect(html).toContain('Desk Mac')
    expect(html).toContain('آخر مزامنة')
    expect(html).toContain('أُلغي الاقتران')
  })

  it('offers a sync action on active pairs only', () => {
    const html = render('en', peers)
    expect(html).toContain('Sync now')
    const revokedRow = html.slice(html.indexOf('Old phone'))
    expect(revokedRow).not.toContain('Sync now')
  })
})

describe('sync session card', () => {
  const session: SessionView = {
    id: 'session-1',
    pairId: 'pair-a',
    peerLabel: 'Desk Mac',
    role: 'host',
    transport: 'lan',
    state: 'exchanging',
    bytesIn: 2048,
    bytesOut: 512,
    startedAt: 1_800_000_000_000,
    endedAt: null,
  }

  function renderSession(locale: string, view: SessionView) {
    const { t } = createTranslator(locale)
    return renderToStaticMarkup(
      React.createElement(SyncSessionCard, {
        session: view,
        t,
        formatNumber: (value: number) => `n:${value}`,
        onCancel: () => undefined,
        busy: false,
      }),
    )
  }

  it('shows the peer, the state, the bytes and a cancel action', () => {
    const html = renderSession('en', session)
    expect(html).toContain('Desk Mac')
    expect(html).toContain('Exchanging changes')
    expect(html).toContain('received n:2048')
    expect(html).toContain('sent n:512')
    expect(html).toContain('Cancel sync')
  })

  it.each(['connecting', 'connected', 'merging'] as const)('labels the %s state', (state) => {
    const html = renderSession('en', { ...session, state })
    const { t } = createTranslator('en')
    expect(html).toContain(t(`nearby.session.state.${state}`))
  })

  it('renders the Arabic strings when the locale is Arabic', () => {
    const html = renderSession('ar', session)
    expect(html).toContain('Desk Mac')
    expect(html).toContain('جارٍ تبادل التغييرات')
    expect(html).toContain('إلغاء المزامنة')
  })
})
