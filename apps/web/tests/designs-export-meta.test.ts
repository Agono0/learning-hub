/**
 * What an exported design carries and what it must never carry (MKT-306).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEVICE_STATE_KEYS } from '@learning-hub/core/design-systems/export-meta'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'designs-export-meta-')), 'db.sqlite')

const URL_BASE = 'http://localhost/api/designs'

function post(body: unknown): Request {
  return new Request(URL_BASE, {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

async function savedDesign(id: string) {
  const api = await import('@/server/handlers/designs/route')
  const { BUILTIN_DESIGNS } = await import('@learning-hub/core/design-systems')
  const doc = { ...BUILTIN_DESIGNS[1], id, name: `Exported ${id}`, author: 'A person' }
  const created = await api.POST(post({ action: 'create', doc }))
  expect(created.status).toBe(201)
  return { api, doc }
}

describe('the metadata block', () => {
  it('reports the design it came from, and the version the file declares', async () => {
    const { api, doc } = await savedDesign('export-meta-one')
    const res = await api.POST(post({ action: 'export', id: 'export-meta-one' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.metadata).toEqual({
      name: doc.name,
      author: doc.author,
      license: doc.license,
      version: doc.v,
      appVersion: '0.1.0',
    })
  })
})

describe('what must never leave the device', () => {
  it('writes a file with none of the device state keys in it', async () => {
    const { api } = await savedDesign('export-meta-two')
    const body = await (await api.POST(post({ action: 'export', id: 'export-meta-two' }))).json()
    expect(body.deviceState).toEqual([])
    for (const key of DEVICE_STATE_KEYS) {
      expect(body.file.content).not.toContain(`"${key}"`)
    }
  })
})

describe('two exports of one design', () => {
  it('are byte identical', async () => {
    const { api } = await savedDesign('export-meta-three')
    const first = await (await api.POST(post({ action: 'export', id: 'export-meta-three' }))).json()
    const second = await (
      await api.POST(post({ action: 'export', id: 'export-meta-three' }))
    ).json()
    expect(first.identical).toBe(true)
    expect(first.file.content).toBe(second.file.content)
    expect(first.file.filename).toBe('export-meta-three.lhdesign')
  })

  it('answers 404 for a design that is not there', async () => {
    const api = await import('@/server/handlers/designs/route')
    const res = await api.POST(post({ action: 'export', id: 'no-such-design' }))
    expect(res.status).toBe(404)
  })
})
