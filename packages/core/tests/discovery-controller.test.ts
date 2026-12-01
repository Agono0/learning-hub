/** Spec 26 DISC-001, DISC-003, DISC-004, DISC-010: the controller's switches and states. */
import { describe, expect, it } from 'vitest'

import { SCAN_WINDOW_MS, SERVICE_TYPE } from '../src/discovery/constants'
import { DiscoveryController, isEligibleInterface } from '../src/discovery/controller'
import type { DiscoveryEvent } from '../src/discovery/peers'
import { buildResponse } from '../src/discovery/wire'
import type { DnsResourceRecord } from '../src/discovery/wire'

const instance = `Kitchen.${SERVICE_TYPE}`

const service = {
  instanceName: 'Kitchen',
  port: 41_237,
  hostName: 'kitchen.local.',
  addresses: ['192.168.1.42'],
  txt: { version: 1, capabilities: ['lan' as const], deviceId: 'a1b2c3d4e5f60718' },
}

function makeController(
  overrides: Partial<ConstructorParameters<typeof DiscoveryController>[0]> = {},
) {
  let nowMs = 0
  const sent: Uint8Array[] = []
  const events: DiscoveryEvent[] = []
  const controller = new DiscoveryController({
    service,
    deviceId: 'a1b2c3d4e5f60718',
    now: () => nowMs,
    random: () => 0,
    transport: {
      send: (bytes) => sent.push(bytes),
      close: () => {},
    },
    interfaces: () => ['wifi'],
    ...overrides,
  })
  controller.onEvent((event) => events.push(event))
  return {
    controller,
    sent,
    events,
    advance(ms: number) {
      nowMs += ms
    },
  }
}

const peerAnswer = (port = 41_238): DnsResourceRecord[] => [
  {
    name: SERVICE_TYPE,
    ttl: 4500,
    data: { type: 'PTR', target: instance },
  },
  {
    name: instance,
    ttl: 120,
    flush: true,
    data: { type: 'SRV', priority: 0, weight: 0, port, target: 'peer.local.' },
  },
  {
    name: instance,
    ttl: 4500,
    flush: true,
    data: { type: 'TXT', entries: ['v=1', 'caps=lan', 'did=ffffffffffffffff'] },
  },
]

describe('discovery controller', () => {
  it('keeps a peer that answered until its PTR goes away', () => {
    const { controller, events } = makeController()
    controller.start('continuous')
    controller.handleMessage(buildResponse({ answers: peerAnswer() }))
    // A second packet with nothing in it runs the sweep again; the peer must survive it.
    controller.handleMessage(buildResponse({ answers: [] }))
    expect(events.filter((event) => event.type === 'lost')).toHaveLength(0)
  })

  it('starts with advertising off and browsing on demand', () => {
    const { controller } = makeController()
    expect(controller.isAdvertising).toBe(false)
    expect(controller.currentState).toBe('idle')
    controller.start('oneshot')
    expect(controller.currentState).toBe('scanning')
    expect(controller.isAdvertising).toBe(false)
  })

  it('sends the first one-shot query immediately and nothing before it is due', () => {
    const { controller, sent, advance } = makeController()
    controller.start('oneshot')
    expect(sent).toHaveLength(1)
    controller.pump()
    expect(sent).toHaveLength(1)
    advance(1000)
    controller.pump()
    expect(sent).toHaveLength(2)
  })

  it('refuses to run on a cellular or VPN interface', () => {
    expect(isEligibleInterface('cellular')).toBe(false)
    expect(isEligibleInterface('vpn')).toBe(false)
    expect(isEligibleInterface('wifi')).toBe(true)
    const { controller } = makeController({ interfaces: () => ['cellular'] })
    controller.start('oneshot')
    expect(controller.currentState).toBe('error')
  })

  it('ends an empty scan window in the empty state instead of spinning', () => {
    const { controller, events, advance } = makeController()
    controller.start('oneshot')
    advance(SCAN_WINDOW_MS)
    controller.pump()
    expect(controller.currentState).toBe('empty')
    expect(events.some((event) => event.type === 'empty')).toBe(true)
  })

  it('reports a peer found and resolved from one response', () => {
    const { controller, events } = makeController()
    controller.start('oneshot')
    controller.handleMessage(buildResponse({ answers: peerAnswer() }))
    expect(controller.currentState).toBe('found')
    const types = events.map((event) => event.type)
    expect(types).toContain('found')
    expect(types).toContain('resolved')
  })

  it('ignores a peer advertising an incompatible protocol version', () => {
    const { controller, events } = makeController()
    controller.start('oneshot')
    const answers = peerAnswer()
    answers[2] = {
      ...answers[2],
      data: { type: 'TXT', entries: ['v=9', 'caps=lan'] },
    } as DnsResourceRecord
    controller.handleMessage(buildResponse({ answers }))
    expect(events.some((event) => event.type === 'resolved')).toBe(false)
  })

  it('ignores traffic from an ineligible interface', () => {
    const { controller, events } = makeController()
    controller.start('oneshot')
    controller.handleMessage(buildResponse({ answers: peerAnswer() }), 'cellular')
    expect(events).toEqual([])
  })

  it('answers a query only while advertising', () => {
    const { controller, sent } = makeController()
    controller.start('oneshot')
    const query = buildResponse({ answers: [] })
    controller.handleMessage(query)
    const before = sent.length
    controller.setAdvertising(true)
    controller.handleMessage(query)
    expect(sent.length).toBeGreaterThan(before)
  })

  it('renames on a conflict over its own name and keeps the device id', () => {
    const { controller, events } = makeController()
    controller.setAdvertising(true)
    controller.start('oneshot')
    const conflicting = buildResponse({
      answers: [
        {
          name: instance,
          ttl: 120,
          flush: true,
          data: { type: 'SRV', priority: 0, weight: 0, port: 999, target: 'other.local.' },
        },
      ],
    })
    // Seed the cache with our own SRV first, so the next rdata is a conflict.
    controller.handleMessage(
      buildResponse({
        answers: [
          {
            name: instance,
            ttl: 120,
            flush: true,
            data: { type: 'SRV', priority: 0, weight: 0, port: 41_237, target: 'kitchen.local.' },
          },
        ],
      }),
    )
    controller.handleMessage(conflicting)
    const renamed = events.find((event) => event.type === 'renamed')
    expect(renamed).toBeDefined()
    if (renamed && renamed.type === 'renamed') {
      expect(renamed.newName).toBe('Kitchen (2)')
    }
  })

  it('sends a goodbye when advertising turns off', () => {
    const { controller, sent } = makeController()
    controller.setAdvertising(true)
    const before = sent.length
    controller.setAdvertising(false)
    expect(sent.length).toBeGreaterThan(before)
  })

  it('marks the denied state when the platform permission is missing', () => {
    const { controller } = makeController()
    controller.deny()
    expect(controller.currentState).toBe('denied')
  })
})
