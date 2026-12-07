/**
 * The claim limit is keyed on the code being guessed and on the caller's address (#5865).
 *
 * Keyed on the address alone it was one shared bucket: every client behind a proxy, and every client of the
 * shipped local server where all requests are 127.0.0.1, spent the same eight failures. One device guessing
 * codes then locked every other device out of pairing, including the one claiming its own code. These cases
 * hold the two keys apart: the code's budget is spent only by guesses at that code, and the address keeps a
 * higher ceiling as a flood backstop.
 */
import { describe, expect, it } from 'vitest'
import { generatePairingCode } from '@learning-hub/core/device-discovery'
import { createPairingMediator } from '../src/routes/pairing'

const T = Date.parse('2026-12-07T10:00:00.000Z')
const FP = 'fp-aaaaaaaaaaaaaaaa'

const device = (deviceId: string) => ({
  deviceId,
  name: 'Phone',
  platform: 'android' as const,
  appVersion: '1.4.0',
  protocolVersion: 1,
  minProtocolVersion: 1,
  capabilities: [],
})

const mediator = () => createPairingMediator({ now: () => T })

describe('pairing claim limit', () => {
  it('a storm on other codes does not lock a legitimate claim out of pairing', async () => {
    const m = mediator()
    const opened = await m.create('127.0.0.1', {
      device: device('device-initiator-1'),
      fingerprint: FP,
    })
    // Twenty wrong codes from the same address: more than the code default of eight, well under the
    // address backstop, and none of them the code the other device is about to type.
    for (let i = 0; i < 20; i += 1) {
      await expect(
        m.claim('127.0.0.1', {
          code: generatePairingCode(),
          device: device(`device-guess-${i}`),
          fingerprint: FP,
        }),
      ).rejects.toMatchObject({ status: 404 })
    }
    const claimed = await m.claim('127.0.0.1', {
      code: opened.code,
      device: device('device-claimer-1'),
      fingerprint: FP,
    })
    expect(claimed.sessionId).toBe(opened.sessionId)
  })

  it('one code cannot be guessed past the default ceiling, even from different addresses', async () => {
    const m = mediator()
    const target = generatePairingCode()
    for (let i = 0; i < 8; i += 1) {
      await expect(
        m.claim(`10.0.0.${i}`, {
          code: target,
          device: device(`device-guess-${i}`),
          fingerprint: FP,
        }),
      ).rejects.toMatchObject({ status: 404 })
    }
    await expect(
      m.claim('10.0.0.99', {
        code: target,
        device: device('device-guess-99'),
        fingerprint: FP,
      }),
    ).rejects.toMatchObject({ status: 429 })
  })

  it('the address keeps a flood backstop, so one caller cannot guess without limit', async () => {
    const m = mediator()
    for (let i = 0; i < 40; i += 1) {
      await expect(
        m.claim('127.0.0.1', {
          code: generatePairingCode(),
          device: device(`device-flood-${i}`),
          fingerprint: FP,
        }),
      ).rejects.toMatchObject({ status: 404 })
    }
    await expect(
      m.claim('127.0.0.1', {
        code: generatePairingCode(),
        device: device('device-flood-last'),
        fingerprint: FP,
      }),
    ).rejects.toMatchObject({ status: 429 })
  })

  it('a claim that names the live code is admitted even after the address backstop is spent', async () => {
    const m = mediator()
    const opened = await m.create('127.0.0.1', {
      device: device('device-initiator-1'),
      fingerprint: FP,
    })
    for (let i = 0; i < 40; i += 1) {
      await expect(
        m.claim('127.0.0.1', {
          code: generatePairingCode(),
          device: device(`device-flood-${i}`),
          fingerprint: FP,
        }),
      ).rejects.toMatchObject({ status: 404 })
    }
    // The address's budget is spent, so another guess is refused...
    await expect(
      m.claim('127.0.0.1', {
        code: generatePairingCode(),
        device: device('device-flood-last'),
        fingerprint: FP,
      }),
    ).rejects.toMatchObject({ status: 429 })
    // ...and the device holding the code still pairs: the budget stops guessing, not the code.
    const claimed = await m.claim('127.0.0.1', {
      code: opened.code,
      device: device('device-claimer-1'),
      fingerprint: FP,
    })
    expect(claimed.sessionId).toBe(opened.sessionId)
  })
})
