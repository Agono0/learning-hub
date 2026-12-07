/**
 * The surface panel answers with decisions, not with restated rules, and it used to compose those
 * answers in English. The answers are catalog keys now, so these tests assert the key each case
 * selects, the parameters and the lists a sentence renders, and that every key the panel can paint
 * exists in both languages - the panel's own chrome included.
 *
 * The tokens the rules return (a pane count, a scope name, a byte size) stay tokens: they are what
 * the code says, and inventing Arabic vocabulary for them would make the panel claim more than the
 * rules do.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import {
  defaultSurfaceCase,
  standingSurfaceRules,
  surfaceFacts,
  type SurfaceCase,
  type SurfaceFactPart,
} from '@/lib/platform-surface-facts'

const base: SurfaceCase = defaultSurfaceCase()

const part = (input: SurfaceCase, key: string): SurfaceFactPart => {
  const found = surfaceFacts(input).find((fact) => fact.key === key)
  if (!found) throw new Error(`no ${key} line`)
  return found
}

const full = (suffix: string): string => `platform.surface.${suffix}`

const holes = (sentence: string): string[] =>
  [...sentence.matchAll(/\{\s*(\w+)\s*[,}]/g)].map((match) => match[1])

const everyPart = (): SurfaceFactPart[] => [
  ...surfaceFacts(base),
  ...surfaceFacts({ ...base, platform: 'android', privateMode: true, modalOpen: true }),
  ...surfaceFacts({ ...base, platform: 'desktop', keepRunningInBackground: true }),
  ...surfaceFacts({ ...base, platform: 'ios', sideloadGrant: true, overMemoryBudget: true }),
  ...standingSurfaceRules(),
]

describe('the layout lines', () => {
  it('moves from one pane to two at 840 logical pixels and to three at 1280', () => {
    expect(part({ ...base, viewportWidth: 800 }, 'panes').valueParams?.layout).toBe('single')
    expect(part({ ...base, viewportWidth: 840 }, 'panes').valueParams?.layout).toBe('two-pane')
    expect(part({ ...base, viewportWidth: 1280 }, 'panes').valueParams?.layout).toBe('three-pane')
    expect(part(base, 'panes').labelParams?.width).toBe(base.viewportWidth)
  })

  it('mirrors both panes under RTL and leaves the content alone', () => {
    expect(part(base, 'rtl').valueKey).toBe('value.rtl.yes')
  })

  it('keeps state through a posture change and assumes no hinge', () => {
    const posture = part(base, 'posture')
    expect(posture.valueParams?.state).toBe('word.stateKept')
    expect(posture.valueParams?.hinge).toBe('word.noHinge')
    expect(String(posture.valueParams?.scope)).toContain('scene')
  })

  it('asks for persistence only when real data exists, and never in private mode', () => {
    expect(part({ ...base, hasRealData: false }, 'persistence').valueKey).toBe(
      'value.persistence.notAsked',
    )
    expect(part(base, 'persistence').valueKey).toBe('value.persistence.asked')
    expect(part({ ...base, privateMode: true }, 'persistence').valueKey).toBe(
      'value.persistence.notAsked',
    )
    expect(part(base, 'persistence').lists?.states.items.length).toBeGreaterThan(0)
  })

  it('names the quota percentage it warns under', () => {
    const quota = part(base, 'quota')
    expect(typeof quota.valueParams?.percent).toBe('number')
    expect(quota.lists?.pauses.joinKey).toBe('join.comma')
  })
})

describe('the window lines', () => {
  it('heads the geometry line with what the saved position did', () => {
    expect(part(base, 'geometry').labelKey).toBe('label.geometryVisible')
    const off = part({ ...base, savedWindowOffscreen: true }, 'geometry')
    expect(off.labelKey).toBe('label.geometryOff')
    expect(off.valueParams?.width).toBe(1200)
  })

  it('restores fullscreen only while its display is still connected', () => {
    expect(part({ ...base, savedFullscreen: true }, 'window-mode').valueKey).toBe(
      'value.windowMode.fullscreen',
    )
    expect(
      part({ ...base, savedFullscreen: true, savedDisplayConnected: false }, 'window-mode').valueKey,
    ).toBe('value.windowMode.fallback')
    expect(part(base, 'window-mode').valueKey).toBe('value.windowMode.normal')
  })

  it('answers a second launch in three ways, each its own key', () => {
    expect(part(base, 'second-launch').valueKey).toBe('value.secondLaunch.focus')
    expect(part({ ...base, secondLaunchState: 'running-locked' }, 'second-launch').valueKey).toBe(
      'value.secondLaunch.queue',
    )
    expect(part({ ...base, secondLaunchState: 'stale-marker' }, 'second-launch').valueKey).toBe(
      'value.secondLaunch.fresh',
    )
  })

  it('keeps the modal when one is open, and leaves fullscreen when none is', () => {
    expect(part(base, 'escape').valueKey).toBe('value.escape.fullscreen')
    expect(part({ ...base, modalOpen: true }, 'escape').valueKey).toBe('value.escape.modal')
    expect(part({ ...base, modalOpen: true }, 'escape').labelKey).toBe('label.escapeModal')
  })

  it('reads the close line from the tray setting', () => {
    expect(part(base, 'close').valueParams?.action).toBe('word.quits')
    expect(part({ ...base, keepRunningInBackground: true }, 'close').valueParams?.action).toBe(
      'word.keepsTray',
    )
    expect(part(base, 'close').lists?.tray.items.length).toBeGreaterThan(0)
  })
})

describe('the desktop lines', () => {
  it('reports the pairing server as the tokens the rules return', () => {
    const loopback = part(base, 'desktop-loopback')
    expect(loopback.valueParams?.port).toBeTypeOf('number')
    expect(String(loopback.valueParams?.token)).toMatch(/^word\.(syncs|neverLeaves)$/)
  })

  it('reports the idle read failure as a pair, never a guess', () => {
    const idle = part(base, 'desktop-idle')
    expect(String(idle.valueParams?.available)).toMatch(/true|false/)
    expect(idle.valueParams?.idleMs).toBeTypeOf('number')
  })

  it('marks whether shell and asset updates coordinate', () => {
    const update = standingSurfaceRules().find((fact) => fact.key === 'update-paths')
    expect(update?.valueKey).toMatch(/^value\.updatePaths\.(coordinate|race)$/)
  })
})

describe('the mobile lines', () => {
  it('answers haptics by build, and says so when the pattern is unavailable', () => {
    expect(part({ ...base, platform: 'android' }, 'haptics').valueKey).toBe(
      'value.haptics.available',
    )
    expect(part({ ...base, platform: 'web' }, 'haptics').valueKey).toBe('value.haptics.none')
  })

  it('installs sideloads only with the grant, and opens consent without it', () => {
    expect(part({ ...base, platform: 'android', sideloadGrant: true }, 'sideload').valueKey).toBe(
      'value.sideload.install',
    )
    expect(part({ ...base, platform: 'android' }, 'sideload').valueKey).toBe(
      'value.sideload.consent',
    )
  })

  it('joins the back order with the arrow the catalog owns', () => {
    expect(part(base, 'back').lists?.order.joinKey).toBe('join.arrow')
  })
})

describe('the webview lines', () => {
  it('trims caches over budget, and crashes when there is nothing to trim', () => {
    expect(part({ ...base, overMemoryBudget: true }, 'memory-pressure').valueKey).toBe(
      'value.memory.trim',
    )
    expect(
      part({ ...base, overMemoryBudget: true, cachesTrimmable: false }, 'memory-pressure').valueKey,
    ).toBe('value.memory.crash')
  })

  it('counts webview crashes through the catalog plural', () => {
    const crash = part({ ...base, webviewCrashes: 3 }, 'webview-crash')
    expect(crash.labelKey).toBe('label.webviewCrash')
    expect(crash.labelParams?.count).toBe(3)
  })
})

describe('the shell lines', () => {
  it('adds the fullscreen help only on the tab shell', () => {
    const tab = part(base, 'shell-fullscreen')
    const desktop = part({ ...base, platform: 'desktop' }, 'shell-fullscreen')
    expect(tab.valueKey).toBe('value.shellFullscreen.help')
    expect(desktop.valueKey).toBe('value.shellFullscreen')
    expect(desktop.lists?.leaves.joinKey).toBe('join.orThe')
  })

  it('names the conflict a remap refused, when there is one', () => {
    const shortcuts = part(base, 'shell-shortcuts')
    expect(shortcuts.valueKey).toBe('value.shellShortcuts.named')
    expect(shortcuts.valueParams?.conflict).toBeTruthy()
  })

  it('heads the tray line by shell', () => {
    expect(part(base, 'shell-tray-widget').labelKey).toBe('label.shellTrayOther')
    expect(part({ ...base, platform: 'desktop' }, 'shell-tray-widget').labelKey).toBe(
      'label.shellTrayDesktop',
    )
  })

  it('keeps the parity statement out of the panel as a key', () => {
    expect(en['platform.surface.chrome.parityStatement']).toBeTruthy()
    expect(ar['platform.surface.chrome.parityStatement']).toBeTruthy()
  })
})

describe('the catalog behind the panel', () => {
  const keysOf = (): string[] => {
    const out: string[] = []
    for (const fact of everyPart()) {
      out.push(full(fact.labelKey), full(fact.valueKey))
      for (const [name, value] of Object.entries(fact.valueParams ?? {})) {
        if (typeof value === 'string' && value.startsWith('word.')) out.push(full(value))
        void name
      }
      for (const list of Object.values(fact.lists ?? {})) {
        out.push(full(list.joinKey))
        for (const item of list.items) if (item.key) out.push(full(item.key))
      }
    }
    return out
  }

  it('has every key the panel can paint, in both languages', () => {
    const missingEn = keysOf().filter((key) => !(key in en))
    const missingAr = keysOf().filter((key) => !(key in ar))
    expect({ missingEn, missingAr }).toEqual({ missingEn: [], missingAr: [] })
  })

  it('hands every sentence exactly the parameters it asks for', () => {
    const short: string[] = []
    for (const fact of everyPart()) {
      const supplied = new Set([
        ...Object.keys(fact.valueParams ?? {}),
        ...Object.keys(fact.lists ?? {}),
      ])
      for (const hole of holes(en[full(fact.valueKey)] ?? '')) {
        if (!supplied.has(hole)) short.push(`${fact.key}.${fact.valueKey}: ${hole}`)
      }
      const labelSupplied = new Set(Object.keys(fact.labelParams ?? {}))
      for (const hole of holes(en[full(fact.labelKey)] ?? '')) {
        if (!labelSupplied.has(hole)) short.push(`${fact.key}.${fact.labelKey}: ${hole}`)
      }
    }
    expect(short).toEqual([])
  })

  it('writes the counting labels as six-form Arabic plurals', () => {
    for (const key of ['label.webviewCrash', 'label.shells']) {
      const sentence = ar[full(key)] ?? ''
      for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        expect(sentence, `${key} is missing the ${form} form`).toContain(`${form} {`)
      }
    }
  })

  it('keeps Latin words out of the Arabic', () => {
    // Names of platforms and directives stay as they are: they are the string the platform or the
    // browser looks for, and a translated one would be a different string.
    const allowed = new Set([
      'iOS',
      'Android',
      'macOS',
      'Gatekeeper',
      'HTTP',
      'open',
      'window',
      'unsafe-eval',
      'available',
      'window.open',
    ])
    const stray: string[] = []
    for (const key of Object.keys(en).filter((key) => key.startsWith('platform.surface.'))) {
      const text = (ar[key] ?? '')
        .replace(/\{[^{}]*\}/g, ' ')
        .replace(/\{[^{}]*\}/g, ' ')
        .replace(/\b(plural|zero|one|two|few|many|other|count)\b/g, ' ')
      for (const word of text.match(/[A-Za-z][A-Za-z.-]{1,}/g) ?? []) {
        if (!allowed.has(word)) stray.push(`${key}: ${word}`)
      }
    }
    expect(stray).toEqual([])
  })
})
