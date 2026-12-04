import { describe, expect, it } from 'vitest'
import {
  createIntakeGate,
  inspectDeepLink,
  inspectOutgoingShare,
  inspectSharedPayload,
  linkBlockedBy,
  listLinkActions,
} from '../src/platform-links'

describe('deep links', () => {
  it('lists every action with an example the builder produced', () => {
    const actions = listLinkActions()
    expect(actions.length).toBeGreaterThan(0)
    for (const action of actions) {
      expect(action.example.startsWith('learninghub://')).toBe(true)
      expect(action.path.startsWith('/')).toBe(true)
    }
  })

  it('round-trips a built link back to the route it names', () => {
    const focus = listLinkActions().find((a) => a.action === 'focus')
    expect(focus).toBeDefined()
    const inspected = inspectDeepLink(focus!.example)
    expect(inspected.ok).toBe(true)
    expect(inspected.route).toBe(focus!.path)
  })

  it('refuses a foreign scheme and a link carrying a secret', () => {
    expect(inspectDeepLink('https://example.com/x')).toMatchObject({
      ok: false,
      reason: 'wrong_scheme',
    })
    const secret = inspectDeepLink('learninghub://focus?token=abc')
    expect(secret.ok).toBe(false)
    expect(secret.reason).toBe('secret_parameter')
  })

  it('names why a link cannot run yet', () => {
    expect(
      linkBlockedBy({ locked: true, onboarding: false, signedIn: true, updating: false }, false),
    ).toBe('locked')
    expect(
      linkBlockedBy({ locked: false, onboarding: false, signedIn: false, updating: false }, true),
    ).toBe('signed_out')
    expect(
      linkBlockedBy({ locked: false, onboarding: false, signedIn: true, updating: false }, false),
    ).toBeNull()
  })
})

describe('shares', () => {
  it('accepts a small PDF and refuses a type it does not take', () => {
    const accepted = inspectSharedPayload({
      kind: 'file',
      mime: 'application/pdf',
      sizeBytes: 2048,
    })
    expect(accepted.decision).toMatchObject({ accept: true, kind: 'file' })
    const wrong = inspectSharedPayload({ kind: 'file', mime: 'video/mp4', sizeBytes: 2048 })
    expect(wrong.decision).toMatchObject({ accept: false, reason: 'unsupported_type' })
  })

  it('refuses an oversized share and names the limit it broke', () => {
    const tooBig = inspectSharedPayload({
      kind: 'image',
      mime: 'image/png',
      sizeBytes: 25 * 1024 * 1024,
    })
    const decision = tooBig.decision
    if (decision.accept) throw new Error('an oversized share was accepted')
    expect(decision.reason).toBe('too_large')
    expect(decision.limitBytes).toBe(20 * 1024 * 1024)
  })

  it('shows which keys the capture flow drops before a share goes out', () => {
    const inspected = inspectSharedPayload({
      kind: 'text',
      sizeBytes: 128,
      sample: { title: 'Lesson', deviceId: 'abc', content: 'body' },
    })
    expect(inspected.preview?.kept).toContain('title')
    expect(inspected.preview?.dropped).toContain('deviceId')
    expect(JSON.stringify(inspected.stripped)).not.toContain('abc')
  })

  it('refuses an outgoing clipboard share past its smaller limit', () => {
    expect(inspectOutgoingShare({ sizeBytes: 100 * 1024, clipboard: true }).send).toBe(false)
    expect(inspectOutgoingShare({ sizeBytes: 1024, clipboard: true }).send).toBe(true)
  })
})

describe('intake gate', () => {
  it('drops a source over the per-second budget and counts the drops', () => {
    const gate = createIntakeGate()
    let allowed = 0
    for (let i = 0; i < gate.limitPerSecond + 2; i++) {
      if (gate.allow(1_000, 'client-a')) allowed += 1
    }
    expect(allowed).toBe(gate.limitPerSecond)
    expect(gate.dropped()).toBe(2)
    expect(gate.allow(5_000, 'client-a')).toBe(true)
  })

  it('holds one link while the app is locked and releases it after unlock', () => {
    const gate = createIntakeGate()
    gate.hold('learninghub://review', false, 1_000)
    expect(gate.isHolding(1_500)).toBe(true)
    expect(
      gate.release({ locked: true, onboarding: false, signedIn: true, updating: false }, 2_000),
    ).toBeNull()
    expect(
      gate.release({ locked: false, onboarding: false, signedIn: true, updating: false }, 3_000),
    ).toBe('learninghub://review')
    expect(gate.isHolding(3_100)).toBe(false)
  })
})
