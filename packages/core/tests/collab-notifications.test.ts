import { describe, expect, it } from 'vitest'

import {
  COLLAB_EVENT_CLASSES,
  DEFAULT_CHANNEL,
  coalesceBulk,
  routeCollabEvent,
} from '../src/collab-notifications'

const target = { kind: 'deck', id: 'deck-1' }

describe('COL-090 which events may notify', () => {
  it('drops a class outside the closed set and names the reason', () => {
    const decision = routeCollabEvent({
      eventClass: 'made-up',
      target,
      selfCaused: false,
      hasAccess: true,
    })
    expect(decision).toEqual({
      deliver: false,
      channel: 'none',
      eventClass: null,
      reason: 'unknown-class',
    })
  })

  it('drops a class with no target, because nothing can be shown about it', () => {
    expect(
      routeCollabEvent({ eventClass: 'mention', target: null, selfCaused: false, hasAccess: true })
        .reason,
    ).toBe('no-target')
  })

  it('never notifies the person who caused the event', () => {
    expect(
      routeCollabEvent({ eventClass: 'mention', target, selfCaused: true, hasAccess: true }).reason,
    ).toBe('self-caused')
  })

  it('drops an event about content the recipient cannot read', () => {
    expect(
      routeCollabEvent({ eventClass: 'mention', target, selfCaused: false, hasAccess: false })
        .reason,
    ).toBe('no-access')
  })

  it('gives every class in the set a default channel', () => {
    for (const eventClass of COLLAB_EVENT_CLASSES) {
      expect(DEFAULT_CHANNEL[eventClass]).toBeDefined()
    }
  })

  it('delivers a mention on push by default', () => {
    const decision = routeCollabEvent({
      eventClass: 'mention',
      target,
      selfCaused: false,
      hasAccess: true,
    })
    expect(decision).toMatchObject({ deliver: true, channel: 'push', reason: 'default' })
  })

  it('moves a push to in-app during quiet hours rather than dropping it', () => {
    const decision = routeCollabEvent({
      eventClass: 'mention',
      target,
      selfCaused: false,
      hasAccess: true,
      quietHours: true,
    })
    expect(decision).toMatchObject({
      deliver: true,
      channel: 'in_app',
      reason: 'quiet-hours-to-in-app',
    })
  })
})

describe('COL-455 one content down means that content', () => {
  it('lets an override turn one deck off while another deck still notifies', () => {
    const off = routeCollabEvent({
      eventClass: 'mention',
      target,
      selfCaused: false,
      hasAccess: true,
      overrides: [{ contentKey: 'deck-1', channel: 'none' }],
    })
    const on = routeCollabEvent({
      eventClass: 'mention',
      target: { kind: 'deck', id: 'deck-2' },
      selfCaused: false,
      hasAccess: true,
      overrides: [{ contentKey: 'deck-1', channel: 'none' }],
    })
    expect(off).toMatchObject({ deliver: false, reason: 'override-off' })
    expect(on).toMatchObject({ deliver: true, channel: 'push' })
  })

  it('lets an override ask for in-app on a class that defaults to push', () => {
    expect(
      routeCollabEvent({
        eventClass: 'mention',
        target,
        selfCaused: false,
        hasAccess: true,
        overrides: [{ contentKey: 'deck-1', channel: 'in_app' }],
      }),
    ).toMatchObject({ deliver: true, channel: 'in_app', reason: 'override' })
  })
})

describe('COL-090 rule 8 bulk operations', () => {
  it('collapses forty items of one class and target into one row that says forty', () => {
    const merged = coalesceBulk(
      Array.from({ length: 40 }, () => ({
        eventClass: 'deck-update',
        targetId: 'deck-1',
        count: 1,
      })),
    )
    expect(merged).toEqual([{ eventClass: 'deck-update', targetId: 'deck-1', count: 40 }])
  })

  it('keeps two targets apart', () => {
    expect(
      coalesceBulk([
        { eventClass: 'deck-update', targetId: 'deck-1', count: 2 },
        { eventClass: 'deck-update', targetId: 'deck-2', count: 3 },
      ]),
    ).toHaveLength(2)
  })
})
