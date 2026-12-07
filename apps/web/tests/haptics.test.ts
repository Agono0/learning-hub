import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// isTauri is a module constant, so each case sets it and re-imports the platform module fresh.
const invoke = vi.fn()

async function load(tauri: boolean) {
  vi.resetModules()
  vi.doMock('@/lib/transport', () => ({ isTauri: tauri }))
  vi.doMock('@tauri-apps/api/core', () => ({ invoke }))
  return import('@/platform/haptics')
}
const flush = () => new Promise((r) => setTimeout(r, 0))

describe('platform haptics', () => {
  let vibrate: ReturnType<typeof vi.fn>
  beforeEach(() => {
    invoke.mockReset()
    vibrate = vi.fn()
    vi.stubGlobal('navigator', { vibrate })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.doUnmock('@/lib/transport')
    vi.doUnmock('@tauri-apps/api/core')
  })

  it('web: a selection is a 12ms vibration, a success 25ms, at the default intensity', async () => {
    const h = await load(false)
    h.hapticSelection()
    await flush()
    h.hapticSuccess()
    await flush()
    expect(vibrate.mock.calls).toEqual([[12], [25]])
  })

  it('web: warning and error play their on/off patterns', async () => {
    const h = await load(false)
    h.hapticWarning()
    await flush()
    h.hapticHypercorrection()
    await flush()
    expect(vibrate.mock.calls).toEqual([[[40, 60, 40]], [[20, 40, 20]]])
  })

  it('is silent while disabled and speaks again when re-enabled', async () => {
    const h = await load(false)
    h.setHapticsEnabled(false)
    expect(h.hapticsEnabled()).toBe(false)
    h.hapticLight()
    h.hapticHeavy()
    h.hapticBreathe()
    await flush()
    expect(vibrate).not.toHaveBeenCalled()
    h.setHapticsEnabled(true)
    h.hapticLight()
    await flush()
    expect(vibrate).toHaveBeenCalledTimes(1)
  })

  it('light intensity shortens vibrations and steps impacts down; bad stored value means medium', async () => {
    const h = await load(false)
    h.setHapticIntensity('light')
    expect(h.hapticIntensity()).toBe('light')
    h.hapticWarning()
    await flush()
    expect(vibrate).toHaveBeenLastCalledWith([24, 36, 24])
    h.setHapticIntensity('loud')
    expect(h.hapticIntensity()).toBe('medium')
  })

  it('hapticHeavy is a 50ms impact, one step softer at light intensity', async () => {
    const h = await load(false)
    h.hapticHeavy()
    await flush()
    expect(vibrate).toHaveBeenLastCalledWith(50)
    h.setHapticIntensity('light')
    h.hapticHeavy()
    await flush()
    expect(vibrate).toHaveBeenLastCalledWith(25)
  })

  it('does not throw when the browser has no vibrate or it throws', async () => {
    const h = await load(false)
    vi.stubGlobal('navigator', {})
    expect(() => h.hapticLight()).not.toThrow()
    vi.stubGlobal('navigator', {
      vibrate: () => {
        throw new Error('blocked')
      },
    })
    h.hapticLight()
    await flush()
  })

  it('native shell: impacts go to the haptics plugin and not to the browser', async () => {
    const h = await load(true)
    invoke.mockResolvedValue(undefined)
    h.hapticLight()
    await flush()
    expect(invoke).toHaveBeenCalledWith('plugin:haptics|impact', { style: 'light' })
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('native shell: a missing plugin falls back to browser vibration', async () => {
    const h = await load(true)
    invoke.mockRejectedValue(new Error('no plugin'))
    h.hapticLight()
    await flush()
    expect(vibrate).toHaveBeenCalledWith(12)
  })
})
