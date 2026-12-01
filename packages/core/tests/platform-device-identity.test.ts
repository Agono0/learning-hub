import { describe, expect, it } from 'vitest'
import {
  DEVICE_ID_STORAGE_KEY,
  DEVICE_NAME_STORAGE_KEY,
  SERVER_DEVICE_IDENTITY,
  clearedStorageYieldsNewDevice,
  defaultDeviceLabel,
  deviceIdIsSecret,
  deviceIdPersistable,
  devicePlatform,
  snapshotImportKeepsDeviceId,
} from '../src/platform-device-identity'

describe('device identity (PLAT-956)', () => {
  it('keeps the id and label in localStorage keys (rules 1-2)', () => {
    expect(DEVICE_ID_STORAGE_KEY).toBe('lh-device-id')
    expect(DEVICE_NAME_STORAGE_KEY).toBe('lh-device-name')
  })

  it('maps the user agent to a display platform, Tauri counting as Windows (rule 3)', () => {
    expect(devicePlatform('Mozilla/5.0 (Linux; Android 15)', false)).toBe('android')
    expect(devicePlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', true)).toBe('windows')
    expect(devicePlatform('Mozilla/5.0 (Macintosh)', false)).toBe('web')
    expect(devicePlatform(null, false)).toBe('other')
  })

  it('returns the empty-id identity off-browser and never persists it (rule 5)', () => {
    expect(SERVER_DEVICE_IDENTITY).toEqual({
      deviceId: '',
      name: 'This device',
      platform: 'other',
    })
    expect(deviceIdPersistable('')).toBe(false)
    expect(deviceIdPersistable('  ')).toBe(false)
    expect(deviceIdPersistable('6f1c2a9e')).toBe(true)
  })

  it('survives a snapshot import and is not a secret (rules 1 and 6)', () => {
    expect(snapshotImportKeepsDeviceId()).toBe(true)
    expect(clearedStorageYieldsNewDevice()).toBe(true)
    expect(deviceIdIsSecret()).toBe(false)
  })

  it('labels an unnamed device per platform (rule 2)', () => {
    expect(defaultDeviceLabel('android')).toBe('Android device')
    expect(defaultDeviceLabel('windows')).toBe('Desktop app')
    expect(defaultDeviceLabel('web')).toBe('This browser')
    expect(defaultDeviceLabel('other')).toBe('This device')
  })
})
