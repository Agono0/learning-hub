import { describe, expect, it } from 'vitest'
import {
  DEVICE_RESUME_FADE_MS,
  NO_DEVICE_CHANGE,
  answerDevicePrompt,
  applyDeviceChange,
  deviceForPlayback,
  type OutputDevice,
} from '../src/audio/recovery/device-change'

const speakers: OutputDevice = { id: 'spk', kind: 'speakers', label: 'Speakers' }
const headphones: OutputDevice = { id: 'hp', kind: 'headphones', label: 'Headphones' }
const bt: OutputDevice = { id: 'bt', kind: 'bluetooth', label: 'Buds' }

describe('output device changes (AMB-2001)', () => {
  it('pauses at once when audio leaves the active device, and asks', () => {
    const state = { ...NO_DEVICE_CHANGE, active: headphones }
    const d = applyDeviceChange(state, speakers)
    expect(d.action).toBe('prompt')
    expect(d.namedDevice).toBe('Speakers')
    expect(d.state.awaitingAnswer).toBe(true)
  })

  it('names the new device in the prompt', () => {
    const d = applyDeviceChange({ ...NO_DEVICE_CHANGE, active: headphones }, bt)
    expect(d.namedDevice).toBe('Buds')
    expect(d.promptKey).toBe('focus.audio.device.continueHere')
  })

  it('does not ask when the new device is headphones', () => {
    const d = applyDeviceChange({ ...NO_DEVICE_CHANGE, active: speakers }, headphones)
    expect(d.action).toBe('resume')
    expect(d.promptKey).toBeNull()
    expect(d.fadeMs).toBe(DEVICE_RESUME_FADE_MS)
  })

  it('does not ask for Bluetooth connected in this session', () => {
    const d = applyDeviceChange({ ...NO_DEVICE_CHANGE, active: speakers }, bt, true)
    expect(d.action).toBe('resume')
  })

  it('does ask for Bluetooth that was not connected in this session', () => {
    const d = applyDeviceChange({ ...NO_DEVICE_CHANGE, active: speakers }, bt, false)
    expect(d.action).toBe('prompt')
  })

  it('keeps playing when the route did not change', () => {
    const d = applyDeviceChange({ ...NO_DEVICE_CHANGE, active: speakers }, speakers)
    expect(d.action).toBe('keep_playing')
  })

  it('a device that disappears pauses and is never silently replaced', () => {
    const state = { ...NO_DEVICE_CHANGE, active: headphones }
    const d = applyDeviceChange(state, null)
    expect(d.action).toBe('pause')
    expect(deviceForPlayback(d.state)).toBeNull()
  })

  it('continuing on the new device resumes with a fade', () => {
    const prompted = applyDeviceChange({ ...NO_DEVICE_CHANGE, active: headphones }, speakers)
    const answered = answerDevicePrompt(prompted.state, true)
    expect(answered.action).toBe('resume')
    expect(answered.fadeMs).toBe(DEVICE_RESUME_FADE_MS)
    expect(deviceForPlayback(answered.state)?.id).toBe('spk')
  })

  it('staying paused keeps playback off', () => {
    const prompted = applyDeviceChange({ ...NO_DEVICE_CHANGE, active: headphones }, speakers)
    const answered = answerDevicePrompt(prompted.state, false)
    expect(answered.action).toBe('stay_paused')
    expect(deviceForPlayback(answered.state)).toBeNull()
  })

  it('answering when nothing was asked changes nothing', () => {
    const d = answerDevicePrompt(NO_DEVICE_CHANGE, true)
    expect(d.action).toBe('stay_paused')
  })
})
