import { describe, expect, it, vi } from 'vitest'
import { buildJoinFrame, createOpenJoiner, type JoinFrame } from '../src/lib/room-join'

const identity = { userId: 'usr_abc', alias: 'Sam' }
const assertion = { key: 'k', exp: 1, jti: 'j', sig: 's' }

describe('buildJoinFrame', () => {
  it('puts the assertion in the frame when there is one', () => {
    const f = buildJoinFrame(identity, assertion, 5)
    expect(f.assertion).toEqual(assertion)
    expect(f.participant).toEqual({
      id: 'usr_abc',
      alias: 'Sam',
      status: 'studying',
      streak: 1,
      cardsReviewed: 0,
    })
  })
  it('leaves the key out for a null or missing assertion', () => {
    expect('assertion' in buildJoinFrame(identity, null, 5)).toBe(false)
    expect('assertion' in buildJoinFrame(identity, undefined, 5)).toBe(false)
  })
  it('uses the defaults without an identity', () => {
    const f = buildJoinFrame(undefined, undefined, 42)
    expect(f.participant.id).toBe('usr_42')
    expect(f.participant.alias).toBe('Learner')
  })
})

describe('createOpenJoiner', () => {
  it('sends one frame per open, the first with the given assertion', async () => {
    const sent: JoinFrame[] = []
    const fetchAssertion = vi.fn(async () => ({ ...assertion, jti: 'fresh' }))
    const join = createOpenJoiner({ identity, initialAssertion: assertion, fetchAssertion })
    await join((f) => sent.push(f))
    expect(sent).toHaveLength(1)
    expect(sent[0]!.assertion).toEqual(assertion)
    expect(fetchAssertion).not.toHaveBeenCalled()
  })
  it('asks for a fresh assertion on a reconnect', async () => {
    const sent: JoinFrame[] = []
    const fetchAssertion = vi.fn(async () => ({ ...assertion, jti: 'fresh' }))
    const join = createOpenJoiner({ identity, initialAssertion: assertion, fetchAssertion })
    await join((f) => sent.push(f))
    await join((f) => sent.push(f))
    expect(fetchAssertion).toHaveBeenCalledTimes(1)
    expect((sent[1]!.assertion as { jti: string }).jti).toBe('fresh')
  })
  it('joins anonymously when the fresh assertion cannot be fetched', async () => {
    const sent: JoinFrame[] = []
    const join = createOpenJoiner({
      identity,
      initialAssertion: assertion,
      fetchAssertion: async () => {
        throw new Error('offline')
      },
    })
    await join((f) => sent.push(f))
    await join((f) => sent.push(f))
    expect(sent).toHaveLength(2)
    expect('assertion' in sent[1]!).toBe(false)
  })
  it('never reuses the first assertion', async () => {
    const sent: JoinFrame[] = []
    const join = createOpenJoiner({
      identity,
      initialAssertion: assertion,
      fetchAssertion: async () => undefined,
    })
    await join((f) => sent.push(f))
    await join((f) => sent.push(f))
    await join((f) => sent.push(f))
    expect(sent.filter((f) => f.assertion).length).toBe(1)
  })
})
