/**
 * The note an AI chat is asked about is read in the caller's workspace (#2421).
 *
 * `POST /api/ai/chat` takes `contextId` from the body and, when `contextType` is `note`, reads that
 * note and puts its title and first 600 characters into the prompt. The id alone selected the note,
 * so a caller could have another workspace's note text sent to the model and read it back in the
 * reply. The read now carries the caller's workspace. The `lesson` context is shared curriculum
 * content with no owner column, so it is not scoped and not part of this test.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-chat-note-scope-')), 'c.db')

const FOREIGN = 'FOREIGN-NOTE-BODY-MARKER'
const OWN = 'INSTALL-NOTE-BODY-MARKER'
const prompts: string[] = []

vi.mock('@/lib/ai', () => {
  class AIUnavailableError extends Error {}
  return {
    AIUnavailableError,
    requireAI: async () => ({
      streamChat: ({ system, messages }: { system: string; messages: { content: string }[] }) => {
        prompts.push([system, ...messages.map((m) => m.content)].join('\n'))
        return (async function* () {
          yield 'ok'
        })()
      },
    }),
  }
})

const WS = 'ws-chat-note-scope'

let chat: typeof import('../src/server/handlers/ai/chat/route')
let db: typeof import('@learning-hub/db')
let owner: TestOwner
let foreignNote: number
let ownNote: number

const ask = (contextId: number) =>
  chat.POST(
    owner.request('/api/ai/chat', {
      method: 'POST',
      json: {
        kind: 'tutor',
        contextType: 'note',
        contextId,
        messages: [{ role: 'user', content: 'What is this note about?' }],
      },
    }),
  )

beforeAll(async () => {
  db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: 'http://localhost:3000' })
  chat = await import('../src/server/handlers/ai/chat/route')
  const handle = db.getDb()
  const note = (workspaceId: string | null, body: string) =>
    (
      handle
        .insert(db.notes)
        .values({ workspaceId, title: 'Note', content: body })
        .returning()
        .all()[0] as { id: number }
    ).id
  foreignNote = note(WS, FOREIGN)
  ownNote = note(null, OWN)
})

describe('a note in another workspace', () => {
  it('is not read into the prompt', async () => {
    const before = prompts.length
    const res = await ask(foreignNote)
    await res.text()
    expect(res.status).toBe(200)
    const sent = prompts.slice(before).join('\n')
    expect(sent).not.toContain(FOREIGN)
  })

  it('is read when it is the caller’s own, which is the control', async () => {
    const before = prompts.length
    const res = await ask(ownNote)
    await res.text()
    expect(res.status).toBe(200)
    const sent = prompts.slice(before).join('\n')
    expect(sent).toContain(OWN)
  })
})
