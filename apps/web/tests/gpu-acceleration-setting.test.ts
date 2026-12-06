/**
 * @vitest-environment happy-dom
 *
 * GPU acceleration setting (Settings → Appearance): the default is on, the choice
 * survives a restart, and the value the person chose is what reaches the native
 * command.
 *
 * The point of these three assertions is that the switch is not a placebo: the
 * value is stored like every other device setting, and the stored value — not a
 * hardcoded true — is what the bridge receives.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }))

vi.mock('@tauri-apps/api/core', () => ({ invoke }))
// The support check is `isTauri && /android/i.test(navigator.userAgent)`; this
// test is the Android shell, so the shell flag is the part that has to be true.
vi.mock('@/lib/transport', () => ({ isTauri: true }))

import { SETTINGS_REGISTRY, loadSetting } from '@learning-hub/core/settings/registry'
import { readStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import {
  GPU_ACCELERATION_SETTING,
  applyGpuAcceleration,
  gpuAccelerationOutcome,
  syncGpuAccelerationFromStore,
} from '@/platform/gpu-acceleration'

const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 13; SM-A525F) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36'

function setUserAgent(value: string) {
  Object.defineProperty(window.navigator, 'userAgent', { value, configurable: true })
}

beforeEach(() => {
  window.localStorage.clear()
  invoke.mockReset()
  // The native side answers with the state it applied, which is what the module
  // reports back — an echo would hide a call that never reached the WebView.
  invoke.mockImplementation(async (_command: string, args: { enabled: boolean }) => ({
    enabled: args.enabled,
    offscreenPreRaster: args.enabled,
    layerType: args.enabled ? 0 : 1,
  }))
  setUserAgent(ANDROID_UA)
})

describe('appearance.gpu-acceleration registry entry', () => {
  it('is a device-scoped, live-applying boolean that starts on', () => {
    const def = SETTINGS_REGISTRY.get(GPU_ACCELERATION_SETTING)
    expect(def).toBeDefined()
    expect(def?.type).toBe('boolean')
    expect(def?.default).toBe(true)
    expect(def?.scope).toBe('device')
    expect(def?.apply).toBe('live')
    expect(def?.section).toBe('appearance')
  })

  it('reads as on when nothing has been stored, and falls back to on for a bad value', () => {
    expect(readStoredSetting(GPU_ACCELERATION_SETTING)).toBe(true)
    const def = SETTINGS_REGISTRY.get(GPU_ACCELERATION_SETTING)!
    expect(loadSetting(def, 'yes-please').value).toBe(true)
    expect(loadSetting(def, 'yes-please').fellBack).toBe(true)
  })
})

describe('persistence', () => {
  it('keeps the choice across a restart', () => {
    expect(writeStoredSetting(GPU_ACCELERATION_SETTING, false)).toBe(true)
    // A restart is a fresh read of the same device storage.
    expect(window.localStorage.getItem(GPU_ACCELERATION_SETTING)).toBe('false')
    expect(readStoredSetting(GPU_ACCELERATION_SETTING)).toBe(false)

    expect(writeStoredSetting(GPU_ACCELERATION_SETTING, true)).toBe(true)
    expect(readStoredSetting(GPU_ACCELERATION_SETTING)).toBe(true)
  })
})

describe('native bridge', () => {
  it('applies the stored value, not a hardcoded default', async () => {
    const onOutcome = await syncGpuAccelerationFromStore()
    expect(invoke).toHaveBeenCalledWith('gpu_android_apply', { enabled: true })
    expect(onOutcome.status).toBe('applied')

    writeStoredSetting(GPU_ACCELERATION_SETTING, false)
    const offOutcome = await syncGpuAccelerationFromStore()
    expect(invoke).toHaveBeenLastCalledWith('gpu_android_apply', { enabled: false })
    expect(offOutcome).toEqual({
      status: 'applied',
      state: { enabled: false, offscreenPreRaster: false, layerType: 1 },
    })
    expect(gpuAccelerationOutcome()).toEqual(offOutcome)
  })

  it('does not call the command off the Android shell', async () => {
    setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36')
    const outcome = await applyGpuAcceleration(true)
    expect(outcome.status).toBe('unsupported')
    expect(invoke).not.toHaveBeenCalled()
  })

  it('reports a native refusal instead of claiming it applied', async () => {
    invoke.mockRejectedValueOnce(new Error('no WebView in the activity'))
    const outcome = await syncGpuAccelerationFromStore()
    expect(outcome).toEqual({ status: 'failed', message: 'no WebView in the activity' })
  })
})
