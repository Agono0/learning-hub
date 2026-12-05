import { describe, expect, it } from 'vitest'
import {
  PUBLIC_SURFACES,
  beginDeletion,
  cancelDeletion,
  completeDeletion,
  memberNotice,
  publicResponse,
  respondentContactAllowed,
  type SurfaceRecord,
} from '../src/workspace/public-face'

const now = 1_766_000_000_000
const records: SurfaceRecord[] = [
  { surface: 'site', wasPublic: true, state: 'serving' },
  { surface: 'form', wasPublic: true, state: 'serving' },
  { surface: 'join-link', wasPublic: false, state: 'not-found' },
  { surface: 'export-link', wasPublic: true, state: 'serving' },
]

describe('deletion stops the public face at step one (DPF-001)', () => {
  it('stops every surface at once and records what each one was', () => {
    const start = beginDeletion(records)
    expect(start.records.every((r) => r.state === 'not-found')).toBe(true)
    expect(start.records.map((r) => r.wasPublic)).toEqual([true, true, false, true])
    expect(start.inFlightRefused).toBe(true)
    expect(start.confirmLine).toContain('immediately')
    expect(PUBLIC_SURFACES).toHaveLength(4)
  })

  it('restores exactly the prior visibility on a cancel', () => {
    const restored = cancelDeletion(beginDeletion(records))
    expect(restored).toEqual(records)
  })

  it('serves not-found forever after the grace period, including export links', () => {
    const done = completeDeletion(records)
    expect(done.every((r) => r.state === 'not-found')).toBe(true)
    expect(done.map((r) => r.surface)).toContain('export-link')
  })

  it('answers a public request with the ordinary not-found, never a deletion page', () => {
    const r = publicResponse()
    expect(r.status).toBe(404)
    expect(r.body.toLowerCase()).not.toContain('delet')
  })
})

describe('nobody is told through the public surface (DPF-002)', () => {
  it('names the state and the dates to members, once', () => {
    const n = memberNotice({
      graceEndsAtMs: now + 30 * 86_400_000,
      restoreUntilMs: now + 7 * 86_400_000,
    })
    expect(n.body).toMatch(/restored until \d{4}-\d{2}-\d{2}/)
    expect(n.body).toMatch(/completes on \d{4}-\d{2}-\d{2}/)
    expect(n.oncePerState).toBe(true)
    expect(n.body.toLowerCase()).not.toContain('because')
  })

  it('never contacts a respondent', () => {
    expect(respondentContactAllowed()).toBe(false)
  })
})
