/**
 * Filling a template's placeholders through the API (DSG-401).
 *
 * The preview path: a placeholder inside code is never filled, one with no value stays visible and is
 * reported so the preview can flag it, a prompted value is trimmed, capped and escaped as text, and
 * the pass is single so a value containing `{{` is never re-expanded.
 */
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'templates-fill-')), 'db.sqlite')

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  templates: typeof import('@/server/handlers/templates/route')
}
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    templates: await import('@/server/handlers/templates/route'),
  }
})

async function scope() {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Fill' }))
  ).json()
  return `workspaceId=${workspace.id}`
}

async function fill(body: string, values?: Record<string, string>, escape?: boolean) {
  const res = await H.templates.POST(
    req(`templates?${await scope()}`, 'POST', { action: 'fill', body, values, escape }),
  )
  expect(res.status).toBe(200)
  return (await res.json()).fill as { body: string; unknown: string[]; filled: string[] }
}

it('fills a known placeholder and escapes the value as text', async () => {
  const out = await fill('Topic: {{topic}}', { topic: '<b>Mitosis</b>' })
  expect(out.body).toBe('Topic: &lt;b&gt;Mitosis&lt;/b&gt;')
  expect(out.filled).toEqual(['topic'])
  expect(out.unknown).toEqual([])
})

it('fills prose but leaves a placeholder inside code alone', async () => {
  // Both sides asserted, so the test cannot pass by filling nothing.
  const body = '{{topic}} in prose, `{{topic}}` inline, and\n\n```\n{{topic}}\n```\n'
  const out = await fill(body, { topic: 'Mitosis' })
  expect(out.body).toContain('Mitosis in prose')
  expect(out.body).toContain('`{{topic}}`')
  expect(out.body).toContain('```\n{{topic}}\n```')
})

it('reports a placeholder with no value and leaves it visible', async () => {
  const out = await fill('{{topic}} and {{week}}', { topic: 'Mitosis' })
  expect(out.body).toBe('Mitosis and {{week}}')
  expect(out.unknown).toEqual(['week'])
})

it('trims a prompted value and caps it at 200 characters', async () => {
  const long = `  ${'x'.repeat(250)}  `
  const out = await fill('{{note}}', { note: long })
  expect(out.body).toBe('x'.repeat(200))
})

it('fills in a single pass, so a value containing a token is not re-expanded', async () => {
  const out = await fill('{{a}}', { a: '{{b}}', b: 'no' })
  expect(out.body).toBe('{{b}}')
})

it('returns the raw value when escaping is off', async () => {
  const out = await fill('{{topic}}', { topic: '<b>x</b>' }, false)
  expect(out.body).toBe('<b>x</b>')
})
