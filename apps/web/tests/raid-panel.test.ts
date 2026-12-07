/**
 * The raid panel: places left, a join button only when there is a place, a full party that says the
 * limit, and an ended raid that shows the result with a member count and no list of who joined.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { RaidPanel, type RaidView } from '../src/components/community/RaidPanel'

const t = createTranslator('en')
const noop = () => {}
const JOIN = t.t('l9.raid.join')
const LEAVE = t.t('l9.raid.leave')

const raid = (over: Partial<RaidView> = {}): RaidView => ({
  id: 'raid_1',
  status: 'waiting',
  limit: 8,
  joined: 0,
  placesLeft: 8,
  open: true,
  youJoined: false,
  target: 100,
  total: 0,
  remaining: 100,
  percent: 0,
  endsAt: null,
  ...over,
})

const render = (props: Partial<React.ComponentProps<typeof RaidPanel>> = {}) =>
  renderToStaticMarkup(
    React.createElement(RaidPanel, {
      raid: raid(),
      result: null,
      refusal: null,
      busy: false,
      onJoin: noop,
      onLeave: noop,
      t,
      ...props,
    }),
  )

describe('raid panel', () => {
  it('states the places left against the limit the rules enforce', () => {
    expect(render({ raid: raid({ joined: 3, placesLeft: 5 }) })).toContain(
      '3 of 8 places taken, 5 left',
    )
  })

  it('offers the join button when there is a place', () => {
    expect(render()).toContain(JOIN)
  })

  it('does not offer the join button on a full party, and names the limit', () => {
    const html = render({ raid: raid({ joined: 8, placesLeft: 0, open: false }) })
    expect(html).not.toContain(JOIN)
    expect(html).toContain('Every place is taken. The limit is 8.')
  })

  it('offers leave only to someone who is in the party', () => {
    expect(render()).not.toContain(LEAVE)
    expect(render({ raid: raid({ joined: 1, placesLeft: 7, youJoined: true }) })).toContain(
      LEAVE,
    )
  })

  it('shows the target bar while the raid is running', () => {
    const html = render({ raid: raid({ total: 40, percent: 40, remaining: 60 }) })
    expect(html).toContain('40 of 100 so far')
    expect(html).toContain('60 to go')
  })

  it('says a raid with no target has no bar rather than showing an empty one as progress', () => {
    const html = render({ raid: raid({ target: 0, percent: null }) })
    expect(html).toContain('no target set')
  })

  it('shows the result once ended, with the count and no list of members', () => {
    const html = render({
      raid: raid({ status: 'victory', joined: 4, placesLeft: 4, open: false }),
      result: {
        total: 120,
        goal: 100,
        met: true,
        membersJoined: 4,
        bonusPercent: 2,
        bonusScope: 'guild_score',
        computedAt: '2026-12-02T05:00:00.000Z',
      },
    })
    expect(html).toContain('120 against a goal of 100')
    expect(html).toContain('The goal was met.')
    expect(html).toContain('4 members joined')
    expect(html).toContain('Bonus: 2% on the group score')
    expect(html).not.toContain(JOIN)
  })

  it('says an unmet goal takes nothing from anyone', () => {
    const html = render({
      raid: raid({ status: 'defeat' }),
      result: {
        total: 30,
        goal: 100,
        met: false,
        membersJoined: 2,
        bonusPercent: 0,
        bonusScope: 'guild_score',
        computedAt: '2026-12-02T05:00:00.000Z',
      },
    })
    expect(html).toContain('The goal was not met. Nothing is taken from anyone for it.')
  })

  it('names why a join was refused', () => {
    expect(render({ refusal: 'already_joined' })).toContain('You are already in this raid.')
    expect(render({ refusal: 'raid_full' })).toContain('The party is full: the limit is 8.')
  })

  it('renders in Arabic when the page is asked for it', () => {
    const arabic = createTranslator('ar')
    const html = render({ t: arabic })
    expect(html).toContain('الغارة')
  })

  it('writes the Arabic member count in the form its number takes', () => {
    const arabic = createTranslator('ar')
    const result = {
      total: 120,
      goal: 100,
      met: true,
      membersJoined: 2,
      bonusPercent: 0,
      bonusScope: 'guild_score' as const,
      computedAt: '2026-12-02T05:00:00.000Z',
    }
    // The count reaches the plural block as a number, so Arabic picks the dual: "انضم عضوين", the
    // Egyptian form the lane speaks.
    const out = stripIsolates(
      render({
        raid: raid({ status: 'victory', joined: 2, placesLeft: 6, open: false }),
        result,
        t: arabic,
      }),
    )
    expect(out).toContain('انضم عضوين')
  })

  it('does not offer leave to a visitor who is not in a party others have joined', () => {
    // Four places taken and open: the visitor can join and is not in it, so only join is offered.
    const html = render({
      raid: raid({ joined: 4, placesLeft: 4, open: true, viewerJoined: false }),
    })
    expect(html).toContain('Join the raid')
    expect(html).not.toContain('Leave the raid')
  })

  it("writes every number on the panel in the reader's numerals", () => {
    // The places line used to be assembled from strings, so the numerals preference moved the
    // target and left the places behind. One formatter moves all of them together.
    const arabicNumerals = createTranslator('ar', undefined, { numerals: 'arab' })
    const out = stripIsolates(
      render({
        raid: raid({ joined: 4, placesLeft: 4, total: 65, remaining: 35 }),
        t: arabicNumerals,
      }),
    )
    expect(out).toContain('٤ من ٨')
    expect(out).toContain('٦٥ من ١٠٠')
    expect(out).toContain('فاضل ٣٥')
    // The markup itself carries Latin digits in class names and a style attribute; the words do not.
    const words = out.replace(/<[^>]*>/g, ' ')
    expect(words).not.toMatch(/[0-9]/)
  })

  it('does not offer leave to a visitor who is not in a party others have joined', () => {
    const html = render({ raid: raid({ joined: 4, placesLeft: 4, open: true, youJoined: false }) })
    expect(html).toContain(JOIN)
    expect(html).not.toContain(LEAVE)
  })

  it('does not offer join to a member of an open party, only leave', () => {
    const html = render({ raid: raid({ joined: 4, placesLeft: 4, open: true, youJoined: true }) })
    expect(html).toContain(LEAVE)
    expect(html).not.toContain(JOIN)
  })

  it('offers neither once the raid has ended', () => {
    const html = render({
      raid: raid({ status: 'defeat', joined: 4, open: false, youJoined: true }),
    })
    expect(html).not.toContain(LEAVE)
    expect(html).not.toContain(JOIN)
  })
})
