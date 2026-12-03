/**
 * One ask path: `apps/web/src/platform/permissions.ts` is the module that talks to OS and browser
 * permission APIs (spec 100-permission-adapter rule 4). Two callers used to ask on their own.
 *
 * The web test environment is `node`, so `window` and `Notification` do not exist and the real ask
 * cannot be driven here; what is checked is that neither caller reaches for the browser API itself
 * and both go through the adapter. The adapter's own behaviour is covered by the permission-center
 * and permission-copy suites.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

describe('the permission ask has one path', () => {
  const pwa = read('../src/platform/pwa.ts')
  const reminders = read('../src/platform/reminders.ts')

  it('subscribeToPush asks through the adapter', () => {
    expect(pwa).toContain("import { requestPermission } from './permissions'")
    expect(pwa).toContain("requestPermission('notifications')")
    expect(pwa).not.toContain('Notification.requestPermission()')
  })

  it('requestNotificationPermission is the adapter decision, not a second implementation', () => {
    expect(reminders).toContain("import { requestPermission } from './permissions'")
    // Scoped to the one function: the reminder pipeline still asks the plugin elsewhere, and that
    // is a different question (does this device allow delivery right now).
    const start = reminders.indexOf('export async function requestNotificationPermission()')
    const end = reminders.indexOf('export ', start + 10)
    const fn = reminders.slice(start, end === -1 ? undefined : end)
    expect(fn).toContain("requestPermission('notifications')")
    expect(fn).not.toContain('plugin.')
    expect(fn).not.toContain('Notification.requestPermission()')
  })
})
