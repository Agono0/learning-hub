/**
 * A refused import says which class of failure it was and what to do next (MKT-305).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'designs-import-')), 'db.sqlite')

const URL_BASE = 'http://localhost/api/designs'

function post(body: unknown): Request {
  return new Request(URL_BASE, {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const t = createTranslator('en').t

describe('import failures', () => {
  it('names a share string it cannot decode, and the step that follows', async () => {
    const api = await import('@/server/handlers/designs/route')
    const res = await api.POST(post({ action: 'import', doc: 'lhd1.not-a-real-payload' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.failure.errorClass).toBe('unreadable')
    expect(body.failure.nextStepKey).toBe('design.import.nextStep.unreadable')
    expect(t(body.failure.nextStepKey)).not.toBe(body.failure.nextStepKey)
  })

  it('names the field that does not fit, and the step that follows', async () => {
    const api = await import('@/server/handlers/designs/route')
    const { BUILTIN_DESIGNS } = await import('@learning-hub/core/design-systems')
    const doc = { ...BUILTIN_DESIGNS[1], id: 'import-schema', notAField: 'nope' }
    const res = await api.POST(post({ action: 'import', doc }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.failure.errorClass).toBe('schema')
    expect(body.failure.path).toBeTruthy()
    expect(t(body.failure.nextStepKey)).not.toBe(body.failure.nextStepKey)
  })
})
