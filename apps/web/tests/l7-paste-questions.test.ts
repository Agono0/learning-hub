/**
 * Pasting a question list, end to end (QIM-001, spec 14.120).
 *
 * The preview is a client act, so what the server can prove is the second
 * half: a confirmed proposal becomes an ordinary field, editable and
 * reorderable like any other, because the paste is an entry lane and not a
 * field species.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'
import { proposeFieldsFromPaste } from '@learning-hub/core/forms'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-paste-')), 'paste.db')

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  forms: typeof import('@/server/handlers/forms/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  form: typeof import('@/server/handlers/forms/[id]/route')
}

let H: Handlers

beforeAll(async () => {
  // The forms POST checks the caller's seat in the workspace it names (#4237), so the id this lane
  // names needs a row behind it; an id with no row answers 403 and the suite then reads the 404
  // from the fields POST as a missing form.
  seatWorkspace('ws-paste')
  H = {
    forms: await import('@/server/handlers/forms/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    form: await import('@/server/handlers/forms/[id]/route'),
  }
})

const properties = [
  { id: 'p-1', name: 'First', type: 'text', config: {}, position: 'a', deletedAt: null },
  { id: 'p-2', name: 'Second', type: 'text', config: {}, position: 'b', deletedAt: null },
]

async function makeForm() {
  const response = await H.forms.POST(
      Req(
        url('/api/forms'),
        post({
          databaseId: 'db-paste',
          workspaceId: 'ws-paste',
          ownerId: ownerActorId(),
          title: 'Pasted',
          properties,
        }),
      ),
  )
  // Stated, not assumed: a refused create used to hand back no id, and the fields POST below then
  // failed 404 as though the form were missing rather than never made.
  expect(response.status).toBe(201)
  const created = (await response.json()) as { id: string }
  return created.id
}

describe('a confirmed proposal becomes an ordinary field', () => {
  it('adds the pasted labels in order, editable like any other field', async () => {
    const formId = await makeForm()
    const out = proposeFieldsFromPaste('What is your name?\nWhich team?\n', { remaining: 2 })
    expect(out.proposals).toHaveLength(2)

    // The confirm step is the ordinary field save, once per proposal.
    const pool = [...properties]
    for (const proposal of out.proposals) {
      const property = pool.shift()
      const res = await H.fields.POST(
        Req(
          url(`/api/forms/${formId}/fields`),
          post({
            propertyId: property?.id,
            propertyType: property?.type,
            label: proposal.title,
            required: false,
          }),
        ),
      )
      expect([200, 201]).toContain(res.status)
    }

    const body = await (await H.form.GET(Req(url(`/api/forms/${formId}`)))).json()
    const fields = body.fields as { label: string; propertyType: string }[]
    expect(fields.map((f) => f.label)).toEqual(['What is your name?', 'Which team?'])
    // Nothing special marks a pasted field: it is a field.
    expect(fields.every((f) => f.propertyType === 'text')).toBe(true)
  })

  it('proposes nothing when the form has no room, so the confirm adds nothing', async () => {
    const out = proposeFieldsFromPaste('A?\nB?', { remaining: 0 })
    expect(out.proposals).toEqual([])
    expect(out.overflow).toBe(2)
  })
})
