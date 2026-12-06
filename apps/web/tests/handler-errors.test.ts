import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { redactText } from '@learning-hub/core/permissions/redact'
import { REDACTED } from '@learning-hub/core'
import { errorJson, safeMessage } from '../src/server/handlers/errors'

const here = dirname(fileURLToPath(import.meta.url))
const HANDLERS = resolve(here, '../src/server/handlers')

describe('handler error envelopes (PRM-078)', () => {
  it('redacts a secret in the message', async () => {
    const res = errorJson({ error: 'Failed for ?token=abc123&page=2' }, 500)
    const body = (await res.json()) as { error: string }
    expect(body.error).not.toContain('abc123')
    expect(body.error).toContain('page=2')
    expect(res.status).toBe(500)
  })

  it('redacts a nested detail object', async () => {
    const res = errorJson({ error: 'bad', code: 'invalid', detail: { api_key: 'k', ok: 1 } })
    const body = (await res.json()) as { detail: Record<string, unknown> }
    expect(body.detail.api_key).toBe(REDACTED)
    expect(body.detail.ok).toBe(1)
  })

  it('redacts a bearer token in an error message', () => {
    expect(safeMessage(new Error('rejected: Bearer sk-live-9'))).not.toContain('sk-live-9')
    expect(redactText('password: hunter2')).not.toContain('hunter2')
  })

  it('no handler echoes a raw error message', () => {
    const offenders: string[] = []
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walk(p)
        else if (/route\.ts$|_shared\.ts$/.test(name)) {
          const text = readFileSync(p, 'utf8')
          if (/error:\s*(err|e|error)\.message/.test(text)) offenders.push(p)
        }
      }
    }
    walk(HANDLERS)
    expect(offenders).toEqual([])
  })
})
