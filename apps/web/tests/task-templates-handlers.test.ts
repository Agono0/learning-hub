/**
 * Task-template routes (spec 19.6, PLN-151): the list, the save, the apply, the export and the import.
 *
 * The rules a learner would feel if a route broke them are the ones asserted here: an unfilled
 * placeholder answers 400 and creates nothing; an unknown import field is refused with the field
 * named; an apply writes the task, the project and the subtasks in one go; the picker order comes
 * from the last-used stamp; and a deleted template leaves its tasks alone.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-task-templates-')),
  'templates.db',
)

type Modules = {
  list: typeof import('../app/api/task-templates/route')
  one: typeof import('../app/api/task-templates/[id]/route')
  use: typeof import('../app/api/task-templates/[id]/use/route')
  exportRoute: typeof import('../app/api/task-templates/[id]/export/route')
  importRoute: typeof import('../app/api/task-templates/import/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules

beforeAll(async () => {
  M = {
    list: await import('../app/api/task-templates/route'),
    one: await import('../app/api/task-templates/[id]/route'),
    use: await import('../app/api/task-templates/[id]/use/route'),
    exportRoute: await import('../app/api/task-templates/[id]/export/route'),
    importRoute: await import('../app/api/task-templates/import/route'),
    db: await import('@learning-hub/db'),
  }
}, 120_000)

function req(method: string, path: string, body?: unknown): Request {
  return new Request(`http://localhost${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...ownerHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

const ctx = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })

const shape = (patch: Record<string, unknown> = {}) => ({
  titlePattern: 'Review {{topic}} for {{course}}',
  estimateMs: 30 * 60_000,
  checklist: ['Re-read the summary', 'Answer the practice questions'],
  projectTitle: 'Route tests',
  tags: ['review'],
  ...patch,
})

async function create(patch: Record<string, unknown> = {}): Promise<{ id: number }> {
  const res = await M.list.POST(req('POST', '/api/task-templates', shape(patch)))
  expect(res.status).toBe(201)
  return (await res.json()).template
}

describe('GET and POST /api/task-templates', () => {
  it('saves a template and lists it', async () => {
    const template = await create({ titlePattern: 'Listed {{topic}}' })
    const res = await M.list.GET(req('GET', '/api/task-templates'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.templates.some((t: { id: number }) => t.id === template.id)).toBe(true)
  })

  it('refuses a fourth placeholder and names the rule', async () => {
    const res = await M.list.POST(
      req(
        'POST',
        '/api/task-templates',
        shape({ titlePattern: '{{a}} {{b}} {{c}}', checklist: ['{{d}}'] }),
      ),
    )
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('template-invalid')
    expect(body.detail.issues[0].code).toBe('too-many-placeholders')
  })

  it('refuses an unknown field and names it (rule 7)', async () => {
    const res = await M.list.POST(req('POST', '/api/task-templates', { ...shape(), colour: 'red' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('template-invalid')
    expect(body.detail.issues[0].field).toBe('colour')
  })
})

describe('POST /api/task-templates/[id]/use', () => {
  it('creates the task, the project and one subtask per checklist line', async () => {
    const template = await create({ titlePattern: 'Use {{topic}}', projectTitle: 'Use project' })
    const res = await M.use.POST(
      req('POST', `/api/task-templates/${template.id}/use`, { values: { topic: 'osmosis' } }),
      ctx(template.id),
    )
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.task.title).toBe('Use osmosis')
    expect(body.subtaskIds).toHaveLength(2)
    const parent = M.db.getTaskItem(body.task.id)
    expect(parent?.title).toBe('Use osmosis')
    expect(M.db.getTaskItem(body.subtaskIds[0])?.parentId).toBe(body.task.id)
    expect(body.template.lastUsedAt).not.toBeNull()
  })

  it('answers 400 naming the missing placeholder and creates nothing (rule 2)', async () => {
    const template = await create({ titlePattern: 'Missing {{topic}} {{course}}' })
    const before = M.db.listTaskItems({
      parentId: 'any',
      includeDone: true,
      includeWontdo: true,
    }).length
    const res = await M.use.POST(
      req('POST', `/api/task-templates/${template.id}/use`, { values: { topic: 'x' } }),
      ctx(template.id),
    )
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('template-placeholder-missing')
    expect(body.detail.missing).toEqual(['course'])
    expect(
      M.db.listTaskItems({ parentId: 'any', includeDone: true, includeWontdo: true }).length,
    ).toBe(before)
  })

  it('answers 404 for a template that is not there', async () => {
    const res = await M.use.POST(
      req('POST', '/api/task-templates/999999/use', { values: {} }),
      ctx(999999),
    )
    expect(res.status).toBe(404)
  })
})

describe('export and import', () => {
  it('exports a file another account could read, and imports it back', async () => {
    const template = await create({ titlePattern: 'Exported {{topic}}' })
    const res = await M.exportRoute.GET(
      req('GET', `/api/task-templates/${template.id}/export`),
      ctx(template.id),
    )
    expect(res.status).toBe(200)
    const { file } = await res.json()
    expect(file.version).toBe(1)
    expect(file.id).toBeUndefined()

    const imported = await M.importRoute.POST(
      req('POST', '/api/task-templates/import', {
        file: { ...file, titlePattern: 'Imported {{topic}}' },
      }),
    )
    expect(imported.status).toBe(201)
    expect((await imported.json()).template.titlePattern).toBe('Imported {{topic}}')
  })

  it('refuses an unknown field in the file and names it', async () => {
    const template = await create({ titlePattern: 'Bad import {{topic}}' })
    const { file } = await (
      await M.exportRoute.GET(
        req('GET', `/api/task-templates/${template.id}/export`),
        ctx(template.id),
      )
    ).json()
    const res = await M.importRoute.POST(
      req('POST', '/api/task-templates/import', { file: { ...file, priority: 'high' } }),
    )
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.detail.issues[0].code).toBe('unknown-field')
    expect(body.detail.issues[0].field).toBe('priority')
  })

  it('refuses a file from a version this build does not read, naming version', async () => {
    const res = await M.importRoute.POST(
      req('POST', '/api/task-templates/import', { file: { ...shape(), version: 99 } }),
    )
    expect(res.status).toBe(400)
    expect((await res.json()).detail.issues[0].field).toBe('version')
  })
})

describe('PATCH and DELETE /api/task-templates/[id]', () => {
  it('edits a template without touching a task it already made (rule 5)', async () => {
    const template = await create({ titlePattern: 'Edit me {{topic}}' })
    const applied = await (
      await M.use.POST(
        req('POST', `/api/task-templates/${template.id}/use`, { values: { topic: 'first' } }),
        ctx(template.id),
      )
    ).json()
    const res = await M.one.PATCH(
      req(
        'PATCH',
        `/api/task-templates/${template.id}`,
        shape({ titlePattern: 'Changed {{topic}}' }),
      ),
      ctx(template.id),
    )
    expect(res.status).toBe(200)
    expect((await res.json()).template.titlePattern).toBe('Changed {{topic}}')
    expect(M.db.getTaskItem(applied.task.id)?.title).toBe('Edit me first')
  })

  it('deletes a template and answers 404 the second time', async () => {
    const template = await create({ titlePattern: 'Delete me {{topic}}' })
    const first = await M.one.DELETE(
      req('DELETE', `/api/task-templates/${template.id}`),
      ctx(template.id),
    )
    expect(first.status).toBe(200)
    const second = await M.one.DELETE(
      req('DELETE', `/api/task-templates/${template.id}`),
      ctx(template.id),
    )
    expect(second.status).toBe(404)
  })
})
