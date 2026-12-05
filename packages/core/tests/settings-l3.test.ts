import { describe, expect, it } from 'vitest'
import {
  CATALOGS,
  EDITOR_MIN_INLINE_PADDING_PX,
  FONT_SCALE_PERCENT,
  L3_SETTING_DEFS,
  NO_OS_PREFERENCES,
  ROOT_ATTRIBUTES,
  ROOT_PROPERTIES,
  SETTINGS_REGISTRY,
  SUPPORTED_LOCALES,
  diffRootState,
  formatDatePref,
  formatTimePref,
  loadSetting,
  normalizeFontScale,
  optionKey,
  resolveCalendarPrefs,
  resolveIncreasedContrast,
  resolveLandingPath,
  resolveMotion,
  resolveReducedTransparency,
  resolveRootState,
  syncableSettingIds,
  type OsPreferences,
} from '../src'

const OS_REDUCE: OsPreferences = {
  prefersReducedMotion: true,
  prefersReducedTransparency: true,
  prefersMoreContrast: true,
}

describe('L3 registry entries', () => {
  it('are all registered with a default that validates', () => {
    for (const def of L3_SETTING_DEFS) {
      expect(SETTINGS_REGISTRY.get(def.id), def.id).toBe(def)
      expect(loadSetting(def, def.default).fellBack, def.id).toBe(false)
    }
  })
  it('have a label, description and every option in both languages', () => {
    for (const def of L3_SETTING_DEFS) {
      for (const locale of SUPPORTED_LOCALES) {
        const cat = CATALOGS[locale]
        expect(cat[def.labelKey], `${def.id} label ${locale}`).toBeTruthy()
        expect(cat[def.descriptionKey], `${def.id} description ${locale}`).toBeTruthy()
        if (def.type === 'enum') {
          for (const o of def.options ?? []) {
            expect(cat[optionKey(def, o)], `${def.id}:${o} ${locale}`).toBeTruthy()
          }
        }
      }
    }
  })
  it('keeps screen-dependent settings on the device and never syncs them', () => {
    const synced = new Set(syncableSettingIds(SETTINGS_REGISTRY))
    for (const id of [
      'appearance.editor-width',
      'appearance.reduced-motion',
      'appearance.reduced-transparency',
      'appearance.increased-contrast',
    ]) {
      expect(SETTINGS_REGISTRY.get(id)!.scope, id).toBe('device')
      expect(synced.has(id), id).toBe(false)
    }
    expect(synced.has('calendar.week-start')).toBe(true)
  })
  it('falls back to the default for a stored value outside the allowed set', () => {
    const def = SETTINGS_REGISTRY.get('appearance.font-scale')!
    expect(loadSetting(def, 'huge')).toEqual({ value: 'default', fellBack: true })
    expect(loadSetting(def, 7)).toEqual({ value: 'default', fellBack: true })
    expect(loadSetting(SETTINGS_REGISTRY.get('calendar.day-start-hour')!, 9).fellBack).toBe(true)
  })
  it('option keys are derived from the label key', () => {
    expect(optionKey({ labelKey: 'settings.x.y.label' }, 'z')).toBe('settings.x.y.option.z')
  })
})

describe('motion, transparency and contrast', () => {
  it('system follows the OS in both directions', () => {
    expect(resolveMotion('system', NO_OS_PREFERENCES).reduce).toBe(false)
    expect(resolveMotion('system', OS_REDUCE).reduce).toBe(true)
    expect(resolveReducedTransparency('system', OS_REDUCE)).toBe(true)
    expect(resolveIncreasedContrast('system', NO_OS_PREFERENCES)).toBe(false)
  })
  it('an explicit choice beats the OS', () => {
    expect(resolveMotion('reduce', NO_OS_PREFERENCES).reduce).toBe(true)
    expect(resolveMotion('allow', OS_REDUCE).reduce).toBe(false)
    expect(resolveReducedTransparency('off', OS_REDUCE)).toBe(false)
    expect(resolveReducedTransparency('on', NO_OS_PREFERENCES)).toBe(true)
    expect(resolveIncreasedContrast('on', NO_OS_PREFERENCES)).toBe(true)
    expect(resolveIncreasedContrast('off', OS_REDUCE)).toBe(false)
  })
  it('allow lifts only component animation, never large movement the OS asked to stop', () => {
    const m = resolveMotion('allow', OS_REDUCE)
    expect(m.reduce).toBe(false)
    expect(m.suppressLargeMotion).toBe(true)
    expect(resolveMotion('allow', NO_OS_PREFERENCES).suppressLargeMotion).toBe(false)
    expect(resolveMotion('reduce', NO_OS_PREFERENCES).suppressLargeMotion).toBe(true)
  })
  it('unknown values behave like system', () => {
    expect(resolveMotion('banana', OS_REDUCE).reduce).toBe(true)
    expect(resolveMotion(undefined, NO_OS_PREFERENCES).reduce).toBe(false)
    expect(resolveReducedTransparency(3, OS_REDUCE)).toBe(true)
  })
})

describe('root state', () => {
  it('maps defaults to a neutral page', () => {
    const s = resolveRootState({}, NO_OS_PREFERENCES)
    expect(s.attributes).toEqual({
      'data-lh-arabic-face': 'plex',
      'data-lh-font-scale': 'default',
      'data-lh-editor-width': 'default',
      'data-lh-motion': 'full',
      'data-lh-transparency': 'glass',
      'data-lh-contrast': 'normal',
    })
    expect(s.properties['--lh-font-scale']).toBe('1')
    expect(s.properties['--lh-editor-max']).toBe('720px')
  })
  it('scales text per step and keeps full width bounded by padding', () => {
    expect(
      resolveRootState({ fontScale: 'xlarge' }, NO_OS_PREFERENCES).properties['--lh-font-scale'],
    ).toBe('1.3')
    expect(FONT_SCALE_PERCENT.small).toBeLessThan(FONT_SCALE_PERCENT.default)
    const full = resolveRootState({ editorWidth: 'full' }, NO_OS_PREFERENCES)
    expect(full.properties['--lh-editor-max']).toBe('none')
    expect(full.properties['--lh-editor-pad']).toBe(`${EDITOR_MIN_INLINE_PADDING_PX}px`)
    expect(normalizeFontScale('bogus')).toBe('default')
  })
  it('every combination of the five inputs yields only owned attributes and properties', () => {
    const attrs = new Set<string>(ROOT_ATTRIBUTES)
    const props = new Set<string>(ROOT_PROPERTIES)
    let count = 0
    for (const fontScale of ['small', 'default', 'large', 'xlarge', 'junk'])
      for (const editorWidth of ['narrow', 'default', 'wide', 'full', 3])
        for (const reducedMotion of ['system', 'reduce', 'allow'])
          for (const reducedTransparency of ['system', 'on', 'off'])
            for (const increasedContrast of ['system', 'on', 'off'])
              for (const os of [NO_OS_PREFERENCES, OS_REDUCE]) {
                const s = resolveRootState(
                  { fontScale, editorWidth, reducedMotion, reducedTransparency, increasedContrast },
                  os,
                )
                for (const k of Object.keys(s.attributes)) expect(attrs.has(k)).toBe(true)
                for (const k of Object.keys(s.properties)) expect(props.has(k)).toBe(true)
                expect(Object.keys(s.attributes)).toHaveLength(ROOT_ATTRIBUTES.length)
                count++
              }
    expect(count).toBe(5 * 5 * 3 * 3 * 3 * 2)
  })
  it('diffs only what changed', () => {
    const a = resolveRootState({}, NO_OS_PREFERENCES)
    const b = resolveRootState({ reducedMotion: 'reduce' }, NO_OS_PREFERENCES)
    expect(diffRootState(a, b)).toEqual({
      attributes: { 'data-lh-motion': 'reduce' },
      properties: {},
    })
    expect(Object.keys(diffRootState(null, a).attributes)).toHaveLength(6)
    expect(diffRootState(a, a)).toEqual({ attributes: {}, properties: {} })
  })
})

describe('landing page', () => {
  it('defaults to today and offers the planner', () => {
    expect(resolveLandingPath(undefined)).toBe('/')
    expect(resolveLandingPath('planner')).toBe('/planner')
    expect(resolveLandingPath('nonsense')).toBe('/')
  })
  it('a notification deep link wins over every choice', () => {
    for (const c of ['today', 'planner', 'last_visited']) {
      expect(resolveLandingPath(c, { deepLink: '/review?card=3', lastVisited: '/notes' })).toBe(
        '/review?card=3',
      )
    }
    expect(resolveLandingPath('planner', { deepLink: '//evil.example' })).toBe('/planner')
  })
  it('last visited resolves at open time and falls back to today when gone', () => {
    expect(resolveLandingPath('last_visited', { lastVisited: '/notes?noteId=4' })).toBe(
      '/notes?noteId=4',
    )
    expect(
      resolveLandingPath('last_visited', {
        lastVisited: '/notes?noteId=4',
        isAvailable: () => false,
      }),
    ).toBe('/')
    expect(resolveLandingPath('last_visited', {})).toBe('/')
  })
  it('never reopens auth, share, api, settings or protocol-relative paths', () => {
    for (const p of [
      '/login',
      '/auth/callback',
      '/share/abc',
      '/s/abc',
      '/api/x',
      '/settings',
      '/settings/storage',
      '//x.y',
      'notes',
    ]) {
      expect(resolveLandingPath('last_visited', { lastVisited: p }), p).toBe('/')
    }
    // A path that merely starts with the same letters is fine.
    expect(resolveLandingPath('last_visited', { lastVisited: '/settingsish' })).toBe('/settingsish')
    expect(resolveLandingPath('last_visited', { lastVisited: '/sessions' })).toBe('/sessions')
  })
})

describe('calendar prefs resolver', () => {
  const cairo = 'Africa/Cairo'
  it('resolves auto from the locale and follows the device zone', () => {
    const p = resolveCalendarPrefs({}, 'en-US', cairo)
    expect(['sat', 'sun', 'mon']).toContain(p.weekStart)
    expect(p.zone).toBe(cairo)
    expect(p.followsDevice).toBe(true)
    expect(p.hijri).toBe('off')
    expect(p.dayStartHour).toBe(0)
    expect(p.dateOrder).toBe('auto')
    expect(p.timeCycle).toBe('auto')
  })
  it('an explicit start and weekend win', () => {
    const p = resolveCalendarPrefs(
      { weekStart: 'sat', weekendAuto: false, weekend: ['fri', 'sat'] },
      'en-US',
      cairo,
    )
    expect(p.weekStart).toBe('sat')
    expect(p.weekend).toEqual(['fri', 'sat'])
  })
  it('a saved valid zone wins and a stale one reads as the device zone', () => {
    expect(resolveCalendarPrefs({ timezone: 'Asia/Riyadh' }, 'en', cairo)).toMatchObject({
      zone: 'Asia/Riyadh',
      followsDevice: false,
    })
    expect(resolveCalendarPrefs({ timezone: 'Gone/Zone' }, 'en', cairo)).toMatchObject({
      zone: cairo,
      followsDevice: true,
    })
    expect(resolveCalendarPrefs({ timezone: 12 }, 'en', 'Bad/Device').zone).toBe('UTC')
  })
  it('clamps the day start and ignores junk', () => {
    expect(resolveCalendarPrefs({ dayStartHour: 40 }, 'en', cairo).dayStartHour).toBe(6)
    expect(
      resolveCalendarPrefs({ dayStartHour: 'x', dateFormat: 'zzz', timeFormat: 5 }, 'en', cairo),
    ).toMatchObject({
      dayStartHour: 0,
      dateOrder: 'auto',
      timeCycle: 'auto',
    })
  })
  it('the new Hijri setting wins; the legacy value only speaks while it is off', () => {
    expect(resolveCalendarPrefs({ legacyCalendar: 'hijri' }, 'ar', cairo).hijri).toBe('umalqura')
    expect(
      resolveCalendarPrefs({ hijri: 'civil', legacyCalendar: 'hijri' }, 'ar', cairo).hijri,
    ).toBe('civil')
    expect(
      resolveCalendarPrefs({ hijri: 'off', legacyCalendar: 'gregorian' }, 'ar', cairo).hijri,
    ).toBe('off')
  })
  it('formats dates in the chosen order and times in the chosen cycle', () => {
    const at = new Date('2026-03-04T15:05:00Z')
    const base = { zone: 'UTC' }
    expect(formatDatePref(at, { ...base, dateOrder: 'dmy' }, 'en')).toBe('04/03/2026')
    expect(formatDatePref(at, { ...base, dateOrder: 'mdy' }, 'en')).toBe('03/04/2026')
    expect(formatDatePref(at, { ...base, dateOrder: 'ymd' }, 'en')).toBe('2026-03-04')
    expect(formatDatePref(at, { ...base, dateOrder: 'auto' }, 'en')).toMatch(/Mar/)
    expect(formatTimePref(at, { ...base, timeCycle: '24h' }, 'en')).toBe('15:05')
    expect(formatTimePref(at, { ...base, timeCycle: '12h' }, 'en')).toMatch(/3:05\s?PM/i)
    // The zone moves the clock, not the instant.
    expect(formatTimePref(at, { zone: 'Asia/Riyadh', timeCycle: '24h' }, 'en')).toBe('18:05')
  })
})
