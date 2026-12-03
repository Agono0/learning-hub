/**
 * ENC-215: no vault value, page text, sealed item or recovery material may reach a notification.
 *
 * The three notification paths in the tree are `deliverNotification` (reminders.ts),
 * `deliverLocalNotification` (permissions.ts) and the service worker's push handler (public/sw.js).
 * The test pins two things: the payload that reaches the OS is a fixed two-field object, so nothing
 * else from a candidate can ride along, and none of the three paths can see the vault at all, since
 * not one of them imports it. Both are asserted on what the sink receives, not on intent.
 */
import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const sent = vi.fn()

vi.mock('@tauri-apps/plugin-notification', () => ({
  isPermissionGranted: async () => true,
  requestPermission: async () => 'granted',
  sendNotification: (payload: unknown) => sent(payload),
}))
vi.mock('@/lib/transport', () => ({ apiGet: vi.fn(), apiSend: vi.fn(), isTauri: true }))

const SEALED = 'SEALED-ITEM-TEXT-7f3a'
const RECOVERY = 'RECOVERY-KEY-ABCD-1234'

function source(rel: string): string {
  return readFileSync(resolve(here, rel), 'utf8')
}

describe('no vault value reaches a notification (ENC-215)', () => {
  it('delivers exactly title and body, so nothing else from a candidate can ride along', async () => {
    const { deliverNotification } = await import('../src/platform/reminders')
    sent.mockClear()
    const delivered = await deliverNotification({
      kind: 'streak_saver',
      title: SEALED,
      body: SEALED,
      actionUrl: `vault://item/${SEALED}`,
      priority: 9,
    })
    expect(delivered).toBe(true)
    expect(sent).toHaveBeenCalledTimes(1)
    const payload = sent.mock.calls[0]?.[0] as Record<string, unknown>
    expect(Object.keys(payload).sort()).toEqual(['body', 'title'])
    // The deep link is a field on the candidate and it must not reach the payload.
    expect(JSON.stringify(payload)).not.toContain('vault://')
  })

  it('delivers exactly title and body from the local notification path', async () => {
    const { deliverLocalNotification } = await import('../src/platform/permissions')
    sent.mockClear()
    const delivered = await deliverLocalNotification(SEALED, RECOVERY, { tag: 'lh-reminder' })
    expect(delivered).toBe(true)
    const payload = sent.mock.calls[0]?.[0] as Record<string, unknown>
    expect(Object.keys(payload).sort()).toEqual(['body', 'title'])
  })

  it('no notification path imports the vault, so a vault value has no route in', () => {
    const paths = [
      '../src/platform/reminders.ts',
      '../src/platform/permissions.ts',
      '../public/sw.js',
    ]
    for (const p of paths) {
      const text = source(p)
      for (const symbol of [
        'private-vault',
        'vault/index',
        'vault/export',
        'SealedItem',
        'WrappedVaultKey',
        'parseRecoveryKey',
        'formatRecoveryKey',
        'decryptSyncPayload',
      ]) {
        expect(text.includes(symbol), `${p} reaches ${symbol}`).toBe(false)
      }
    }
  })

  it('the service worker reads a fixed set of push fields, none of them content', () => {
    const sw = source('../public/sw.js')
    const start = sw.indexOf('showNotification(data.title')
    expect(start).toBeGreaterThan(-1)
    const call = sw.slice(start, sw.indexOf('})', start))
    const optionKeys = [...call.matchAll(/^\s{6}(\w+):/gm)].map((m) => m[1]).sort()
    expect(optionKeys).toEqual(['badge', 'body', 'data', 'icon', 'tag'])
    expect(call).toContain('data: { url: data.url ||')

    // The whole push payload surface, and only that surface: a title, a body, a tag, a url and the
    // two fields the click log needs. If a field is ever added here, this fails and someone has to
    // justify it against this entry, which is the point.
    //
    // The scan is sliced to the two listeners that read a push payload. Reading the whole file
    // would also pick up `event.data.type` in the message listener, which clears caches on sign-out
    // and has nothing to do with a notification; that field belongs to a different channel and must
    // not be able to widen this list by existing.
    const pushStart = sw.indexOf("self.addEventListener('push'")
    const clickStart = sw.indexOf("self.addEventListener('notificationclick'")
    expect(pushStart).toBeGreaterThan(-1)
    expect(clickStart).toBeGreaterThan(pushStart)
    const afterClick = sw.indexOf('self.addEventListener(', clickStart + 1)
    const handlers =
      sw.slice(pushStart, clickStart) +
      sw.slice(clickStart, afterClick === -1 ? sw.length : afterClick)
    const readKeys = [...handlers.matchAll(/data\.(\w+)/g)]
      .map((m) => m[1])
      .filter((k) => k !== 'json' && k !== 'text')
    expect([...new Set(readKeys)].sort()).toEqual([
      'body',
      'kind',
      'reminderLogId',
      'tag',
      'title',
      'url',
    ])

    // The click log posts the two identifiers and nothing else.
    const log = sw.slice(
      sw.indexOf('reminderLogId: data.reminderLogId'),
      sw.indexOf('reminderLogId: data.reminderLogId') + 120,
    )
    expect(log).toContain('kind: data.kind')
    expect(log).not.toContain('title')
    expect(log).not.toContain('body')
  })
})
