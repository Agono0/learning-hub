/**
 * Nearby devices panel (spec 26-local-sync DISC-031..035), rendered as static markup: the
 * trusted device list shows the local label, its sync state and a revoked pair, and the empty
 * state offers the next step. Arabic renders the same rows with the translated strings.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { ipv4FromSource } from '../src/lib/discovery-bridge'
import {
  HostingList,
  NearbyPanel,
  PairingFailureNotice,
  RecentSyncsList,
  SyncSessionCard,
  TrustedDevicesList,
  type PeerRow,
  type SessionRecordView,
  type SessionView,
} from '../src/components/NearbyPanel'
const en = createTranslator('en').t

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

describe('pairing failure notice (DISC-036)', () => {
  const render = (
    failure: Parameters<typeof PairingFailureNotice>[0]['failure'],
    opts?: { attemptsRemaining?: number; showHelp?: boolean; locale?: string },
  ) => {
    const { t } = createTranslator(opts?.locale ?? 'en')
    return renderToStaticMarkup(
      React.createElement(PairingFailureNotice, {
        failure,
        attemptsRemaining: opts?.attemptsRemaining ?? 3,
        showHelp: opts?.showHelp ?? false,
        t,
      }),
    )
  }

  it('says a wrong code was wrong, how many tries are left, and that the code still works', () => {
    const html = render('mismatch', { attemptsRemaining: 4 })
    expect(html).toContain('That code is not right.')
    expect(html).toContain('4 tries left')
    expect(html).toContain('The code still works. Try it again.')
    expect(html).not.toContain('Show a new code to start again.')
  })

  it('asks for a new code after a lockout, and offers no fallback it does not have', () => {
    const html = render('locked')
    expect(html).toContain('Too many wrong entries.')
    expect(html).toContain('Show a new code to start again.')
    expect(html).not.toContain(en('pairing.fallback.qr'))
  })

  it('offers the QR path when an expired code can be replaced that way', () => {
    const html = render('expired')
    expect(html).toContain('The code expired before it was entered.')
    expect(html).toContain(en('pairing.fallback.qr'))
  })

  it('withholds the retry hint where a hint would help an attacker', () => {
    const html = render('crypto_failure')
    expect(html).toContain('Pairing did not go through. Nothing was paired.')
    expect(html).not.toContain('Try it again.')
    expect(html).not.toContain('Show a new code')
  })

  it('adds the troubleshooting line only once the streak reaches help', () => {
    expect(render('mismatch')).not.toContain('Still not working?')
    expect(render('mismatch', { showHelp: true })).toContain('Still not working?')
  })

  it('renders the Arabic copy for the same failure', () => {
    expect(render('expired', { locale: 'ar' })).toContain('انتهى الرمز قبل إدخاله.')
  })
})

describe('hosting and history', () => {
  it('shows what this device is serving and offers to stop it', () => {
    const { t } = createTranslator('en')
    let stopped: string | null = null
    const html = renderToStaticMarkup(
      React.createElement(HostingList, {
        hosting: [{ sessionId: 'sess-1', peerLabel: 'Desk Mac', port: 51234 }],
        t,
        onStop: (id: string) => {
          stopped = id
        },
        busy: false,
      }),
    )
    expect(html).toContain('Serving Desk Mac on port 51234')
    expect(html).toContain('Stop hosting')
    expect(stopped).toBeNull()
  })

  it('renders nothing while this device is not hosting', () => {
    const { t } = createTranslator('en')
    const html = renderToStaticMarkup(
      React.createElement(HostingList, {
        hosting: [],
        t,
        onStop: () => undefined,
        busy: false,
      }),
    )
    expect(html).toBe('')
  })

  it('lists what the last exchanges did, newest first, and stays quiet when empty', () => {
    const { t } = createTranslator('en')
    const records: SessionRecordView[] = [
      {
        id: 'sess-2',
        pairId: 'pair-a',
        peerLabel: 'Desk Mac',
        state: 'done',
        startedAt: 1_800_000_000_000,
        endedAt: 1_800_000_060_000,
        lastError: null,
        summary: { inserted: 2, updated: 1, tombstoned: 0 },
      },
      {
        id: 'sess-1',
        pairId: 'pair-b',
        peerLabel: 'Hallway tablet',
        state: 'failed',
        startedAt: 1_800_000_000_000,
        endedAt: 1_800_000_030_000,
        lastError: { code: 'network' },
      },
    ]
    const html = renderToStaticMarkup(
      React.createElement(RecentSyncsList, {
        records,
        t,
        formatTime: (at: number) => `time:${at}`,
      }),
    )
    expect(html).toContain('Recent syncs')
    expect(html).toContain('Desk Mac')
    expect(html).toContain('3 changes')
    expect(html).toContain('Did not finish')
    expect(html.indexOf('Desk Mac')).toBeLessThan(html.indexOf('Hallway tablet'))
    const empty = renderToStaticMarkup(
      React.createElement(RecentSyncsList, { records: [], t, formatTime: () => '' }),
    )
    expect(empty).toBe('')
  })
})

describe('joining a hosted session (guest side)', () => {
  const renderJoin = (locale: string, hosted: string[]) => {
    const { t } = createTranslator(locale)
    return renderToStaticMarkup(
      React.createElement(TrustedDevicesList, {
        peers,
        t,
        formatTime: (at: number) => `time:${at}`,
        onRename: () => undefined,
        onRevoke: () => undefined,
        onSync: () => undefined,
        hostedPairIds: new Set(hosted),
        onJoin: () => undefined,
      }),
    )
  }

  it('offers Join only on a paired device that is announcing a session', () => {
    const html = renderJoin('en', ['pair-a'])
    expect(html).toContain('>Join<')
    expect(html.match(/>Join</g)).toHaveLength(1)
    expect(renderJoin('en', [])).not.toContain('>Join<')
  })

  it('never offers Join on a revoked device, even if something announces for it', () => {
    const revoked = peers.find((row) => !row.active)
    expect(revoked).toBeDefined()
    const html = renderJoin('en', [revoked!.pairId])
    expect(html).not.toContain('>Join<')
  })

  it('renders the Arabic label', () => {
    expect(renderJoin('ar', ['pair-a'])).toContain('>انضم<')
  })
})

describe('the address a guest dials', () => {
  it('uses the datagram source, which is the only address an announcement gives', () => {
    expect(ipv4FromSource('192.168.1.20')).toBe('192.168.1.20')
  })

  it('refuses what cannot be dialed', () => {
    expect(ipv4FromSource(undefined)).toBeUndefined()
    expect(ipv4FromSource('')).toBeUndefined()
    expect(ipv4FromSource('fe80::1')).toBeUndefined()
    expect(ipv4FromSource('300.1.1.1')).toBeUndefined()
    expect(ipv4FromSource('host.local.')).toBeUndefined()
  })
})
