import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  assertionFresh,
  attachmentCarriesParticipantId,
  derivesParticipantFromMessage,
  messageWithinCap,
  roomFull,
  STUDY_ROOM_MAX_MESSAGE_CHARS,
  STUDY_ROOM_MAX_PARTICIPANTS,
  trustsJoinPayloadIdentity,
} from '../src/platform-study-room'
import { JOIN_ASSERTION_MAX_TTL_MS } from '../src/identity-crypto'

const workerValidation = readFileSync(
  new URL('../../../apps/worker/src/validation.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1007 StudyRoom Durable Object contract', () => {
  it('acceptance 1: a join with an expired assertion is refused', () => {
    const issuedAt = 1_000_000
    expect(assertionFresh(issuedAt + 1000, issuedAt)).toBe(true)
    expect(assertionFresh(issuedAt + JOIN_ASSERTION_MAX_TTL_MS, issuedAt)).toBe(true)
    expect(assertionFresh(issuedAt + JOIN_ASSERTION_MAX_TTL_MS + 1, issuedAt)).toBe(false)
  })

  it('acceptance 2: the 51st participant is refused', () => {
    expect(roomFull(49)).toBe(false)
    expect(roomFull(50)).toBe(true)
  })

  it('rule 3: messages over the shared cap are refused', () => {
    expect(messageWithinCap('a'.repeat(STUDY_ROOM_MAX_MESSAGE_CHARS))).toBe(true)
    expect(messageWithinCap('a'.repeat(STUDY_ROOM_MAX_MESSAGE_CHARS + 1))).toBe(false)
  })

  it('rule 3: the caps match the shared worker validation module', () => {
    expect(workerValidation).toContain(`ROOM_MAX_PARTICIPANTS = ${STUDY_ROOM_MAX_PARTICIPANTS}`)
    expect(workerValidation).toContain(`WS_MAX_MESSAGE_CHARS = ${STUDY_ROOM_MAX_MESSAGE_CHARS}`)
  })

  it('rules 2 and 5: the users row wins, and the attachment carries the id', () => {
    expect(trustsJoinPayloadIdentity()).toBe(false)
    expect(attachmentCarriesParticipantId()).toBe(true)
    expect(derivesParticipantFromMessage()).toBe(false)
  })
})
