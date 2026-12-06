/**
 * One owner for the connection state: `lib/reachability.ts` keeps its three public names and its
 * transport-event input, and takes the state itself from `platform/connectivity.ts`, the module the
 * spec names as the owner (ODN-001, ODN-002).
 *
 * The delegation is only worth doing if it changes nothing a reader sees, so the proof is the table
 * below: three states against four events, all twelve answered with the value the store answered
 * before. If a mapping moves, this fails and someone has to say why the visible state changed.
 *
 * The pill text is pinned in the same way, because "behaviour-preserving" includes the words.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  bannerMessage,
  isDegraded,
  nextReachability,
  type Reachability,
  type ReachabilityEvent,
} from '@/lib/reachability'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** The pill's words, resolved the way the component resolves them. */
function said(state: Reachability, pending: number, locale = 'en') {
  const line = bannerMessage(state, pending)
  if (!line) return null
  const { t } = createTranslator(locale)
  return line.count === undefined ? t(line.key) : t(line.key, { count: line.count })
}

/** The rule the store carried before it delegated: state, event, and what the reader got. */
const TABLE: [Reachability, ReachabilityEvent, Reachability][] = [
  // No interface, no evidence: the browser's flag wins over a stale success.
  ['online', { type: 'browser-offline' }, 'offline'],
  ['unreachable', { type: 'browser-offline' }, 'offline'],
  ['offline', { type: 'browser-offline' }, 'offline'],
  // Coming back online proves an interface, not a server.
  ['online', { type: 'browser-online' }, 'online'],
  ['unreachable', { type: 'browser-online' }, 'unreachable'],
  ['offline', { type: 'browser-online' }, 'unreachable'],
  // A request that got no answer is the only fact about the server.
  ['online', { type: 'request-unreachable' }, 'unreachable'],
  ['unreachable', { type: 'request-unreachable' }, 'unreachable'],
  ['offline', { type: 'request-unreachable' }, 'unreachable'],
  // Any answer at all proves the server is there.
  ['online', { type: 'request-succeeded' }, 'online'],
  ['unreachable', { type: 'request-succeeded' }, 'online'],
  ['offline', { type: 'request-succeeded' }, 'online'],
]

describe("the connection state is the connectivity module's", () => {
  it('answers all twelve state-and-event pairs exactly as the store did', () => {
    for (const [from, event, to] of TABLE) {
      expect(nextReachability(from, event), `${from} + ${event.type}`).toBe(to)
    }
  })

  it('gives the same answer twice, so a re-render is not a new state', () => {
    for (const [from, event, to] of TABLE) {
      expect(nextReachability(from, event)).toBe(to)
      expect(nextReachability(from, event)).toBe(to)
    }
  })
})

describe('the pill says the same thing it said before', () => {
  it('keeps the three states reading differently, and online quiet', () => {
    expect(bannerMessage('online', 0)).toBeNull()
    expect(said('offline', 0)).toBe(
      'You are offline. Page saves are kept and sent when the connection comes back. Anything else fails until it does.',
    )
    expect(said('unreachable', 0)).toBe(
      'Cannot reach the server. Page saves are kept until it answers. Anything else fails until it does.',
    )
  })

  it('counts the waiting writes, singular and plural', () => {
    expect(said('offline', 1)).toContain('1 change is waiting')
    expect(said('offline', 2)).toContain('2 changes are waiting')
    expect(said('unreachable', 2)).toContain('2 changes are waiting')
    expect(said('online', 2)).toBe('Sending 2 waiting changes…')
    expect(said('online', 1)).toBe('Sending 1 waiting change…')
  })

  it('treats anything that is not online as degraded', () => {
    expect(isDegraded('online')).toBe(false)
    expect(isDegraded('offline')).toBe(true)
    expect(isDegraded('unreachable')).toBe(true)
  })
})

describe('the rule lives in one place', () => {
  const source = readFileSync(join(WEB, 'src/lib/reachability.ts'), 'utf8')

  it('takes its state from the connectivity module', () => {
    expect(source).toContain("from '../platform/connectivity'")
    expect(source).toContain('observeConnection(')
  })

  it('keeps no decision table of its own', () => {
    const start = source.indexOf('export function nextReachability')
    const end = source.indexOf('export function isDegraded')
    expect(start).toBeGreaterThan(-1)
    expect(end).toBeGreaterThan(start)
    const body = source.slice(start, end)
    for (const literal of ["return 'online'", "return 'offline'", "return 'unreachable'"]) {
      expect(body, literal).not.toContain(literal)
    }
    expect(body).not.toContain("case 'browser-")
    expect(body).not.toContain("case 'request-")
  })
})
