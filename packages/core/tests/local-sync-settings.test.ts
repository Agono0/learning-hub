/**
 * Discovery and local sync settings (spec 26, LSYN-021 to LSYN-028).
 *
 * The registry half checks the declarations: spec defaults, device scope, and
 * the fallback that keeps a corrupt stored value from changing behaviour. The
 * rules half checks the resolution: stealth and battery saver override without
 * overwriting, the byte budget clamps with a notice and never silently, a
 * running session keeps its starting budget, and an unknown per-peer mode means
 * manual.
 */
import { describe, expect, it } from 'vitest'
import {
  LOCAL_SYNC_SETTING_DEFS,
  SETTINGS_REGISTRY,
  SESSION_BUDGET_DEFAULT_BYTES,
  SESSION_BUDGET_MAX_BYTES,
  SESSION_BUDGET_MIN_BYTES,
  attachmentPolicy,
  checkInstanceName,
  chooseSessionBudgetBytes,
  decideDownloadAll,
  loadSetting,
  needsAdvertisingExplainer,
  normalizeSyncMode,
  resolveDiscoverySettings,
  sessionBudgetFor,
  stealthPatch,
  syncModeStartsSession,
  syncableSettingIds,
  type DiscoverySettingsState,
} from '../src'

const stored = (over: Partial<DiscoverySettingsState> = {}): DiscoverySettingsState => ({
  enabled: true,
  advertise: true,
  backgroundScan: true,
  advertiseScreenOff: true,
  stealth: false,
  ...over,
})

describe('local sync settings (LSYN-021 to LSYN-028)', () => {
  it('are in the registry with the spec defaults', () => {
    const d = (id: string) => SETTINGS_REGISTRY.get(id)!.default
    expect(d('discovery.enabled')).toBe(true)
    expect(d('discovery.advertise')).toBe(false)
    expect(d('discovery.instance-name')).toBe('')
    expect(d('discovery.background-scan')).toBe(true)
    expect(d('discovery.advertise-screen-off')).toBe(false)
    expect(d('discovery.stealth')).toBe(false)
    expect(d('sync.session-budget-bytes')).toBe(2 * 1024 * 1024 * 1024)
    expect(d('sync.attachments-on-demand')).toBe(true)
    for (const def of LOCAL_SYNC_SETTING_DEFS) expect(SETTINGS_REGISTRY.get(def.id)).toBe(def)
  })

  it('are all device scope, so none of them can enter a sync payload', () => {
    const synced = new Set(syncableSettingIds(SETTINGS_REGISTRY))
    for (const def of LOCAL_SYNC_SETTING_DEFS) {
      expect(def.scope).toBe('device')
      expect(synced.has(def.id)).toBe(false)
    }
  })

  it('falls back to the default on a corrupt stored value', () => {
    const f = (id: string, v: unknown) => loadSetting(SETTINGS_REGISTRY.get(id)!, v)
    expect(f('discovery.enabled', 'yes').value).toBe(true)
    expect(f('discovery.advertise', 1).value).toBe(false)
    // The safe direction: an unreadable stealth value leaves stealth off.
    expect(f('discovery.stealth', 'on')).toEqual({ value: false, fellBack: true })
    // Out of the allowed range is a fallback at the registry layer; typed input
    // is clamped with a notice by chooseSessionBudgetBytes.
    expect(f('sync.session-budget-bytes', SESSION_BUDGET_MAX_BYTES * 4).fellBack).toBe(true)
  })
})

describe('master switches and overrides', () => {
  it('stops scanning when discovery is off but keeps the manual scan (LSYN-021 rule 2)', () => {
    const eff = resolveDiscoverySettings(stored({ enabled: false }))
    expect(eff.scanning).toBe(false)
    expect(eff.manualScanAllowed).toBe(true)
  })

  it('advertises only when the user turned it on (LSYN-022 rule 1)', () => {
    expect(resolveDiscoverySettings(stored({ advertise: false })).advertising).toBe(false)
    expect(resolveDiscoverySettings(stored()).advertising).toBe(true)
  })

  it('stealth forces advertising off, greys the toggle and still scans (LSYN-025)', () => {
    const eff = resolveDiscoverySettings(stored({ stealth: true }))
    expect(eff.advertising).toBe(false)
    expect(eff.trimAdvertisement).toBe(true)
    expect(eff.overrides).toContain('stealth')
    expect(eff.lockedToggles).toContain('advertise')
    expect(eff.scanning).toBe(true)
  })

  it('restores the previous advertising value when stealth ends (LSYN-025 rule 4)', () => {
    const on = resolveDiscoverySettings(stored({ stealth: true }))
    const off = resolveDiscoverySettings(stored({ stealth: false }))
    // Stealth never wrote the preference, so what comes back is what was there.
    expect(on.advertising).toBe(false)
    expect(off.advertising).toBe(true)
    expect(stealthPatch(false)).toEqual({ stealth: false })
  })

  it('advertises for a pairing window opened from stealth, then stealth returns (rule 3)', () => {
    const eff = resolveDiscoverySettings(stored({ stealth: true }), { pairingWindow: true })
    expect(eff.advertising).toBe(true)
    expect(eff.overrides).toContain('pairing-window')
    expect(eff.trimAdvertisement).toBe(true)
    expect(resolveDiscoverySettings(stored({ stealth: true })).advertising).toBe(false)
  })

  it('battery saver forces both power toggles off while it is active (LSYN-024 rule 4)', () => {
    const eff = resolveDiscoverySettings(stored(), { batterySaver: true, screenOff: true })
    expect(eff.scanning).toBe(false)
    expect(eff.advertising).toBe(false)
    expect(eff.overrides).toContain('battery-saver')
    expect(eff.lockedToggles).toContain('background-scan')
    expect(eff.lockedToggles).toContain('advertise-screen-off')
    // Clearing the saver brings the stored values back unchanged.
    expect(resolveDiscoverySettings(stored(), { screenOff: true }).advertising).toBe(true)
  })

  it('keeps scanning with the screen off only when background scanning is on (LSYN-024 rules 1, 2)', () => {
    expect(resolveDiscoverySettings(stored(), { screenOff: true }).scanning).toBe(true)
    expect(
      resolveDiscoverySettings(stored({ backgroundScan: false }), { screenOff: true }).scanning,
    ).toBe(false)
    expect(
      resolveDiscoverySettings(stored({ advertiseScreenOff: false }), { screenOff: true })
        .advertising,
    ).toBe(false)
  })

  it('shows the advertising explainer once before the first packet (LSYN-022 rules 1, 4)', () => {
    expect(
      needsAdvertisingExplainer({ explainerShown: false, advertise: true, stealth: false }),
    ).toBe(true)
    expect(
      needsAdvertisingExplainer({ explainerShown: true, advertise: true, stealth: false }),
    ).toBe(false)
    expect(
      needsAdvertisingExplainer({ explainerShown: false, advertise: true, stealth: true }),
    ).toBe(false)
  })
})

describe('session byte budget (LSYN-027)', () => {
  it('uses a value inside the range exactly as given', () => {
    expect(chooseSessionBudgetBytes(2 * 1024 * 1024 * 1024)).toEqual({
      bytes: SESSION_BUDGET_DEFAULT_BYTES,
      clamped: false,
      notice: null,
    })
  })

  it('clamps out-of-range input with a notice, never silently (rule 2)', () => {
    expect(chooseSessionBudgetBytes(10 * 1024 * 1024)).toEqual({
      bytes: SESSION_BUDGET_MIN_BYTES,
      clamped: true,
      notice: 'below-minimum',
    })
    expect(chooseSessionBudgetBytes(SESSION_BUDGET_MAX_BYTES * 2)).toEqual({
      bytes: SESSION_BUDGET_MAX_BYTES,
      clamped: true,
      notice: 'above-maximum',
    })
    // Between steps rounds down, so the cap is never larger than what was typed.
    expect(chooseSessionBudgetBytes(SESSION_BUDGET_MIN_BYTES + 7)).toEqual({
      bytes: SESSION_BUDGET_MIN_BYTES,
      clamped: true,
      notice: 'rounded-down',
    })
    expect(chooseSessionBudgetBytes('lots')).toEqual({
      bytes: SESSION_BUDGET_DEFAULT_BYTES,
      clamped: false,
      notice: null,
    })
  })

  it('keeps a running session on the budget it started with (rule 3)', () => {
    const running = 500 * 1024 * 1024
    expect(
      sessionBudgetFor({ storedBytes: SESSION_BUDGET_DEFAULT_BYTES, runningSessionBytes: running }),
    ).toBe(running)
    expect(
      sessionBudgetFor({ storedBytes: SESSION_BUDGET_DEFAULT_BYTES, runningSessionBytes: null }),
    ).toBe(SESSION_BUDGET_DEFAULT_BYTES)
  })
})

describe('attachments on demand (LSYN-028)', () => {
  it('moves no binaries by default (rule 1)', () => {
    expect(attachmentPolicy(true)).toBe('on-demand')
    expect(attachmentPolicy(false)).toBe('all')
    expect(decideDownloadAll({ onDemand: true, estimate: null, confirmed: true })).toEqual({
      allowed: false,
      reason: 'on-demand-policy',
      estimate: null,
    })
  })

  it('shows the estimated total before a download-all (rule 3)', () => {
    const estimate = { files: 12, bytes: 900 * 1024 * 1024 }
    expect(decideDownloadAll({ onDemand: false, estimate: null, confirmed: false })).toEqual({
      allowed: false,
      reason: 'needs-estimate',
      estimate: null,
    })
    expect(decideDownloadAll({ onDemand: false, estimate, confirmed: false })).toEqual({
      allowed: false,
      reason: 'needs-confirmation',
      estimate,
    })
    expect(decideDownloadAll({ onDemand: false, estimate, confirmed: true })).toEqual({
      allowed: true,
    })
  })
})

describe('instance display name (LSYN-023)', () => {
  it('falls back to the platform label, never to a MAC or serial (rule 1)', () => {
    expect(checkInstanceName('', 'web')).toEqual({
      ok: true,
      value: 'Learning HUB on the web',
      isDefault: true,
    })
    expect(checkInstanceName('   ', 'android')).toEqual({
      ok: true,
      value: 'Android device',
      isDefault: true,
    })
  })

  it('accepts a name inside both budgets', () => {
    expect(checkInstanceName('Ag Lok laptop', 'linux')).toEqual({
      ok: true,
      value: 'Ag Lok laptop',
      isDefault: false,
    })
  })

  it('refuses an over-long name with the budget instead of cutting it (rule 2)', () => {
    const long = 'x'.repeat(31)
    const refused = checkInstanceName(long, 'web')
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.reason).toBe('too-long')
    expect(refused.maxChars).toBe(30)
    expect(refused.maxBytes).toBe(63)
  })

  it('refuses a name inside the character budget but over the octet budget', () => {
    // 16 four-byte characters: 16 characters, 64 octets.
    const refused = checkInstanceName('😀'.repeat(16), 'web')
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.reason).toBe('too-many-bytes')
    expect(refused.bytes).toBeGreaterThan(63)
  })
})

describe('per-peer sync mode (LSYN-026)', () => {
  it('defaults to manual and falls back to manual on an unknown value', () => {
    expect(normalizeSyncMode(undefined)).toBe('manual')
    expect(normalizeSyncMode('sometimes')).toBe('manual')
    expect(normalizeSyncMode('scheduled')).toBe('scheduled')
  })

  it('only a mode other than manual starts a session on its own', () => {
    expect(syncModeStartsSession('manual')).toBe(false)
    expect(syncModeStartsSession('on_meeting')).toBe(true)
    expect(syncModeStartsSession('scheduled')).toBe(true)
  })
})
