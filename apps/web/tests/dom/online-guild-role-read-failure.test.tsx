/**
 * /online gives four management panels a role read from the clan roster (GET /api/social/guilds?id=).
 * When that read failed the roster was empty, so every panel rendered as though the person had no
 * rights: a leader lost every control and had no way to tell anything had gone wrong. These assert
 * the failure is said with a retry, that the role-dependent panels are not drawn from a read that
 * never answered, and that a read which answers still draws them.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get, apiSend: stub.send }
})
// Every panel on this page but the one under test is stubbed: several of them read their own
// endpoint and throw on a read that answers without their shape (StudyBuddiesPanel reads
// `buddies.length`, SubjectReportPanel reads `reports.length`, another reads `account_standing`),
// which takes the route down before the clan panels can be asserted on. The guild invites panel is
// the canary: it is drawn only when the roster read answered, and its management controls come from
// the role that read returns.
vi.mock('@/components/CommunityItemsPanel', () => ({ CommunityItemsPanel: () => null }))
vi.mock('@/components/CopyrightPanel', () => ({ CopyrightPanel: () => null }))
vi.mock('@/components/EnforcementPanel', () => ({ EnforcementPanel: () => null }))
vi.mock('@/components/GroupMessagesPanel', () => ({ GroupMessagesPanel: () => null }))
vi.mock('@/components/GuildJoinRequestsPanel', () => ({ GuildJoinRequestsPanel: () => null }))
vi.mock('@/components/GuildLeavePanel', () => ({ GuildLeavePanel: () => null }))
vi.mock('@/components/GuildReportsPanel', () => ({ GuildReportsPanel: () => null }))
vi.mock('@/components/GuildRolesPanel', () => ({ GuildRolesPanel: () => null }))
vi.mock('@/components/GuildWaitlistPanel', () => ({ GuildWaitlistPanel: () => null }))
vi.mock('@/components/ModerationLogPanel', () => ({ ModerationLogPanel: () => null }))
vi.mock('@/components/PresencePanel', () => ({ PresencePanel: () => null }))
vi.mock('@/components/rooms/RoomHostPanel', () => ({ RoomHostPanel: () => null }))
vi.mock('@/components/SafeguardingPanel', () => ({ SafeguardingPanel: () => null }))
vi.mock('@/components/SharedDecksPanel', () => ({ SharedDecksPanel: () => null }))
vi.mock('@/components/SocialLimitsPanel', () => ({ SocialLimitsPanel: () => null }))
vi.mock('@/components/StudyBuddiesPanel', () => ({ StudyBuddiesPanel: () => null }))
vi.mock('@/components/SubjectReportPanel', () => ({ SubjectReportPanel: () => null }))
vi.mock('@/components/TutorAttendancePanel', () => ({ TutorAttendancePanel: () => null }))
vi.mock('@/components/TutorCounterPanel', () => ({ TutorCounterPanel: () => null }))
vi.mock('@/components/TutorLifecyclePanel', () => ({ TutorLifecyclePanel: () => null }))
vi.mock('@/components/TutorRequestsPanel', () => ({ TutorRequestsPanel: () => null }))
vi.mock('@/components/TutorSessionsPanel', () => ({ TutorSessionsPanel: () => null }))
vi.mock('@/components/TutorStatementsNote', () => ({ TutorStatementsNote: () => null }))
vi.mock('@/components/TutorsPanel', () => ({ TutorsPanel: () => null }))
import { en as enHub } from '@learning-hub/core/i18n/catalogs/lanes/online-hub'
import { en as enSocial } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { en as enShared } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import OnlinePage from '../../app/online/page'

const INVITES_TITLE = enSocial['l9.invites.title']!
const TRY_AGAIN = enShared['s4.el.shared.loadFailure.tryAgain']!
const GUILD = 'Night Owls'

const identity = { alias: 'Nour', mode: 'devicekey' }
const guild = {
  id: 7,
  name: GUILD,
  tag: 'OWL',
  level: 3,
  totalXp: 1200,
  avatarEmoji: '🦉',
  description: 'Late readers',
}
const guilds = { guilds: [guild] }
const detail = {
  ok: true,
  guild,
  members: [{ id: 1, alias: 'Nour', role: 'leader', xpContributed: 10 }],
}

/** Only the clan roster read varies here; the page's other reads answer with quiet shapes. */
function serve(rosterRead: () => Promise<unknown>) {
  stub.get.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/online/identity')) return { identity }
    if (String(path).startsWith('/api/online/library?')) return { ok: true, items: [] }
    if (String(path).startsWith('/api/social/guilds?')) return rosterRead()
    if (String(path).startsWith('/api/social/guilds')) return guilds
    return {}
  })
  stub.send.mockResolvedValue({})
}

/**
 * The page opens on the rooms tab and no clan is chosen, so the roster read needs the clans tab and
 * a selected clan.
 */
const mount = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <OnlinePage />
    </QueryClientProvider>,
  )
  fireEvent.click(
    await screen.findByRole('tab', { name: new RegExp(enHub['online.hub.tab.guilds'] as string) }),
  )
  fireEvent.click(await screen.findByText(GUILD))
}

afterEach(() => {
  cleanup()
  stub.get.mockReset()
  stub.send.mockReset()
})

describe('/online clan panels on a failed roster read', () => {
  it('says the read failed instead of drawing the person as having no rights', async () => {
    serve(async () => {
      throw new Error('boom')
    })
    await mount()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(INVITES_TITLE)).toBeNull()
  })

  it('offers a retry that re-reads and draws the panels with the role it found', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('boom')
      return detail
    })
    await mount()

    fireEvent.click(await screen.findByRole('button', { name: TRY_AGAIN }))

    expect(await screen.findByText(INVITES_TITLE)).toBeTruthy()
    await waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
  })

  it('draws the panels when the read answers', async () => {
    serve(async () => detail)
    await mount()

    expect(await screen.findByText(INVITES_TITLE)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
