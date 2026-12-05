/**
 * Per-content notification overrides and the collab ledger (spec 09 COL-090, COL-394, COL-395,
 * COL-455): an override wins over the class default, `none` is stored as an answer rather than as a
 * missing row, and every collab event is logged whether it was delivered or dropped, with the class,
 * the target and the reason.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { LearningHubDB, RawSqliteHandle } from '../src/index'
import {
  clearRoute,
  listCollabLog,
  routeAndLogCollabEvent,
  routesFor,
  setRoute,
} from '../src/repos/collab-notification-routes'

const T0 = new Date('2026-12-02T18:00:00.000Z')

function createDb() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  return { sqlite, db: drizzle(sqlite, { schema }) as unknown as LearningHubDB }
}

const target = { kind: 'deck', id: 'deck-42' }

describe('routesFor, setRoute and clearRoute', () => {
  it('stores one override per person and content, replacing the channel on a second set', () => {
    const { db } = createDb()
    setRoute(
      { ownerId: 'u1', contentKind: 'deck', contentKey: 'deck-42', channel: 'none', now: T0 },
      { db },
    )
    expect(routesFor('u1', { db })).toEqual([
      { contentKind: 'deck', contentKey: 'deck-42', channel: 'none' },
    ])
    setRoute(
      { ownerId: 'u1', contentKind: 'deck', contentKey: 'deck-42', channel: 'push', now: T0 },
      { db },
    )
    const routes = routesFor('u1', { db })
    expect(routes).toHaveLength(1)
    expect(routes[0]!.channel).toBe('push')
  })

  it('keeps each person and each kind of content apart', () => {
    const { db } = createDb()
    setRoute(
      { ownerId: 'u1', contentKind: 'deck', contentKey: 'deck-42', channel: 'none', now: T0 },
      { db },
    )
    setRoute(
      { ownerId: 'u1', contentKind: 'page', contentKey: 'page-7', channel: 'in_app', now: T0 },
      { db },
    )
    setRoute(
      { ownerId: 'u2', contentKind: 'deck', contentKey: 'deck-42', channel: 'push', now: T0 },
      { db },
    )
    expect(routesFor('u1', { db })).toHaveLength(2)
    expect(routesFor('u1', { db, contentKind: 'deck' })).toEqual([
      { contentKind: 'deck', contentKey: 'deck-42', channel: 'none' },
    ])
    expect(routesFor('u2', { db })).toEqual([
      { contentKind: 'deck', contentKey: 'deck-42', channel: 'push' },
    ])
  })

  it('removes an override and reports whether a row was there', () => {
    const { db } = createDb()
    setRoute(
      { ownerId: 'u1', contentKind: 'deck', contentKey: 'deck-42', channel: 'none', now: T0 },
      { db },
    )
    expect(clearRoute({ ownerId: 'u1', contentKind: 'deck', contentKey: 'deck-42' }, { db })).toBe(
      true,
    )
    expect(clearRoute({ ownerId: 'u1', contentKind: 'deck', contentKey: 'deck-42' }, { db })).toBe(
      false,
    )
    expect(routesFor('u1', { db })).toEqual([])
  })
})

describe('routeAndLogCollabEvent', () => {
  it('delivers a mention on push by default and logs the class, the target and the reason', () => {
    const { db } = createDb()
    const outcome = routeAndLogCollabEvent(
      {
        eventClass: 'mention',
        target,
        recipientId: 'u1',
        selfCaused: false,
        hasAccess: true,
        title: 'You were mentioned',
        now: T0,
      },
      { db },
    )
    expect(outcome.decision).toEqual({
      deliver: true,
      channel: 'push',
      eventClass: 'mention',
      reason: 'default',
    })
    const log = listCollabLog({ db })
    expect(log).toHaveLength(1)
    expect(log[0]!.eventClass).toBe('mention')
    expect(log[0]!.targetId).toBe('deck-42')
    expect(log[0]!.decision).toBe('deliver')
    expect(log[0]!.reason).toBe('default')
  })

  it('drops a self-caused event and still records why', () => {
    const { db } = createDb()
    routeAndLogCollabEvent(
      {
        eventClass: 'page-update',
        target,
        recipientId: 'u1',
        selfCaused: true,
        hasAccess: true,
        title: 'Page updated',
        now: T0,
      },
      { db },
    )
    const log = listCollabLog({ db })
    expect(log[0]!.decision).toBe('suppress_self-caused')
    expect(log[0]!.reason).toBe('self-caused')
  })

  it('lets a per-content override turn one deck off without touching the class', () => {
    const { db } = createDb()
    setRoute(
      { ownerId: 'u1', contentKind: 'deck', contentKey: 'deck-42', channel: 'none', now: T0 },
      { db },
    )
    const off = routeAndLogCollabEvent(
      {
        eventClass: 'mention',
        target,
        recipientId: 'u1',
        selfCaused: false,
        hasAccess: true,
        title: 'You were mentioned',
        now: T0,
      },
      { db },
    )
    expect(off.decision.deliver).toBe(false)
    expect(off.decision.reason).toBe('override-off')

    const other = routeAndLogCollabEvent(
      {
        eventClass: 'mention',
        target: { kind: 'deck', id: 'deck-99' },
        recipientId: 'u1',
        selfCaused: false,
        hasAccess: true,
        title: 'You were mentioned',
        now: T0,
      },
      { db },
    )
    expect(other.decision.deliver).toBe(true)
    expect(other.decision.channel).toBe('push')
  })

  it('moves a push to in-app during quiet hours rather than dropping it', () => {
    const { db } = createDb()
    const outcome = routeAndLogCollabEvent(
      {
        eventClass: 'reply',
        target,
        recipientId: 'u1',
        selfCaused: false,
        hasAccess: true,
        quietHours: true,
        title: 'New reply',
        now: T0,
      },
      { db },
    )
    expect(outcome.decision.deliver).toBe(true)
    expect(outcome.decision.channel).toBe('in_app')
    expect(outcome.decision.reason).toBe('quiet-hours-to-in-app')
  })

  it('logs a class outside the closed set as unknown instead of inventing a channel for it', () => {
    const { db } = createDb()
    routeAndLogCollabEvent(
      {
        eventClass: 'something-new',
        target,
        recipientId: 'u1',
        selfCaused: false,
        hasAccess: true,
        title: 'New thing',
        now: T0,
      },
      { db },
    )
    const log = listCollabLog({ db })
    expect(log[0]!.eventClass).toBe('unknown')
    expect(log[0]!.decision).toBe('suppress_unknown-class')
    expect(log[0]!.reason).toBe('unknown-class')
  })

  it('lists newest first and filters by class', () => {
    const { db } = createDb()
    const base = {
      target,
      recipientId: 'u1',
      selfCaused: false,
      hasAccess: true,
      title: 'x',
    }
    routeAndLogCollabEvent({ ...base, eventClass: 'mention', now: T0 }, { db })
    routeAndLogCollabEvent({ ...base, eventClass: 'reply', now: T0 }, { db })
    routeAndLogCollabEvent({ ...base, eventClass: 'mention', now: T0 }, { db })
    expect(listCollabLog({ db }).map((row) => row.eventClass)).toEqual([
      'mention',
      'reply',
      'mention',
    ])
    expect(listCollabLog({ db, eventClass: 'mention' })).toHaveLength(2)
  })
})
