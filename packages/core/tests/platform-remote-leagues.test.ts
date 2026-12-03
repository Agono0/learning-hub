import { describe, expect, it } from 'vitest'
import {
  ROSTER_CAPS,
  buildersDoNetworkIo,
  displayName,
  enqueue,
  inviteCreate,
  linkTarget,
  mutationBody,
  rawInviteCrossesWire,
  rosterParserLocation,
  sync,
  truncateRoster,
} from '../src/platform-remote-leagues'

const digest = 'a'.repeat(64)

describe('remote roster rules (PLAT-979)', () => {
  it('takes its caps from core and truncates there (rules 1, 4, acceptance 3)', () => {
    expect(ROSTER_CAPS).toEqual({ mods: 20, roster: 200 })
    expect(
      truncateRoster(
        Array.from({ length: 250 }, (_, i) => i),
        ROSTER_CAPS.roster,
      ),
    ).toHaveLength(200)
    expect(rosterParserLocation()).toBe('core')
  })

  it('cleans names through core (rule 3)', () => {
    expect(displayName('  Ada   Lovelace ')).toBe(displayName('Ada Lovelace'))
  })
})

describe('remote league builders (PLAT-980)', () => {
  it('validates a mutation before it can be queued (rules 1-3, acceptance 1)', () => {
    expect(enqueue({ type: 'join', alias: 'ada' })).toEqual({
      ok: true,
      body: { type: 'join', alias: 'ada' },
    })
    expect(sync({ type: 'rename', alias: 'ada' }).ok).toBe(true)
    expect(mutationBody({ type: 'join' }).ok).toBe(false)
    expect(mutationBody({ type: 'nope' }).ok).toBe(false)
    expect(buildersDoNetworkIo()).toBe(false)
  })

  it('sends an invite digest and never the raw code (rule 4, acceptance 3)', () => {
    expect(inviteCreate(digest, 5, 60_000).ok).toBe(true)
    expect(inviteCreate('not-a-digest', 5, 60_000).ok).toBe(false)
    expect(inviteCreate(digest, 21, 60_000).ok).toBe(false)
    expect(rawInviteCrossesWire()).toBe(false)
  })

  it('keeps a link target together and trims a trailing slash (rule 5)', () => {
    expect(linkTarget('https://hub.example/', 'lg-1')).toEqual({
      serverUrl: 'https://hub.example',
      leagueId: 'lg-1',
    })
  })
})
