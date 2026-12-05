/** Spec 25 PLAT-150: Android discovery error states, rules 1 to 4. */
import { describe, expect, it } from 'vitest'
import {
  ANDROID_APP_SETTINGS_LINK,
  ANDROID_DISCOVERY_ERRORS,
  androidErrorPresentation,
  androidRetryAction,
  nextAndroidPermissionAsk,
  recordAndroidDenial,
} from '../src/discovery/android-errors'

describe('the nearby-devices ask (rule 1)', () => {
  it('asks with a rationale the first time', () => {
    expect(nextAndroidPermissionAsk({ sessionDenials: 0 })).toEqual({
      action: 'ask',
      systemPrompt: true,
      reason: 'first_ask',
    })
  })

  it('re-asks once with the rationale after the first refusal', () => {
    expect(nextAndroidPermissionAsk({ sessionDenials: 1 })).toEqual({
      action: 'rationale',
      systemPrompt: true,
      reason: 'second_ask',
    })
  })

  it('offers the settings deep link after two refusals and never prompts again in the session', () => {
    const twice = nextAndroidPermissionAsk({ sessionDenials: 2 })
    expect(twice).toEqual({ action: 'open_settings', systemPrompt: false, reason: 'denied_twice' })
    expect(nextAndroidPermissionAsk({ sessionDenials: 9 }).systemPrompt).toBe(false)
    expect(ANDROID_APP_SETTINGS_LINK).toMatch(/^app-settings:/)
  })

  it('counts refusals in session state only', () => {
    let state = { sessionDenials: 0 }
    state = recordAndroidDenial(state)
    state = recordAndroidDenial(state)
    expect(state).toEqual({ sessionDenials: 2 })
    expect(nextAndroidPermissionAsk(state).action).toBe('open_settings')
  })
})

describe('what each state shows (rules 2 to 4)', () => {
  it('gives the permission denial a sheet with the settings link', () => {
    const shown = androidErrorPresentation('permission_denied')
    expect(shown.surface).toBe('sheet')
    expect(shown.deepLink).toBe(ANDROID_APP_SETTINGS_LINK)
    expect(shown.blocking).toBe(false)
    expect(shown.manualPairingCode).toBe(true)
  })

  it('shows the missing-services banner once per session', () => {
    const shown = androidErrorPresentation('google_services_missing')
    expect(shown.surface).toBe('banner')
    expect(shown.oncePerSession).toBe(true)
    expect(shown.deepLink).toBeUndefined()
  })

  it('shows battery-saver throttling as a notice inside the sheet, never a dialog', () => {
    const shown = androidErrorPresentation('battery_saver')
    expect(shown.surface).toBe('notice')
    expect(shown.blocking).toBe(false)
    expect(shown.oncePerSession).toBe(false)
  })

  it('keeps manual pairing-code entry reachable in every state (rule 4)', () => {
    for (const error of ANDROID_DISCOVERY_ERRORS) {
      const shown = androidErrorPresentation(error)
      expect(shown.manualPairingCode, error).toBe(true)
      expect(shown.blocking, error).toBe(false)
      expect(androidRetryAction(error), error).toBeTruthy()
    }
  })

  it('names a retry action per state', () => {
    expect(androidRetryAction('permission_denied')).toBe('reask_permission')
    expect(androidRetryAction('google_services_missing')).toBe('recheck_services')
    expect(androidRetryAction('battery_saver')).toBe('retry_scan')
  })
})
