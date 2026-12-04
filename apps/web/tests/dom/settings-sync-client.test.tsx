/**
 * Settings sync, client half (SET-2): a local write of an account setting is sent once, a device
 * setting never is, a pull applies a newer remote write and skips one older than the local write, and
 * applying a remote write does not send it back.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'

const net = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: net.apiGet, apiSend: net.apiSend, isTauri: false }))

const { startSettingsSync, applyRemoteSettingWrites } = await import('../../src/lib/settings-sync')
const { writeStoredSetting, readStoredSetting } = await import('../../src/lib/settings-store')

const defs = [...SETTINGS_REGISTRY.values()]
const account = defs.find((d) => d.scope !== 'device' && typeof d.default === 'boolean')!
const device = defs.find((d) => d.scope === 'device' && typeof d.default === 'boolean')!

let stop = () => {}
beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  net.apiGet.mockReset().mockResolvedValue({ now: 100, writes: [] })
  net.apiSend.mockReset().mockResolvedValue({ now: 200, writes: [], refused: [] })
})
afterEach(() => {
  stop()
  vi.useRealTimers()
})

describe('push', () => {
  it('sends an account setting after a short delay, once, and never a device setting', async () => {
    stop = startSettingsSync()
    await vi.advanceTimersByTimeAsync(10)
    writeStoredSetting(device.id, !device.default)
    writeStoredSetting(account.id, !account.default)
    await vi.advanceTimersByTimeAsync(1000)
    expect(net.apiSend).toHaveBeenCalledTimes(1)
    const [path, method, body] = net.apiSend.mock.calls[0]!
    expect(path).toBe('/api/settings/sync')
    expect(method).toBe('POST')
    expect(body.writes).toHaveLength(1)
    expect(body.writes[0]).toMatchObject({
      key: account.id,
      value: JSON.stringify(!account.default),
    })
  })

  it('keeps a write queued when the server cannot be reached and sends it next time', async () => {
    net.apiSend.mockRejectedValueOnce(new Error('offline'))
    stop = startSettingsSync()
    writeStoredSetting(account.id, !account.default)
    await vi.advanceTimersByTimeAsync(1000)
    expect(net.apiSend).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(61_000)
    expect(net.apiSend).toHaveBeenCalledTimes(2)
  })
})

describe('pull', () => {
  it('applies a newer remote write and does not send it back', async () => {
    stop = startSettingsSync()
    const next = !account.default
    const applied = applyRemoteSettingWrites([
      { device: 'phone', key: account.id, value: JSON.stringify(next), at: Date.now() },
    ])
    expect(applied).toBe(1)
    expect(readStoredSetting(account.id)).toBe(next)
    await vi.advanceTimersByTimeAsync(2000)
    expect(net.apiSend).not.toHaveBeenCalled()
  })

  it('skips a remote write older than the local one and any device-scope write', async () => {
    stop = startSettingsSync()
    writeStoredSetting(account.id, !account.default)
    await vi.advanceTimersByTimeAsync(1)
    const applied = applyRemoteSettingWrites([
      { device: 'phone', key: account.id, value: JSON.stringify(account.default), at: 1 },
      {
        device: 'phone',
        key: device.id,
        value: JSON.stringify(!device.default),
        at: Date.now() + 5,
      },
    ])
    expect(applied).toBe(0)
    expect(readStoredSetting(account.id)).toBe(!account.default)
    expect(readStoredSetting(device.id)).toBe(device.default)
  })
})
