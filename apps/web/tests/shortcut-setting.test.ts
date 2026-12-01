/**
 * The Single key shortcuts setting (spec 04 PGS-305 rule 1): it is on by default, a patch can turn it
 * off, and the core gate then refuses a bare printable key.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { singleKeyAllowed } from '@learning-hub/core/pages/shortcut-a11y'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'shortcut-setting-')), 'db.sqlite')

let settings: typeof import('@/server/handlers/settings/route')
const req = (method = 'GET', body?: unknown) =>
  Req('http://localhost/api/settings', {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  settings = await import('@/server/handlers/settings/route')
})

it('starts on and can be turned off', async () => {
  const before = await (await settings.GET()).json()
  expect(before.settings.singleKeyShortcuts).toBe(true)
  const after = await (await settings.PUT(req('PUT', { singleKeyShortcuts: false }))).json()
  expect(after.settings.singleKeyShortcuts).toBe(false)
  expect(singleKeyAllowed({ settingOn: after.settings.singleKeyShortcuts, focus: 'list' })).toBe(
    false,
  )
})

it('leaves the other settings alone when only this one is patched', async () => {
  const after = await (await settings.PUT(req('PUT', { singleKeyShortcuts: true }))).json()
  expect(after.settings.singleKeyShortcuts).toBe(true)
  expect(typeof after.settings.sessionMinutes).toBe('number')
})
