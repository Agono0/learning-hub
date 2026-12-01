/** POST /api/audio/tmr/cues { action: 'record_sleep_session' } (spec 46.03 MTC-306). CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tmr-session-')), 'api.db')

let post: typeof import('@/server/handlers/audio/tmr/cues/route').POST
let sessions: () => { sessionMode: string; cardsReviewed: number; durationSeconds: number }[]

beforeAll(async () => {
  post = (await import('@/server/handlers/audio/tmr/cues/route')).POST
  const db = await import('@learning-hub/db')
  sessions = () => db.listCircadianAudioSessions(50)
})

const URL_ = 'http://localhost/api/audio/tmr/cues'
const send = (body: unknown, headers: Record<string, string> = {}) =>
  post(
    new Request(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  )
const night = { action: 'record_sleep_session', cuesPlayed: 42, durationSeconds: 7 * 3600 }

describe('record_sleep_session', () => {
  it('writes one sleep_tmr row for the owner', async () => {
    const res = await send(night, ownerHeaders())
    expect(res.status).toBe(201)
    expect(sessions()).toEqual([
      expect.objectContaining({
        sessionMode: 'sleep_tmr',
        cardsReviewed: 42,
        durationSeconds: 25200,
      }),
    ])
  })

  it('answers 401 with no credential, even for an invalid body, and writes nothing', async () => {
    const before = sessions().length
    expect((await send(night)).status).toBe(401)
    expect((await send({ action: 'record_sleep_session', cuesPlayed: -1 })).status).toBe(401)
    expect(sessions().length).toBe(before)
  })

  it('refuses a night over 16 hours or a fractional count with 400', async () => {
    const before = sessions().length
    expect((await send({ ...night, durationSeconds: 17 * 3600 }, ownerHeaders())).status).toBe(400)
    expect((await send({ ...night, cuesPlayed: 1.5 }, ownerHeaders())).status).toBe(400)
    expect(sessions().length).toBe(before)
  })

  it('refuses a cross-site write that carries the owner cookie', async () => {
    const res = await send(night, { ...ownerHeaders(), 'sec-fetch-site': 'cross-site' })
    expect(res.status).toBe(403)
  })
})
