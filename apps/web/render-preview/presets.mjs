/**
 * The 20 shots the harness knew how to take, described once (RV-10).
 *
 * Each preset is one of the old `shoot-*.cjs` runners (or `nav-shoot.cjs`, `page-shots.cjs`,
 * `measure-contrast.cjs`), expressed as data for `shoot.mjs`: the shell, the states, the widths, the
 * mode handling and the probe that made the shot worth taking. The old file is kept as a thin
 * wrapper, so every path `RUN.md`, `docs/renders` and the wiring backlog name still works; the shot
 * itself lives here.
 *
 * Two things the ports deliberately change, both from RV-10:
 *
 * - `shoot-admin.cjs`, `shoot-capacity.cjs`, `shoot-exam-a11y.cjs` and `shoot-tax.cjs` shot 390 (or
 *   1280 only) and never 360, the narrowest width the app ships to. Every preset here shoots 360 and
 *   1280.
 * - `/schedule` had an entry, a shell and no runner. The `schedule` preset is that runner.
 *
 * Widths are `{width, height}` pairs, themes are `light`/`dark`, and a state's `query` may be a
 * string template (`{state}`, `{theme}`) or a function of the state and the theme, which is how the
 * shells that read the mode from the URL keep doing it.
 */
import path from 'node:path'
import { measureInPage } from './planner-probe.mjs'

/** Await one step of a driver and, if it never happens, fail naming the step instead of a bare timeout. */
async function step(label, promise, ms = 8000) {
  let timer
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`driver step never happened: ${label}`)), ms)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

/** The eight shells `entry.tsx` writes, four panels in two languages. */
const DIAGNOSTIC_SHELLS = [
  'diagnostics-platform-server',
  'diagnostics-panel',
  'inbox-digest',
  'notifications',
].flatMap((name) =>
  ['en', 'ar'].map((variant) => ({ label: `${name}-${variant}`, page: `${name}-${variant}.html` })),
)

/** Both phone cases the navigation shoot used, at the width the app's own tab bar is drawn for. */
const NAV_LOCALE = process.env.NAV_LOCALE === 'en' ? 'en' : 'ar'

const AR = {
  aids: 'تسهيلات الوصول',
  submit: 'تسليم الورقة',
  start: 'ابدأ جلسة',
  fail: 'يحتاج إصلاحًا',
}

/** Latin words that must not appear on an Arabic screen; the app's own name and keys are excluded. */
const ENGLISH_ON_AN_ARABIC_SCREEN = [
  'Accessibility aids',
  'Submit paper',
  'answered',
  'Keyboard:',
  'Start session',
]

const SETTINGS_POPULATED_ROUTES = [
  'capture',
  'privacy',
  'storage',
  'devices',
  'security',
  'billing',
  'developer',
]

function settingsPopulated(extra) {
  return {
    readOnly: true,
    page: 'settings-states.html',
    states: SETTINGS_POPULATED_ROUTES.flatMap((route) =>
      ['en', 'ar'].map((lang) => ({
        label: `${route}-${lang}`,
        query: `route=${route}&lang=${lang}&pathname=/settings/${route}`,
      })),
    ),
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    // `both`, not `atelier`: the default drops `data-theme` for the light frame, which removes the
    // palette block and leaves every primary button on Tailwind's literal indigo. The app always sets
    // the attribute, so this is a harness-only fault, and it made every light frame lie about the accent.
    themeMode: 'both',
    settle: 900,
    name: 'settings-populated-{state}-{width}-{theme}.png',
    ...extra,
    probe: (page) =>
      page.evaluate(() => {
        const text = document.body.innerText || ''
        const box = (el) => el.getBoundingClientRect()
        const small = [
          ...document.querySelectorAll('button,a[href],input,select,[role=switch],[role=button]'),
        ]
          .filter(
            (el) =>
              box(el).width > 0 &&
              box(el).height > 0 &&
              (box(el).height < 44 || box(el).width < 44),
          )
          .map(
            (el) =>
              `${el.tagName.toLowerCase()}:${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)}:${Math.round(box(el).width)}x${Math.round(box(el).height)}`,
          )
        const clipped = [...document.querySelectorAll('body *')]
          .filter(
            (el) =>
              el.children.length === 0 &&
              el.scrollWidth > el.clientWidth + 1 &&
              getComputedStyle(el).overflow !== 'visible',
          )
          .slice(0, 10)
          .map((el) => (el.textContent || '').trim().slice(0, 40))
        return {
          lang: document.documentElement.lang,
          chars: text.length,
          unmatched: window.__unmatched || [],
          latin: (
            (document.documentElement.lang === 'ar' &&
              text.match(/[A-Za-z][A-Za-z0-9 ,.'()\/-]{3,}/g)) ||
            []
          ).slice(0, 25),
          smallCount: small.length,
          small: small.slice(0, 12),
          clipped,
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
        }
      }),
  }
}

/**
 * The drawn fill against aria-valuenow is the machine check, and it is checked in the shape the bar
 * is drawn in. A continuous bar has one child, the fill, and its width over the track must equal
 * `aria-valuenow`. A step indicator has one mark per step with one of them current, so there is no
 * fill fraction to measure: measuring its first mark instead reported the same 17% at every step,
 * which is how the arena page carried a real announcement defect under a constant "drawn 17%" line.
 * What is checked there is that one mark is current and that the announcement states the scale in
 * words, which a bare number does not. The numbers printed near a bar are in the probe (`printed`)
 * for the person reading the shot; an ancestor can hold other panels' numbers, so they are read by
 * eye, not failed on.
 */
/** Raw keys, direction, Latin words on an Arabic page, and every progress bar against its number. */
export const SCREEN_PROBE_SOURCE = () => {
  const text = document.getElementById('screen')?.innerText || ''
  const rawKeys = [
    ...new Set(text.match(/\b[a-z][a-zA-Z0-9]*(?:\.[a-z][a-zA-Z0-9]*){2,}\b/g) || []),
  ]
  const ar = document.documentElement.lang === 'ar'
  const latinWords = ar ? [...new Set(text.match(/\b[A-Za-z]{4,}\b/g) || [])].slice(0, 25) : []
  const bars = [...document.querySelectorAll('[role="progressbar"]')].map((bar) => {
    const now = Number(bar.getAttribute('aria-valuenow'))
    const fill = bar.firstElementChild
    const track = bar.getBoundingClientRect().width
    const drawn =
      fill && track > 0 ? Math.round((fill.getBoundingClientRect().width / track) * 100) : null
    // A row of marks: the current one is the mark whose background differs from the rest.
    const marks = [...bar.children]
    const colours = marks.map((mark) => getComputedStyle(mark).backgroundColor)
    const counts = colours.reduce((acc, colour) => {
      acc[colour] = (acc[colour] || 0) + 1
      return acc
    }, {})
    const rest = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0]
    const currentIndex = colours.length > 1 ? colours.findIndex((c) => c !== rest) : -1
    const valuetext = bar.getAttribute('aria-valuetext') || ''
    const said = (valuetext.match(/[0-9]+/g) || []).map(Number)
    let printed = []
    let node = bar.parentElement
    for (let i = 0; i < 4 && node && printed.length === 0; i++, node = node.parentElement) {
      const nodeText = node.innerText || ''
      printed = [
        ...[...nodeText.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map((m) => Number(m[1])),
        // "a / b" and "a of b" are the same number written as a fraction.
        ...[...nodeText.matchAll(/(\d+)\s*(?:\/|of|من)\s*(\d+)/g)].map((m) =>
          Math.round((Number(m[1]) / Math.max(1, Number(m[2]))) * 100),
        ),
      ]
      if (node.id === 'screen') break
    }
    return {
      now,
      min: Number(bar.getAttribute('aria-valuemin')),
      max: Number(bar.getAttribute('aria-valuemax')),
      drawn,
      marks: marks.length,
      currentIndex,
      valuetext,
      announcedNow: said[0] ?? null,
      announcedMax: said[1] ?? null,
      printed: printed.slice(0, 6),
      label: bar.getAttribute('aria-label') || '',
    }
  })
  return {
    rootEmpty: text.trim().length === 0,
    textLen: text.length,
    dir: document.documentElement.dir,
    lang: document.documentElement.lang,
    rawKeys,
    latinWordsOnArabic: latinWords,
    bars,
  }
}
/** One bar, checked in the shape it is drawn in. */
export const barChecks = (bar) => {
  if (bar.marks > 1) {
    if (!bar.valuetext) {
      return [
        `a ${bar.marks} mark step indicator says ${bar.now} of ${bar.max} with no aria-valuetext, so a screen reader reads the number without its scale`,
      ]
    }
    if (bar.announcedNow !== bar.now || bar.announcedMax !== bar.max) {
      return [
        `step indicator announces "${bar.valuetext}" but its value is ${bar.now} of ${bar.max}`,
      ]
    }
    return bar.currentIndex < 0 ? [`a ${bar.marks} mark step indicator draws no current step`] : []
  }
  return bar.drawn === null || Math.abs(bar.drawn - bar.now) > 1
    ? [`bar drawn ${bar.drawn}% but aria-valuenow ${bar.now}`]
    : []
}
const SCREEN_CHECK = (probe) => [
  ...(probe.rootEmpty ? ['screen rendered nothing'] : []),
  ...(probe.rawKeys.length ? [`raw keys visible: ${probe.rawKeys.join(', ')}`] : []),
  ...probe.bars.flatMap(barChecks),
]

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const PRESETS = {
  /** The two presets below shoot with `themeMode: 'both'`: `app/layout.tsx:117` sets `data-theme="atelier"`
   * unconditionally, so a frame without the attribute is a palette the app never paints. The older
   * note in RUN.md that a light shot should drop it is stale. */
  'online-hub': {
    readOnly: true,
    page: 'online-hub.html',
    states: [
      { label: 'rooms-en', query: 'lang=en&tab=rooms' },
      { label: 'rooms-ar', query: 'lang=ar&tab=rooms' },
      { label: 'library-ar', query: 'lang=ar&tab=library' },
      { label: 'clans-ar', query: 'lang=ar&tab=guilds' },
      { label: 'buddies-en', query: 'lang=en&tab=buddies' },
    ],
    widths: [{ width: 390, height: 900 }],
    themes: ['light', 'dark'],
    themeMode: 'both',
    settle: 1400,
    name: 'online-hub-{state}-{width}-{theme}.png',
  },

  'share-reader': {
    readOnly: true,
    page: 'share-reader.html',
    states: [
      { label: 'viewer', query: 'lang=en&role=viewer' },
      { label: 'viewer-ar', query: 'lang=ar&role=viewer' },
      { label: 'commenter', query: 'lang=en&role=commenter' },
    ],
    widths: [{ width: 390, height: 900 }],
    themes: ['light', 'dark'],
    themeMode: 'both',
    settle: 600,
    name: 'share-reader-{state}-{width}-{theme}.png',
  },

  discussion: {
    readOnly: true,
    page: 'discussion.html',
    states: [
      { label: 'learner', query: 'as=learner&lang=en' },
      { label: 'learner-ar', query: 'as=learner&lang=ar' },
      { label: 'teacher', query: 'as=teacher&lang=en' },
      { label: 'teacher-ar', query: 'as=teacher&lang=ar' },
      { label: 'empty', query: 'as=empty&lang=en' },
    ],
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 900,
    name: 'discussion-{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const panel = document.querySelector('[data-testid="lesson-discussion"]')
        const text = panel?.textContent || ''
        const box = (el) => el.getBoundingClientRect()
        const small = [...(panel?.querySelectorAll('button,input,select,textarea') || [])]
          .filter((el) => box(el).width > 0 && (box(el).height < 44 || box(el).width < 44))
          .map(
            (el) =>
              `${el.tagName.toLowerCase()}:${(el.textContent || '').trim().slice(0, 20)}:${Math.round(box(el).width)}x${Math.round(box(el).height)}`,
          )
        const overflowing = [...(panel?.querySelectorAll('*') || [])]
          .filter(
            (el) =>
              el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible',
          )
          .slice(0, 6)
          .map((el) => (el.textContent || '').trim().slice(0, 30))
        return {
          lang: document.documentElement.lang,
          dir: document.documentElement.dir,
          chars: text.length,
          rawKeys: [...new Set(text.match(/\blmsd\.[a-z0-9.-]+/g) || [])].slice(0, 10),
          latinOnArabic:
            document.documentElement.lang === 'ar'
              ? [...new Set(text.match(/\b[A-Za-z]{4,}\b/g) || [])].slice(0, 20)
              : [],
          small: small.slice(0, 8),
          overflowing,
          moderator: Boolean(document.querySelector('[data-testid="discussion-moderator"]')),
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
        }
      }),
  },

  diagnostics: {
    readOnly: true,
    legacy: 'shoot.cjs',
    page: 'diagnostics-platform-server-en.html',
    states: DIAGNOSTIC_SHELLS,
    widths: [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'class',
    colorScheme: true,
    settle: 0,
    name: 'render-{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => ({
        // A key that reached the screen instead of its sentence is the failure these panels exist to
        // show, so the raw keys are part of the probe.
        rawKeys: (document.body.innerText.match(/\bc6\.[a-zA-Z0-9_.]+/g) || []).slice(0, 6),
        bodyHeight: document.body.scrollHeight,
        sticky: [...document.querySelectorAll('*')]
          .filter((el) => ['sticky', 'fixed'].includes(getComputedStyle(el).position))
          .map((el) => ({
            tag: el.tagName,
            pos: getComputedStyle(el).position,
            cls: (el.className || '').toString().slice(0, 60),
          }))
          .slice(0, 8),
        sections: document.querySelectorAll('section').length,
      })),
  },

  admin: {
    readOnly: true,
    legacy: 'shoot-admin.cjs',
    page: 'admin.html',
    // Was 390 and 1280; the phone width the app ships to is 360.
    widths: [
      { width: 360, height: 800 },
      { width: 1280, height: 900 },
    ],
    // One pass, no mode: the console reads its own settings, and the old runner never set a theme.
    themes: ['light'],
    themeMode: 'none',
    settle: 1800,
    name: 'settings-admin-{width}.png',
    probe: (page) =>
      page.evaluate(() => {
        const heads = [...document.querySelectorAll('h1,h2,h3')]
          .map((heading) => (heading.textContent || '').trim().slice(0, 40))
          .filter(Boolean)
        const counts = {}
        for (const url of window.__fetchLog || []) {
          const key = String(url).split('?')[0]
          counts[key] = (counts[key] || 0) + 1
        }
        return {
          headings: heads.slice(0, 16),
          // An empty root is the bundle having thrown before it rendered, which no heading shows.
          rootEmpty: (document.getElementById('root').innerHTML || '').length < 50,
          fetches: counts,
          total: (window.__fetchLog || []).length,
        }
      }),
  },

  // S40: the console in Arabic (`?lang=ar`), same stub answers, RTL.
  'admin-ar': {
    readOnly: true,
    page: 'admin.html',
    states: [{ label: 'ar', query: 'lang=ar' }],
    // Was 390 and 1280; the phone width the app ships to is 360.
    widths: [
      { width: 360, height: 800 },
      { width: 1280, height: 900 },
    ],
    // One pass, no mode: the console reads its own settings, and the old runner never set a theme.
    themes: ['light'],
    themeMode: 'none',
    settle: 1800,
    name: 'settings-admin-ar-{width}.png',
    probe: (page) =>
      page.evaluate(() => {
        const heads = [...document.querySelectorAll('h1,h2,h3')]
          .map((heading) => (heading.textContent || '').trim().slice(0, 40))
          .filter(Boolean)
        const counts = {}
        for (const url of window.__fetchLog || []) {
          const key = String(url).split('?')[0]
          counts[key] = (counts[key] || 0) + 1
        }
        return {
          headings: heads.slice(0, 16),
          // An empty root is the bundle having thrown before it rendered, which no heading shows.
          rootEmpty: (document.getElementById('root').innerHTML || '').length < 50,
          fetches: counts,
          total: (window.__fetchLog || []).length,
        }
      }),
  },

  capacity: {
    readOnly: true,
    legacy: 'shoot-capacity.cjs',
    page: 'capacity.html',
    widths: [
      { width: 360, height: 800 },
      { width: 1280, height: 900 },
    ],
    themes: ['light'],
    themeMode: 'none',
    settle: 1800,
    name: 'diagnostics-capacity-{width}.png',
    probe: (page) =>
      page.evaluate(() => {
        const heads = [...document.querySelectorAll('h1,h2,h3')]
          .map((heading) => (heading.textContent || '').trim().slice(0, 40))
          .filter(Boolean)
        const counts = {}
        for (const url of window.__fetchLog || []) {
          const key = String(url).split('?')[0]
          counts[key] = (counts[key] || 0) + 1
        }
        return {
          headings: heads.slice(0, 16),
          rootEmpty: (document.getElementById('root').innerHTML || '').length < 50,
          fetches: counts,
          total: (window.__fetchLog || []).length,
        }
      }),
  },

  tax: {
    readOnly: true,
    legacy: 'shoot-tax.cjs',
    page: 'tax.html',
    widths: [
      { width: 360, height: 800 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    // The panel follows `prefers-color-scheme`; it sets no class, so the mode is the media query.
    themeMode: 'none',
    colorScheme: true,
    settle: 1200,
    name: 'tax-panel-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const panel = document.querySelector('.panel')
        const box = panel?.getBoundingClientRect()
        return {
          heading: (panel?.querySelector('h2,h3')?.textContent || '').trim(),
          panelWidth: box ? Math.round(box.width) : null,
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          text: (panel?.textContent || '').replace(/\s+/g, ' ').slice(0, 220),
        }
      }),
  },

  'exam-a11y': {
    readOnly: true,
    legacy: 'shoot-exam-a11y.cjs',
    page: 'exam-a11y.html',
    states: [
      {
        label: 'sitting',
        query: 'screen=sitting',
        vars: { screen: 'sitting' },
        waitFor: '[data-testid="exam-sitting"]',
      },
      { label: 'profiles', query: 'screen=profiles', vars: { screen: 'profiles' } },
    ],
    // The old runner shot sitting at 1280 and 390 and profiles at 1280; this shoots both screens at
    // both widths in both modes, which is the pair the sheet's animation and the map's cells need.
    widths: [
      { width: 360, height: 1100 },
      { width: 1280, height: 1100 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    rtl: true,
    reducedMotion: 'reduce',
    settle: 0,
    name: 'exam-a11y-{state}-{width}-{theme}.png',
    probe: (page, ctx) =>
      page.evaluate((screen) => {
        const text = (document.body.innerText || '').replace(/\s+/g, ' ')
        if (screen !== 'sitting') return { bodyText: text.slice(0, 300) }
        const sitting = document.querySelector('[data-testid="exam-sitting"]')
        const summary = document.querySelector('[data-testid="exam-map-summary"]')
        const group = document.querySelector('[data-testid="exam-question-group"]')
        const submit = document.querySelector('[data-testid="exam-submit"]')
        const cell = document.querySelector('[role="tablist"] button')
        const box = cell?.getBoundingClientRect()
        return {
          heading: (document.querySelector('h1')?.textContent || '').trim(),
          summary: (summary?.textContent || '').replace(/\s+/g, ' ').trim(),
          groupLabel: group?.getAttribute('aria-label') || null,
          submit: (submit?.textContent || '').trim(),
          cells: box ? { w: Math.round(box.width), h: Math.round(box.height) } : null,
          bodyText: (sitting?.textContent || '').replace(/\s+/g, ' ').slice(0, 2000),
          english: text.slice(0, 4000),
        }
      }, ctx.state.vars.screen),
    afterShot: async (page, ctx) => {
      const probe = {}
      if (ctx.state.vars.screen === 'sitting') {
        // The aids sheet animates in; the shot is taken after the fade so a panel is not photographed
        // half-transparent.
        await page.getByRole('button', { name: AR.aids }).click()
        await page.waitForSelector('[role="dialog"]')
        await page.waitForTimeout(600)
        probe.panelBg = await page
          .locator('[role="dialog"] .sheet-panel')
          .evaluate((el) => getComputedStyle(el).backgroundColor)
        probe.aidsPanel = await page.locator('[role="dialog"]').innerText()
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({
          path: ctx.shotPath('exam-a11y-aids-{width}-{theme}.png'),
          fullPage: true,
        })
        return { probe }
      }
      await page.getByRole('button', { name: AR.start }).first().waitFor()
      await page.getByRole('button', { name: AR.start }).first().click()
      await page.waitForSelector('[data-testid="exam-self-check"]')
      await page.waitForTimeout(600)
      probe.startPanelBg = await page
        .locator('[role="dialog"] .sheet-panel')
        .evaluate((el) => getComputedStyle(el).backgroundColor)
      probe.selfCheck = await page.locator('[data-testid="exam-self-check"]').innerText()
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path: ctx.shotPath('exam-a11y-pre-start-{width}-{theme}.png'),
        fullPage: true,
      })
      await page.getByRole('button', { name: AR.fail }).first().click()
      await page.waitForTimeout(150)
      probe.selfCheckAfter = await page.locator('[data-testid="exam-self-check"]').innerText()
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path: ctx.shotPath('exam-a11y-pre-start-failed-{width}-{theme}.png'),
        fullPage: true,
      })
      return { probe }
    },
    check: (probe, ctx) => {
      const failures = []
      if (ctx.state.vars.screen !== 'sitting') {
        if (!(probe.selfCheck || '').includes('لم يُفحص'))
          failures.push('the self-check does not state that nothing has been checked yet')
        if (!(probe.selfCheckAfter || '').includes('شغّل قارئ الشاشة'))
          failures.push('a failed check shows no fix')
        if (/rgba\([^)]*,\s*0?\.[0-9]+\)/.test(probe.startPanelBg || ''))
          failures.push('the start sheet background is translucent')
        return failures
      }
      if (!(probe.summary || '').includes('تمت إجابتها'))
        failures.push('the map does not state its counts in Arabic')
      if (!(probe.groupLabel || '').includes('السؤال'))
        failures.push('the question has no Arabic group label')
      if (!(probe.submit || '').includes(AR.submit)) failures.push('submit is not the Arabic label')
      if (!(probe.bodyText || '').includes('Ctrl+Enter'))
        failures.push('the submit shortcut is not shown')
      if (!(probe.bodyText || '').includes('لوحة المفاتيح'))
        failures.push('the keyboard hint is not shown')
      if (!probe.cells || probe.cells.h < 44)
        failures.push(`a map cell is ${probe.cells?.h ?? 0}px tall, under the 44px minimum`)
      if (!(probe.aidsPanel || '').includes('الوقت الإضافي'))
        failures.push('the aids panel does not say extra time is not its call')
      if (/rgba\([^)]*,\s*0?\.[0-9]+\)/.test(probe.panelBg || ''))
        failures.push('the panel background is translucent')
      for (const phrase of ENGLISH_ON_AN_ARABIC_SCREEN) {
        if ((probe.english || '').includes(phrase))
          failures.push(`English on the Arabic screen: "${phrase}"`)
      }
      return failures
    },
  },

  billing: {
    readOnly: true,
    legacy: 'shoot-billing.cjs',
    page: 'billing.html',
    widths: [
      { width: 1280, height: 900 },
      { width: 360, height: 800 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'none',
    colorScheme: true,
    settle: 1200,
    name: 'billing-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const sections = [...document.querySelectorAll('section')].map((section) => ({
          heading: (section.querySelector('h2,h3')?.textContent || '').trim().slice(0, 48),
          w: Math.round(section.getBoundingClientRect().width),
        }))
        return {
          sectionCount: sections.length,
          sections,
          // Anything scrolling inside itself: the panel that holds a wide table is allowed to, a
          // section that does is a layout that did not fit.
          wide: [...document.querySelectorAll('*')]
            .filter((el) => el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0)
            .slice(0, 6)
            .map((el) => ({
              tag: el.tagName,
              cls: (el.className || '').toString().slice(0, 50),
              scrollW: el.scrollWidth,
              clientW: el.clientWidth,
            })),
          rawKeys: (document.body.innerText.match(/\bbilling\.[a-zA-Z0-9_.]+/g) || []).slice(0, 6),
          emptyish: /No quotes|No invoices|No claims|not configured|Loading/i.test(
            document.body.innerText,
          ),
        }
      }),
  },

  // RV-3: every /settings/* route's own default export, inside AppShell's content box.
  settings: {
    // Not `readOnly`, because two of these screens read their data over POST rather than GET:
    // PlatformOutboxSection posts /api/platform/runtime (PlatformOutboxSection.tsx:63) and
    // PlatformLinksPanel posts /api/platform/capabilities (PlatformLinksPanel.tsx:64, :84, :106).
    // The wire recorder sees those as writes, so the preset declares them and stops claiming it makes
    // no write claim. Declaring the endpoint does not change the app's API shape; that alternative is
    // a lead's call and is left in #5186.
    writes: [
      { state: 'platform-runtime', method: 'POST', path: '/api/platform/runtime' },
      { state: 'platform-intake', method: 'POST', path: '/api/platform/capabilities' },
    ],
    page: 'settings-503.html',
    states: [
      { label: 'about', query: 'route=about', vars: { route: 'about' } },
      { label: 'account', query: 'route=account', vars: { route: 'account' } },
      { label: 'admin', query: 'route=admin', vars: { route: 'admin' } },
      { label: 'billing', query: 'route=billing', vars: { route: 'billing' } },
      { label: 'browser', query: 'route=browser', vars: { route: 'browser' } },
      { label: 'capture', query: 'route=capture', vars: { route: 'capture' } },
      { label: 'compliance', query: 'route=compliance', vars: { route: 'compliance' } },
      { label: 'deletions', query: 'route=deletions', vars: { route: 'deletions' } },
      { label: 'developer', query: 'route=developer', vars: { route: 'developer' } },
      { label: 'device', query: 'route=device', vars: { route: 'device' } },
      { label: 'devices', query: 'route=devices', vars: { route: 'devices' } },
      { label: 'direction', query: 'route=direction', vars: { route: 'direction' } },
      { label: 'log-redaction', query: 'route=log-redaction', vars: { route: 'log-redaction' } },
      { label: 'performance', query: 'route=performance', vars: { route: 'performance' } },
      {
        label: 'platform-failures',
        query: 'route=platform-failures',
        vars: { route: 'platform-failures' },
      },
      {
        label: 'platform-intake',
        query: 'route=platform-intake',
        vars: { route: 'platform-intake' },
      },
      {
        label: 'platform-runtime',
        query: 'route=platform-runtime',
        vars: { route: 'platform-runtime' },
      },
      { label: 'policy', query: 'route=policy', vars: { route: 'policy' } },
      { label: 'privacy', query: 'route=privacy', vars: { route: 'privacy' } },
      { label: 'residency', query: 'route=residency', vars: { route: 'residency' } },
      { label: 'security', query: 'route=security', vars: { route: 'security' } },
      { label: 'shortcuts', query: 'route=shortcuts', vars: { route: 'shortcuts' } },
      { label: 'storage', query: 'route=storage', vars: { route: 'storage' } },
      { label: 'sub-processors', query: 'route=sub-processors', vars: { route: 'sub-processors' } },
      { label: 'support', query: 'route=support', vars: { route: 'support' } },
      { label: 'telemetry', query: 'route=telemetry', vars: { route: 'telemetry' } },
      { label: 'updates', query: 'route=updates', vars: { route: 'updates' } },
      { label: 'vault-erasure', query: 'route=vault-erasure', vars: { route: 'vault-erasure' } },
      { label: 'vault-metadata', query: 'route=vault-metadata', vars: { route: 'vault-metadata' } },
      { label: 'windows', query: 'route=windows', vars: { route: 'windows' } },
    ],
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 900,
    name: 'settings-{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => ({
        text: (document.body.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 160),
        chars: (document.body.innerText || '').length,
        rawKeys: (
          (document.body.innerText || '').match(
            /\b[a-z][a-z0-9-]*(\.[a-z][A-Za-z0-9-]*){1,4}\b/g,
          ) || []
        ).slice(0, 6),
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      })),
  },
  // The main /settings page itself (every section on one route, unlike the /settings/* subroutes
  // above), scrolled to Appearance: the GPU acceleration row in English and Arabic, at phone and
  // desktop width. English and Arabic are separate states because ?lang= seeds the stored locale
  // the way the app does. Not full-page: the point is the section a person lands on.
  'settings-appearance': {
    readOnly: true,
    page: 'settings-main.html',
    states: [
      { label: 'en', query: 'lang=en&section=appearance.gpu-acceleration&center=1' },
      { label: 'ar', query: 'lang=ar&section=appearance.gpu-acceleration&center=1' },
      {
        label: 'en-section',
        query: 'lang=en&section=settings-appearance-lane',
      },
      {
        label: 'ar-section',
        query: 'lang=ar&section=settings-appearance-lane',
      },
    ],
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 900,
    fullPage: false,
    name: 'settings-appearance-{state}-{width}-{theme}.png',
  },
  // S39: seven /settings/* routes with populated stub answers (settings-states.html), English and
  // Arabic, and the same at reduced motion. Probe: unmatched API calls, Latin runs on the Arabic
  // screens, and visible controls under 44px.
  'settings-populated': settingsPopulated({}),
  'settings-populated-reduced': settingsPopulated({ reducedMotion: 'reduce' }),
  // 360 only, as a touch device: the 44px targets are `[@media(pointer:coarse)]` rules, so a mouse shot
  // cannot judge them.
  'settings-populated-touch': settingsPopulated({
    touch: true,
    widths: [{ width: 360, height: 900 }],
    themes: ['light'],
    name: 'settings-populated-touch-{state}-{width}-{theme}.png',
  }),
  'billing-screen': {
    readOnly: true,
    legacy: 'shoot-billing-screen.cjs',
    page: 'billing-screen.html',
    states: [
      {
        label: 'billing-empty',
        query: 'screen=billing&state=empty',
        vars: { screen: 'billing', view: 'empty' },
      },
      {
        label: 'billing-populated',
        query: 'screen=billing&state=populated',
        vars: { screen: 'billing', view: 'populated' },
      },
      {
        label: 'billing-populated-ar',
        query: 'screen=billing&state=populated&lang=ar',
        vars: { screen: 'billing', view: 'populated-ar' },
      },
      {
        label: 'billing-refused',
        query: 'screen=billing&state=refused',
        vars: { screen: 'billing', view: 'refused' },
      },
      {
        label: 'settings-locked',
        query: 'screen=settings&state=locked',
        vars: { screen: 'settings', view: 'locked' },
      },
      {
        label: 'settings-editable',
        query: 'screen=settings&state=editable',
        vars: { screen: 'settings', view: 'editable' },
      },
    ],
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 900,
    name: 'billing-{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const table = document.querySelector('table')
        // The scroll container is the nearest ancestor that actually scrolls; the table sits in a
        // min-width wrapper inside the panel, so `parentElement` is not it.
        let scroller = table ? table.parentElement : null
        while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowX)) {
          scroller = scroller.parentElement
        }
        const input = [...document.querySelectorAll('input')].find((el) =>
          /^[A-Z]{3}$/.test(el.value),
        )
        const callout = input?.closest('div')?.nextElementSibling ?? null
        return {
          tableWidth: table ? Math.round(table.getBoundingClientRect().width) : null,
          tableScrolls: scroller ? scroller.scrollWidth > scroller.clientWidth + 1 : null,
          scrollerOverflowX: scroller ? getComputedStyle(scroller).overflowX : null,
          // The currency field's explanation is the block under it; the gap says the two belong
          // together.
          currencyGap:
            input && callout
              ? Math.round(
                  callout.getBoundingClientRect().top - input.getBoundingClientRect().bottom,
                )
              : null,
          explanation: callout
            ? (callout.textContent || '').replace(/\s+/g, ' ').slice(0, 90)
            : null,
        }
      }),
    check: (probe, ctx) => {
      if (
        ctx.state.vars.screen === 'billing' &&
        ctx.state.vars.view === 'populated' &&
        ctx.width === 360 &&
        probe.tableScrolls !== true &&
        // S40: below `sm` the table is stacked cards (`max-sm:block`), so it has nothing to scroll
        // and that is the design. The defect is a table wider than the viewport that does not
        // scroll: its columns would be cut off. (The sideways-scroll gate covers the page.)
        !(probe.tableWidth !== null && probe.tableWidth <= ctx.width)
      )
        return [
          'the invoice table is wider than the screen at 360 and does not scroll inside its panel',
        ]
      return []
    },
  },

  'public-reader': {
    readOnly: true,
    legacy: 'shoot-public-reader.cjs',
    page: 'public-reader.html',
    states: ['guest-off', 'guest-live', 'guest-ended'].map((state) => ({
      label: state,
      query: `state=${state}`,
    })),
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 900,
    name: 'public-{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const doc = document.documentElement
        const refusal = document.querySelector('[data-public-refusal]')
        const banner = document.querySelector('[data-guest-session]')
        const textOf = (el) =>
          el ? (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160) : null
        // Computed colours come back as oklch()/lab() in this Chrome, so a canvas resolves them to
        // sRGB; element opacity is composited in, because a faded label is what a person sees.
        const canvas = document.createElement('canvas')
        canvas.width = 1
        canvas.height = 1
        const ctx2d = canvas.getContext('2d')
        const toRgb = (css) => {
          ctx2d.clearRect(0, 0, 1, 1)
          ctx2d.fillStyle = '#000'
          ctx2d.fillStyle = css
          ctx2d.fillRect(0, 0, 1, 1)
          const data = ctx2d.getImageData(0, 0, 1, 1).data
          return [data[0], data[1], data[2], data[3]]
        }
        const colourOf = (el) => {
          if (!el) return null
          const fg = toRgb(getComputedStyle(el).color)
          let node = el
          let bg = null
          while (node && !bg) {
            const candidate = toRgb(getComputedStyle(node).backgroundColor)
            if (candidate[3] > 0) bg = candidate
            node = node.parentElement
          }
          let opacity = 1
          let walker = el
          while (walker) {
            opacity *= Number(getComputedStyle(walker).opacity || 1)
            walker = walker.parentElement
          }
          return { fg, bg: bg ?? [255, 255, 255, 255], opacity }
        }
        const ratio = (pair) => {
          if (!pair || pair.fg.length < 3) return null
          const luminance = (rgb) => {
            const [r, g, b] = rgb.map((value) => {
              const channel = value / 255
              return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
            })
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
          }
          const bg = pair.bg
          const alpha = ((pair.fg[3] ?? 255) / 255) * (pair.opacity ?? 1)
          const fg = [
            pair.fg[0] * alpha + bg[0] * (1 - alpha),
            pair.fg[1] * alpha + bg[1] * (1 - alpha),
            pair.fg[2] * alpha + bg[2] * (1 - alpha),
          ]
          const a = luminance(fg)
          const b = luminance(bg)
          return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100
        }
        const bar = [...document.querySelectorAll('div')].find(
          (div) =>
            div.children.length > 1 &&
            [...div.children].every((child) => child.tagName === 'BUTTON'),
        )
        return {
          refusal: textOf(refusal),
          refusalHeadingContrast: refusal ? ratio(colourOf(refusal.querySelector('h1'))) : null,
          refusalHintContrast: refusal ? ratio(colourOf(refusal.querySelector('p'))) : null,
          guestState: banner?.getAttribute('data-guest-session') ?? null,
          // A label that wraps is two client rects for one text run; a row is a distinct top edge.
          toolbar: bar
            ? {
                rows: new Set(
                  [...bar.children].map((child) => Math.round(child.getBoundingClientRect().top)),
                ).size,
                buttons: [...bar.children].map((button) => {
                  const range = document.createRange()
                  range.selectNodeContents(button)
                  return {
                    label: (button.textContent || '').trim().slice(0, 24),
                    lines: range.getClientRects().length,
                    height: Math.round(button.getBoundingClientRect().height),
                  }
                }),
              }
            : null,
          guestText: textOf(banner),
          pageTitle: textOf(document.querySelector('h1')),
          docWidth: doc.clientWidth,
        }
      }),
  },

  practice: {
    readOnly: true,
    legacy: 'shoot-practice.cjs',
    page: 'practice.html',
    states: ['card', 'suspended', 'empty'].map((state) => ({
      label: state,
      query: `state=${state}`,
    })),
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 900,
    name: 'practice-{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const text = (document.body.innerText || '').replace(/\s+/g, ' ')
        return {
          badges: [...document.querySelectorAll('[class*="badge"], span')]
            .map((el) => (el.textContent || '').trim())
            .filter((value) => /practice/i.test(value))
            .slice(0, 3),
          pretend: (text.match(/pretend|not saved|nothing is recorded|no trace/gi) || []).length,
          gradeButtons: [...document.querySelectorAll('button')]
            .map((button) => (button.textContent || '').trim())
            .filter(Boolean)
            .slice(0, 8),
          dashedSurfaces: [...document.querySelectorAll('*')].filter((el) =>
            /dashed/.test(getComputedStyle(el).borderTopStyle + getComputedStyle(el).outlineStyle),
          ).length,
        }
      }),
    interact: async (page, ctx) => {
      // The pretend intervals only exist after the answer is shown, which is where PRC-002 rule 2 has
      // to be true: every interval a learner sees is marked as pretend.
      if (ctx.state.label !== 'card' && ctx.state.label !== 'suspended') return {}
      const reveal = page.getByRole('button', { name: /show the answer/i })
      if (!(await reveal.count())) return {}
      await reveal.first().click()
      await page.waitForTimeout(400)
      return {
        probe: await page.evaluate(() => {
          const text = (document.body.innerText || '').replace(/\s+/g, ' ')
          return {
            revealed: {
              text: text.slice(0, 400),
              buttons: [...document.querySelectorAll('button')]
                .map((button) => (button.textContent || '').trim())
                .filter(Boolean)
                .slice(0, 10),
              pretendMarks: (text.match(/pretend|~|·\s*\d+\s*(min|day)/gi) || []).length,
            },
          }
        }),
      }
    },
  },

  layering: {
    readOnly: true,
    legacy: 'shoot-layering.cjs',
    page: 'layering.html',
    states: ['toolbar', 'dialog', 'settings'].map((state) => ({
      label: state,
      query: `screen=${state}`,
    })),
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    // The app sets `data-theme` on <html> in both modes (layout.tsx, DEFAULT_PALETTE=atelier);
    // deleting it for light renders the calm palette instead of the app's.
    themeMode: 'both',
    settle: 900,
    name: 'layering/{state}-{width}-{theme}.png',
    resultsFile: '/tmp/layering-results.json',
    probe: (page, ctx) =>
      page.evaluate((screen) => {
        const style = (el) => (el ? getComputedStyle(el) : null)
        const rect = (el) => {
          if (!el) return null
          const box = el.getBoundingClientRect()
          return {
            x: Math.round(box.x),
            y: Math.round(box.y),
            w: Math.round(box.width),
            h: Math.round(box.height),
          }
        }
        const main = document.getElementById('screen-' + screen)
        const panel = main ? main.querySelector(':scope > div.panel, :scope > div') : null
        const out = {
          bodyBg: style(document.body).backgroundColor,
          bodyColor: style(document.body).color,
          panel: rect(panel),
          // Whether a Tailwind utility is really in front of the unlayered CSS: a radius and a padding
          // read back from the computed style say so, the class string does not.
          panelRadius: panel ? style(panel).borderTopLeftRadius : null,
          panelPadding: panel ? style(panel).paddingTop : null,
          textLen: (document.body.innerText || '').replace(/\s+/g, ' ').trim().length,
        }
        const header = document.querySelector('header')
        out.header = { rect: rect(header), z: header ? style(header).zIndex : null }
        if (screen === 'toolbar') {
          const bar = panel ? panel.firstElementChild : null
          out.bar = {
            rect: rect(bar),
            display: bar ? style(bar).display : null,
            flexWrap: bar ? style(bar).flexWrap : null,
            gap: bar ? style(bar).gap : null,
            bg: bar ? style(bar).backgroundColor : null,
            color: bar ? style(bar).color : null,
            children: bar
              ? [...bar.children].map((el) => ({
                  text: (el.textContent || '').trim().slice(0, 24),
                  rect: rect(el),
                }))
              : [],
          }
        }
        if (screen === 'dialog') {
          const layer = document.querySelector('[data-slot="alert-dialog-overlay"]')
          const content = document.querySelector('[role="alertdialog"]')
          out.dialog = {
            present: Boolean(content),
            overlayZ: layer ? style(layer).zIndex : null,
            overlayRect: rect(layer),
            overlayBg: layer ? style(layer).backgroundColor : null,
            contentRect: rect(content),
            contentBg: content ? style(content).backgroundColor : null,
            contentColor: content ? style(content).color : null,
            // The topmost element at the header's own centre: if the dialog stacks above the app's
            // sticky header, it is the overlay or the content, never the header.
            atHeader: (() => {
              const sticky = document.querySelector('header')
              if (!sticky) return null
              const box = sticky.getBoundingClientRect()
              const el = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
              if (!el) return null
              return {
                tag: el.tagName.toLowerCase(),
                inDialog: Boolean(
                  el.closest('[data-slot="alert-dialog-overlay"], [role="alertdialog"]'),
                ),
                overlay: Boolean(el.closest('[data-slot="alert-dialog-overlay"]')),
              }
            })(),
          }
        }
        if (screen === 'settings') {
          const controls = main ? main.querySelectorAll('input, select, button') : []
          out.settings = {
            controls: controls.length,
            widest: Math.max(
              0,
              ...[...controls].map((el) => Math.round(el.getBoundingClientRect().right)),
            ),
            headingColor: style(main.querySelector('h2, h3'))?.color ?? null,
          }
        }
        return out
      }, ctx.state.label),
  },

  lock: {
    legacy: 'shoot-lock.cjs',
    // No write. The panel is `AppLockPanel`, and it has no `apiSend`, no `fetch` and no transport
    // import at all: it reads and writes nothing over the network. The one setting the shot changes,
    // `privacy.lock.delay`, is written to this browser's storage by `lock-entry.tsx`
    // (`writeStoredSetting`), never to the server.
    readOnly: true,
    page: 'lock.html',
    states: [
      { label: 'en', vars: { lang: 'en' } },
      { label: 'ar', vars: { lang: 'ar' } },
    ],
    // The shell reads the mode and the language from its own URL.
    query: (state, theme) => `theme=${theme}&lang=${state.vars.lang}&delay=5m`,
    widths: [
      { width: 1280, height: 800 },
      { width: 360, height: 780 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'query',
    settle: 500,
    name: 'app-lock-{width}-{theme}-{lang}.png',
    probe: (page) =>
      page.evaluate(() => ({
        bg: getComputedStyle(document.body).backgroundColor,
      })),
  },

  support: {
    legacy: 'shoot-support.cjs',
    // One write, and it is the second click. `[data-testid="support-bundle"] button` is
    // `buildBundle` (`src/components/SupportPanel.tsx:151`), which POSTs `/api/support/bundle` with
    // the sections the person ticked; the bundle is assembled by that route, not in the page. The
    // first click, `support-self-check`, runs `runCheck`, which reads the device
    // (`navigator.storage.estimate`) and sends nothing.
    writes: [{ method: 'POST', path: '/api/support/bundle' }],
    page: 'support.html',
    // The query lives on each state, not on the preset: the shooter treats a preset-level
    // `query` as a template string and calls `fill()` on it, so a function there threw
    // "template.replace is not a function" and this preset could not run at all.
    states: [
      {
        label: 'en',
        vars: { lang: 'en' },
        query: (state, theme) => `theme=${theme}&lang=${state.vars.lang}`,
      },
      {
        label: 'ar',
        vars: { lang: 'ar' },
        query: (state, theme) => `theme=${theme}&lang=${state.vars.lang}`,
      },
    ],
    widths: [
      { width: 1280, height: 800 },
      { width: 360, height: 780 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'query',
    settle: 400,
    name: 'support-{width}-{theme}-{lang}.png',
    interact: async (page) => {
      // The two answers a person gets from the routes, so the shot shows the built bundle too.
      await page.click('[data-testid="support-self-check"] button')
      await page.click('[data-testid="support-bundle"] button')
      await page.waitForTimeout(500)
      return {
        probe: await page.evaluate(() => ({
          bundleBuilt: document.querySelector('[data-testid="support-bundle-result"]') !== null,
          checked: document.querySelector('[data-testid="support-self-check-items"]') !== null,
        })),
      }
    },
  },

  usage: {
    readOnly: true,
    legacy: 'shoot-usage.cjs',
    page: 'usage.html',
    widths: [
      { width: 1280, height: 900 },
      { width: 360, height: 800 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'none',
    colorScheme: true,
    settle: 1200,
    name: 'usage-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => ({
        rows: [...document.querySelectorAll('#usage li')].map((li) => ({
          state: li.getAttribute('data-state'),
          text: (li.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 220),
        })),
        wide: [...document.querySelectorAll('*')]
          .filter((el) => el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0)
          .slice(0, 6)
          .map((el) => ({
            tag: el.tagName,
            cls: (el.className || '').toString().slice(0, 50),
            scrollW: el.scrollWidth,
            clientW: el.clientWidth,
          })),
        rawKeys: (document.body.innerText.match(/\bbilling\.[a-zA-Z0-9_.]+/g) || []).slice(0, 6),
      })),
  },

  page: {
    readOnly: true,
    legacy: 'shoot-page.cjs',
    page: 'page.html',
    widths: [
      { width: 1280, height: 900 },
      { width: 360, height: 800 },
    ],
    themes: ['light'],
    themeMode: 'none',
    settle: 1500,
    name: 'page-billing-{width}.png',
    probe: (page) =>
      page.evaluate(() => ({
        headings: [...document.querySelectorAll('h1,h2,h3')]
          .map((heading) => (heading.textContent || '').trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 14),
        rootEmpty: (document.getElementById('root').innerHTML || '').length < 50,
        alerts: [...document.querySelectorAll('[role=alert]')]
          .map((alert) => alert.textContent.slice(0, 80))
          .slice(0, 4),
      })),
  },

  reader: {
    legacy: 'shoot-reader.cjs',
    // One write, behind the flow click. `reader-flow-<flow>` is a chip in `ReaderCockpit`
    // (`onClick={() => onFlow(choice.id)}`), which `ReaderBook` binds to `chooseFlow`
    // (ReaderBook.tsx:827). `chooseFlow` lands on a page, and `landOn` (ReaderBook.tsx:495) calls
    // `savePosition.mutate`, which PUTs `/api/reading/<id>/position` unless the session is a guest —
    // and `currentSession()` is an account session unless `reading.guest` sits in sessionStorage.
    // This preset shoots a real dev server with the owner's storage state, so the write is real.
    writes: [{ method: 'PUT', path: `/api/reading/${process.env.SOURCE_ID || '1'}/position` }],
    // The one preset that needs a server: this photographs a route on a running dev server with the
    // owner's storage state, not a `file://` bundle.
    base: process.env.BASE || 'http://localhost:3100',
    page: `reading/book/${process.env.SOURCE_ID || '1'}`,
    states: (process.env.FLOWS || 'scroll,paged').split(',').map((flow) => ({ label: flow })),
    widths: [
      { width: 1280, height: 900 },
      { width: 360, height: 800 },
    ],
    themes: ['light'],
    themeMode: 'none',
    locale: 'ar',
    storageState: process.env.STATE || '/tmp/ui-owner-3100.json',
    timeout: 110000,
    waitFor: '[data-reader-direction]',
    settle: 1200,
    name: 'reader-{state}-{width}-light.png',
    interact: async (page, ctx) => {
      const toggle = page.locator(`[data-testid="reader-flow-${ctx.state.label}"]`)
      if (await toggle.count()) {
        await toggle
          .first()
          .click()
          .catch(() => {})
        await page.waitForTimeout(600)
      } else {
        console.log(`flow toggle ${ctx.state.label} not present`)
      }
      return {}
    },
    probe: (page) =>
      page.evaluate(() => {
        const nav = document.querySelector('[data-reader-direction]')
        const notes = document.querySelector('[data-reader-notes]')
        const scroller = document.querySelector('[data-reader-scroll]')
        const text = document.body.innerText
        return {
          flow: document.querySelector('[data-flow]')?.getAttribute('data-flow') ?? null,
          dir: nav?.getAttribute('dir') ?? null,
          readerBox: scroller ? [scroller.scrollWidth, scroller.clientWidth] : null,
          notes: notes ? notes.innerText.replace(/\s+/g, ' ').slice(0, 160) : null,
          hasLostMarks: /cannot place|لا يستطيع|مكانها/i.test(text),
          lostMarksText:
            (text.match(/(Marks this copy cannot place|Marks?[^\n]{0,40}cannot place)/i) ||
              [])[0] || null,
          bodyStart: text.replace(/\s+/g, ' ').slice(0, 220),
        }
      }),
  },

  'reader-harness': {
    legacy: 'shoot-reader-harness.cjs',
    // The same click and the same write as `reader`, through the harness: the flow chip calls
    // `chooseFlow`, and `landOn` PUTs `/api/reading/<id>/position` (the fixture's `sourceId` is 1).
    // `reader.html` answers it locally with its own `window.fetch` stub, which is why the request is
    // recorded and the shot still runs offline; the stub answering is what makes the write harmless,
    // not what makes it absent.
    writes: [{ method: 'PUT', path: '/api/reading/1/position' }],
    page: 'reader.html',
    states: (process.env.FLOWS || 'scroll,paged').split(',').map((flow) => ({ label: flow })),
    widths: [
      { width: 1280, height: 900 },
      { width: 360, height: 800 },
    ],
    themes: ['light'],
    themeMode: 'none',
    locale: 'ar',
    waitFor: '[data-reader-direction]',
    settle: 500,
    name: 'reader-{state}-{width}-light.png',
    interact: async (page, ctx) => {
      const toggle = page.locator(`[data-testid="reader-flow-${ctx.state.label}"]`)
      if (await toggle.count()) {
        await toggle.first().click()
        await page.waitForTimeout(700)
      } else {
        console.log(`flow toggle ${ctx.state.label} not present`)
      }
      return {}
    },
    probe: (page) =>
      page.evaluate(() => {
        const reader = document.querySelector('[data-reader-direction]')
        const notes = document.querySelector('[data-reader-notes]')
        const scroller = document.querySelector('[data-reader-scroll]')
        const lost = document.querySelector('[data-reader-lost-marks], [data-lost-marks]')
        const text = document.body.innerText
        return {
          flow: document.querySelector('[data-flow]')?.getAttribute('data-flow') ?? null,
          dir: reader?.getAttribute('dir') ?? null,
          scroller: scroller ? [scroller.scrollWidth, scroller.clientWidth] : null,
          notesText: notes ? notes.innerText.replace(/\s+/g, ' ').slice(0, 200) : null,
          lostMarks: lost ? lost.innerText.replace(/\s+/g, ' ').slice(0, 240) : null,
          lostPresent: /cannot place/i.test(text),
          firstLine: text.replace(/\s+/g, ' ').slice(0, 200),
          bodyRunDirs: [...document.querySelectorAll('[data-run]')]
            .slice(0, 8)
            .map((el) => el.getAttribute('dir') + ':' + el.textContent.slice(0, 12)),
        }
      }),
  },

  nav: {
    readOnly: true,
    legacy: 'nav-shoot.cjs',
    states: [
      {
        label: 'sidebar-expanded',
        page: `nav-sidebar-expanded-${NAV_LOCALE}.html`,
        widths: [{ width: 1280, height: 900 }],
      },
      {
        label: 'sidebar-collapsed',
        page: `nav-sidebar-collapsed-${NAV_LOCALE}.html`,
        widths: [{ width: 1280, height: 900 }],
      },
      {
        label: 'tabbar',
        page: `nav-tabbar-${NAV_LOCALE}.html`,
        widths: [{ width: 390, height: 844 }],
      },
      {
        label: 'sheet',
        page: `nav-sheet-${NAV_LOCALE}.html`,
        widths: [{ width: 390, height: 844 }],
      },
    ],
    themes: ['light', 'dark'],
    themeMode: 'class',
    settle: 0,
    // The rail is the subject, not the page: the shot is the viewport, as the old runner took it.
    fullPage: false,
    name: 'nav-{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const report = { container: null, overflowing: [], truncated: [], offside: [] }
        const nav = document.querySelector('nav')
        if (nav) {
          report.container = {
            label: nav.getAttribute('aria-label'),
            scrollWidth: nav.scrollWidth,
            clientWidth: nav.clientWidth,
            scrollHeight: nav.scrollHeight,
            clientHeight: nav.clientHeight,
          }
        }
        for (const el of Array.from(document.querySelectorAll('a, button'))) {
          const text = (el.textContent || '').trim().replace(/\s+/g, ' ')
          if (!text) continue
          const box = el.getBoundingClientRect()
          if (el.scrollWidth > el.clientWidth + 1) {
            report.overflowing.push({
              text,
              scrollWidth: el.scrollWidth,
              clientWidth: el.clientWidth,
            })
          }
          for (const span of Array.from(el.querySelectorAll('span'))) {
            if (span.scrollWidth > span.clientWidth + 1) {
              report.truncated.push({
                text: (span.textContent || '').trim(),
                scrollWidth: span.scrollWidth,
                clientWidth: span.clientWidth,
              })
            }
          }
          // An item wider than the rail, or one whose icon left it, is the failure a label causes.
          if (nav && box.width > 0) {
            const rail = nav.getBoundingClientRect()
            if (box.left < rail.left - 1 || box.right > rail.right + 1) {
              report.offside.push({
                text,
                left: Math.round(box.left),
                right: Math.round(box.right),
                nav: [Math.round(rail.left), Math.round(rail.right)],
              })
            }
          }
        }
        return report
      }),
  },

  'page-sections': {
    readOnly: true,
    legacy: 'page-shots.cjs',
    page: 'diagnostics-platform-server-en.html',
    widths: [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ],
    themes: ['light'],
    themeMode: 'none',
    settle: 0,
    name: 'page-section-{width}-{index}.png',
    probe: (page) =>
      page.evaluate(() => ({
        sections: [...document.querySelectorAll('section')].map((section) =>
          (section.querySelector('h2')?.textContent || '').slice(0, 60),
        ),
      })),
    interact: async (page, ctx) => {
      // The delivery/retry section and the rules section, shot on their own: the rest of the page
      // belongs to another lane's panel.
      const sections = await page.$$('section')
      const names = await page.evaluate(() =>
        [...document.querySelectorAll('section')].map((section) =>
          (section.querySelector('h2')?.textContent || '').slice(0, 60),
        ),
      )
      for (const [index, name] of names.entries()) {
        if (!/Delivery and retry|Ask the rules/i.test(name)) continue
        const file = path.join(ctx.out, `page-section-${ctx.width}-${index}.png`)
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await sections[index].screenshot({ path: file })
        console.log(`  section ${index} ${name}: ${path.basename(file)}`)
      }
      return {}
    },
  },

  contrast: {
    readOnly: true,
    legacy: 'measure-contrast.cjs',
    page: 'admin.html',
    states: [
      { label: 'computed-at', vars: { needle: 'Computed at' } },
      { label: 'file-shape', vars: { needle: 'File shape' } },
    ],
    widths: [{ width: 1280, height: 900 }],
    themes: ['light'],
    themeMode: 'none',
    settle: 1500,
    name: 'measure-{state}-{width}.png',
    probe: (page, ctx) =>
      page.evaluate((needle) => {
        const el = [...document.querySelectorAll('p,span,div')].find(
          (node) =>
            (node.textContent || '').trim().startsWith(needle) && node.children.length === 0,
        )
        if (!el) return { found: false }
        // The old tool read the pixels of a clipped screenshot; the computed colour says the same
        // thing without pngjs, and resolves oklch() through a canvas the way a reader sees it.
        const canvas = document.createElement('canvas')
        canvas.width = 1
        canvas.height = 1
        const ctx2d = canvas.getContext('2d')
        const toRgb = (css) => {
          ctx2d.clearRect(0, 0, 1, 1)
          ctx2d.fillStyle = '#000'
          ctx2d.fillStyle = css
          ctx2d.fillRect(0, 0, 1, 1)
          const data = ctx2d.getImageData(0, 0, 1, 1).data
          return [data[0], data[1], data[2]]
        }
        const luminance = (rgb) =>
          rgb
            .map((value) => {
              const channel = value / 255
              return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
            })
            .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0)
        let node = el
        let bg = null
        while (node && !bg) {
          const candidate = getComputedStyle(node).backgroundColor
          if (toRgb(candidate).length && !/rgba\(0, 0, 0, 0\)|transparent/.test(candidate))
            bg = candidate
          node = node.parentElement
        }
        const fg = luminance(toRgb(getComputedStyle(el).color))
        const back = luminance(toRgb(bg || 'rgb(255, 255, 255)'))
        return {
          found: true,
          text: (el.textContent || '').trim().slice(0, 40),
          contrast:
            Math.round(((Math.max(fg, back) + 0.05) / (Math.min(fg, back) + 0.05)) * 100) / 100,
        }
      }, ctx.state.vars.needle),
    interact: async (page, ctx) => {
      const needle = ctx.state.vars.needle
      const box = await page.evaluate((text) => {
        const el = [...document.querySelectorAll('p,span,div')].find(
          (node) => (node.textContent || '').trim().startsWith(text) && node.children.length === 0,
        )
        if (!el) return null
        const rect = el.getBoundingClientRect()
        return { x: rect.x, y: rect.y, w: rect.width, h: rect.height }
      }, needle)
      if (!box) {
        console.log(`  ${needle} NOT FOUND`)
        return {}
      }
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path: ctx.shotPath('measure-{state}-clip.png'),
        clip: {
          x: Math.max(0, box.x - 2),
          y: Math.max(0, box.y - 2),
          width: Math.min(ctx.width, box.w + 4),
          height: box.h + 4,
        },
      })
      return {}
    },
  },

  // New in RV-10: `/schedule` had an entry and a shell but no runner, so the one screen RUN.md told
  // people to "shoot with the same runner shape" had never been shot by its own harness. The pill is
  // the subject: it is the thing the rose-to-accent substitution (#1920, #1923) moved.
  schedule: {
    readOnly: true,
    legacy: 'shoot-schedule.cjs',
    page: 'schedule.html',
    states: [{ label: '' }],
    widths: [
      { width: 360, height: 800 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 900,
    name: 'schedule-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const canvas = document.createElement('canvas')
        canvas.width = 1
        canvas.height = 1
        const ctx2d = canvas.getContext('2d')
        const toRgb = (css) => {
          ctx2d.clearRect(0, 0, 1, 1)
          ctx2d.fillStyle = '#000'
          ctx2d.fillStyle = css
          ctx2d.fillRect(0, 0, 1, 1)
          const data = ctx2d.getImageData(0, 0, 1, 1).data
          return [data[0], data[1], data[2], data[3]]
        }
        const pill = [...document.querySelectorAll('button')].find((button) =>
          /move to today/i.test(button.textContent || ''),
        )
        if (!pill) return { pill: null }
        const box = pill.getBoundingClientRect()
        return {
          pill: {
            label: (pill.textContent || '').trim(),
            bg: toRgb(getComputedStyle(pill).backgroundColor),
            color: toRgb(getComputedStyle(pill).color),
            w: Math.round(box.width),
            h: Math.round(box.height),
          },
        }
      }),
    check: (probe) => (probe.pill ? [] : ['the "Move to today" pill is not on the page']),
  },
  // CAP-36 (#2065 section 4): the capture screens had never been rendered. Each state is one
  // `?screen=&state=&lang=` of `capture-entry.tsx`, inside the AppShell content box. 390 is the width
  // the task names; the probe reads what the checklist in docs/render-verification.md asks for: raw
  // catalog keys, the document's direction, sideways scroll and Latin words left on an Arabic page.
  capture: {
    legacy: null,
    // Not `readOnly`, because one state writes on load. The share screen drains the device outbox
    // when it mounts (`app/capture/share/page.tsx`: "Drain on load, on focus, when the network
    // returns and every 30 seconds while open"), and every queued row carries
    // `path: '/api/hud/capture'`. `capture-entry.tsx` seeds that outbox for the `outbox` states
    // (`seedOutbox`, one row `waiting`), so the two `share-outbox` shots send a real
    // `POST /api/hud/capture` before the picture is taken, and the two `share-offline` shots attempt
    // one that the entry's stub rejects. The `queue` screen's panel only reads
    // (`CaptureQueuePanel`: `apiGet('/api/capture/queue')`, and its Retry is a click this preset
    // never makes), and `CaptureSettingsPanel` sends no request at all.
    writes: [
      { state: 'share-outbox-en', method: 'POST', path: '/api/hud/capture' },
      { state: 'share-outbox-ar', method: 'POST', path: '/api/hud/capture' },
      { state: 'share-offline-en', method: 'POST', path: '/api/hud/capture' },
      { state: 'share-offline-ar', method: 'POST', path: '/api/hud/capture' },
    ],
    // The other click-path share states never leave the page: `held` is refused by the storage guard
    // before any write (the device has less free space than the payload needs, which is the only
    // thing `guardCapture` refuses on), and the scan state types a code and saves nothing. `/ingest`
    // reads `/api/decks` and writes nothing until a person saves a card.
    page: 'capture.html',
    states: ['en', 'ar'].flatMap((lang) =>
      [
        ['share', 'loaded', ''],
        ['share', 'outbox', ''],
        // CAP-36: the three share states the harness could only build are reached by acting now,
        // with the payload a real share carries in the address.
        // `held` needs a payload bigger than the device's free space: the entry leaves 1.5 KB free
        // and this text is about 4 KB, so the write cannot fit and the guard refuses it. A short
        // share on the same device would fit and be saved, correctly.
        [
          'share',
          'held',
          `text=${encodeURIComponent(
            'The mitochondrion makes ATP through oxidative phosphorylation. '.repeat(60),
          )}&url=https%3A%2F%2Fexample.org%2Fmito&app=Chrome`,
        ],
        ['share', 'scan', ''],
        ['share', 'offline', 'text=Mitochondria make ATP through oxidative phosphorylation.'],
        ['settings', 'loaded', ''],
        ['settings', 'no-address', ''],
        ['settings', 'held-mail', ''],
        ['settings', 'rotated', ''],
        ['queue', 'outbox', ''],
        ['queue', 'server-rows', ''],
        // /ingest is the fourth capture screen and had never been rendered: the camera panel it
        // opens on, then a page in it from a file the person picked.
        ['ingest', 'camera', ''],
        ['ingest', 'pages', ''],
        // WFD-001 to WFD-005: the watched-folder panel. The directory picker is the one thing a
        // headless shot cannot do, so the entry answers it with a real File list and the panel
        // decides the rest. `failing` is the same folder after it was moved away.
        ['watch', 'picked', ''],
        ['watch', 'failing', ''],
      ].map(([screen, state, extra]) => ({
        label: `${screen}-${state}-${lang}`,
        query: `screen=${screen}&state=${state}&lang=${lang}${extra ? `&${extra}` : ''}`,
        vars: { lang },
      })),
    ),
    widths: [
      { width: 390, height: 844 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 1200,
    waitFor: '#screen',
    name: 'capture/{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const text = document.getElementById('screen')?.innerText || ''
        // A catalog key as a person would see it: three or more dotted lower-camel segments.
        const rawKeys = [
          ...new Set(text.match(/\b[a-z][a-zA-Z0-9]*(?:\.[a-z][a-zA-Z0-9]*){2,}\b/g) || []),
        ]
        const ar = document.documentElement.lang === 'ar'
        const latinWords = ar
          ? [...new Set(text.match(/\b[A-Za-z]{4,}\b/g) || [])].slice(0, 25)
          : []
        const box = document.getElementById('screen')
        const style = box ? getComputedStyle(box) : null
        return {
          rootEmpty: text.trim().length === 0,
          textLen: text.length,
          dir: document.documentElement.dir,
          lang: document.documentElement.lang,
          rawKeys,
          latinWordsOnArabic: latinWords,
          shellMaxWidth: style ? style.maxWidth : null,
          shellPadX: style ? style.paddingLeft : null,
        }
      }),
    // CAP-36: the states that used to exist only as a preset are driven here the way a person
    // reaches them, and each probe answers whether the state was actually reached. A selector that
    // stops matching fails the shot instead of photographing the loaded screen and calling it a
    // verdict.
    interact: async (page, ctx) => {
      const label = ctx.state.label
      /** Rows the outbox holds, read from the store the app writes: no copy of the app's state. */
      const outboxRows = () =>
        page.evaluate(
          () =>
            new Promise((resolve) => {
              const open = indexedDB.open('lh-capture-outbox')
              open.onerror = () => resolve(-1)
              open.onsuccess = () => {
                const db = open.result
                if (!db.objectStoreNames.contains('outbox')) return resolve(0)
                const request = db.transaction('outbox', 'readonly').objectStore('outbox').count()
                request.onsuccess = () => resolve(request.result)
                request.onerror = () => resolve(-1)
              }
            }),
        )
      const screenText = () =>
        page.evaluate(() => document.getElementById('screen')?.innerText || '')
      const pressSave = () =>
        page
          .getByRole('button', { name: /^(Save|حفظ)$/ })
          .first()
          .click()

      if (label.startsWith('share-held')) {
        await pressSave()
        await page.waitForTimeout(800)
        const text = await screenText()
        return {
          probe: {
            heldLine: /Not saved\./.test(text) || /لم يُحفظ/.test(text),
            heldRetry: /Retry now/.test(text) || /أعد المحاولة الآن/.test(text),
          },
        }
      }
      if (label.startsWith('share-offline')) {
        await pressSave()
        await page.waitForTimeout(800)
        return { probe: { queuedRows: await outboxRows() } }
      }
      if (label.startsWith('share-scan')) {
        await page
          .getByRole('tab', { name: /Scan a code|امسح رمزًا/ })
          .first()
          .click()
        await page.waitForTimeout(250)
        await page
          .getByLabel(/Type or paste the code|اكتب الرمز|ألصق/)
          .fill('https://example.org/a-printed-page')
        await page.waitForTimeout(400)
        const text = await screenText()
        return {
          probe: {
            scanHost: /Host/.test(text) || /المضيف/.test(text),
            scanPayload: text.includes('example.org'),
          },
        }
      }
      if (label.startsWith('ingest-pages')) {
        // A page in the camera panel comes from a file the person picked, so the click path picks
        // one: a 1x1 PNG is enough for the panel to list a page through its own upload path.
        const png = Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
          'base64',
        )
        await page
          .locator('input[type="file"]')
          .first()
          .setInputFiles({ name: 'page.png', mimeType: 'image/png', buffer: png })
        await page.waitForTimeout(700)
        const text = await screenText()
        return {
          probe: {
            ingestPages: /page\.png/.test(text) || /1 page/.test(text) || /صفحة/.test(text),
          },
        }
      }
      if (label.startsWith('watch-')) {
        // A watch starts from a folder a person picks, so the click path picks one. The panel reads
        // the folder's names, sizes and times only; Import is not pressed here, because the point of
        // the shot is the preview and the failure line.
        await page.getByRole('button', { name: /Choose a folder|اختر مجلدًا/ }).first().click()
        await page.waitForTimeout(800)
        const text = await screenText()
        return {
          probe: {
            // The three text files the scan would import, and neither the PDF nor the audio file,
            // which this surface cannot send.
            watchPicked:
              /lecture-01\.md/.test(text) &&
              /lecture-02\.txt/.test(text) &&
              /notes\.html/.test(text) &&
              !/handout\.pdf/.test(text),
            // A folder that is gone says so, in the language the frame is in.
            watchFailure: /no longer at this path|لم يعد في هذا المسار/.test(text),
          },
        }
      }
      return {}
    },
    check: (probe) => [
      ...(probe.rootEmpty ? ['screen rendered nothing'] : []),
      ...(probe.rawKeys.length ? [`raw keys visible: ${probe.rawKeys.join(', ')}`] : []),
      ...(probe.heldLine === false
        ? ['the held state was not reached: no "Not saved" line after Save']
        : []),
      ...(typeof probe.queuedRows === 'number' && probe.queuedRows < 1
        ? ['the offline state was not reached: nothing was queued after Save']
        : []),
      ...(probe.scanHost === false
        ? ['the scan state was not reached: no host line after a code was typed']
        : []),
      ...(probe.ingestPages === false
        ? ['the ingest page listed no page after a file was picked']
        : []),
      ...(probe.watchPicked === false
        ? ['the watched-folder preview did not list the text files the folder holds']
        : []),
      ...(probe.watchFailure === false
        ? ['the unreadable folder did not say why it could not be read']
        : []),
    ],
  },
  // #5752: the scanned-card rows at phone width. A row exists only after a candidate is accepted, so
  // the preset types a paragraph, accepts one candidate as a card and one as a cloze, and shoots the
  // list with both kinds on screen - the type badge is the subject, and one row kind would not show
  // it. 360 is the width the row collapsed at: the front text was squeezed behind the badge to a
  // column one word wide, so the check is the front's width against its own row.
  'capture-scan-cards': {
    legacy: null,
    // Accepting a candidate and making a cloze are local state, and Save stays disabled because the
    // preset never picks a deck, so the one write on this screen (`PUT /api/cards?bulk=1`) cannot
    // fire. The load reads `/api/decks`.
    readOnly: true,
    page: 'capture.html',
    states: ['ar', 'en'].map((lang) => ({
      label: `cards-${lang}`,
      query: lang === 'ar' ? 'screen=scan&lang=ar&numerals=arab' : 'screen=scan&lang=en',
      vars: { lang },
    })),
    widths: [{ width: 360, height: 900 }],
    themes: ['light'],
    themeMode: 'atelier',
    settle: 500,
    waitFor: '#screen textarea',
    name: 'capture-scan-cards/{state}-{width}-{theme}.png',
    interact: async (page) => {
      // The shared extractor takes a cause ("because"), a definition or a number, and drops a
      // sentence it has already taken: these three leave two candidates. The text stays English on
      // the Arabic page, which is what a person pasting a scanned page into an Arabic app gets.
      await page.fill(
        '#screen textarea',
        'Mitochondria are the powerhouse of the cell because they produce ATP. Osmosis happens because water moves across a membrane. Neurons fire because ion channels open.',
      )
      await page.waitForTimeout(300)
      const candidates = page.locator('#screen ul li')
      if ((await candidates.count()) === 0)
        return { probe: { candidates: 0, rows: [], typeWords: [] } }
      await candidates.first().locator('button').first().click()
      await page.waitForTimeout(200)
      if ((await candidates.count()) > 0) await candidates.first().locator('button').nth(1).click()
      await page.waitForTimeout(300)
      return {
        probe: await page.evaluate(() => {
          // Only the accepted cards: their front text is the `span[dir=auto]` beside the badge.
          // A candidate row has a `p` instead, and it is not what the badge sits next to.
          const rows = [...document.querySelectorAll('#screen ul li')]
            .map((li) => {
              const front = li.querySelector('span[dir="auto"]')
              if (!front) return null
              return {
                row: Math.round(li.getBoundingClientRect().width),
                front: Math.round(front.getBoundingClientRect().width),
              }
            })
            .filter(Boolean)
          const text = document.getElementById('screen')?.innerText || ''
          return {
            rows,
            typeWords: [...new Set(text.match(/أساسية|ملء فراغ|\bbasic\b|\bcloze\b/gi) || [])],
          }
        }),
      }
    },
    check: (probe, ctx) => {
      const failures = []
      const rows = probe.rows || []
      if (rows.length < 2)
        failures.push(`expected a card row and a cloze row, found ${rows.length}`)
      for (const row of rows) {
        if (row.row > 0 && row.front < row.row * 0.6)
          failures.push(`card front squeezed to ${row.front}px of its ${row.row}px row`)
      }
      const words = (probe.typeWords || []).map((w) => w.toLowerCase())
      const arabic = ctx.state.vars.lang === 'ar'
      if (arabic && (!words.includes('أساسية') || !words.includes('ملء فراغ')))
        failures.push(`card type badge is not Arabic: ${words.join(', ') || '(none)'}`)
      if (!arabic && (!words.includes('basic') || !words.includes('cloze')))
        failures.push(`card type badge missing: ${words.join(', ') || '(none)'}`)
      return failures
    },
  },
  // S4-S65: weakness and arena-3d, which the render manifest called unrun. The probe adds the check
  // the ProgressBar fix asks for: every bar's drawn fill against its own aria-valuenow, and that
  // number against the percentage printed beside it.
  weakness: {
    legacy: null,
    // No write. The page reads `weakness-v2` and `weakness-history` with `useQuery`, and its one
    // POST is `action: 'apply_decomposition'` inside `applyDecompMutation`
    // (`app/weakness/page.tsx:122`), which the Decompose button on a leech fires. The preset's only
    // interaction is clicking a `[role=tab]` to reach forecast and leeches, and a tab sends nothing.
    readOnly: true,
    page: 'weakness.html',
    states: ['en', 'ar'].flatMap((lang) =>
      ['pairs', 'forecast', 'leeches'].map((tab) => ({
        label: `${tab}-${lang}`,
        query: `tab=${tab}&lang=${lang}`,
        vars: { lang },
      })),
    ),
    widths: [
      { width: 360, height: 800 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 1500,
    waitFor: '#screen',
    name: 'weakness/{state}-{width}-{theme}.png',
    probe: (page) => page.evaluate(SCREEN_PROBE_SOURCE),
    check: (probe) => SCREEN_CHECK(probe),
  },
  'arena-3d': {
    legacy: null,
    page: 'arena-3d.html',
    states: [
      ...['en', 'ar'].flatMap((lang) =>
        ['setup', 'duel', 'summary'].map((state) => ({
          label: `${state}-${lang}`,
          query: `state=${state}&lang=${lang}`,
          vars: { lang },
        })),
      ),
      // #3274: two runs played through the page's own controls, so the settlement store holds two
      // rows a probe can compare. One width is enough: the claim is about the numbers, not the frame.
      ...['en', 'ar'].map((lang) => ({
        label: `settle-twice-${lang}`,
        query: `state=settle-twice&lang=${lang}`,
        vars: { lang },
        widths: [{ width: 1280, height: 900 }],
      })),
    ],
    widths: [
      { width: 360, height: 800 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 4200,
    reducedMotion: true,
    waitFor: '#screen',
    name: 'arena-3d/{state}-{width}-{theme}.png',
    // Finishing a run settles it: the page POSTs the exchanges to /api/arena
    // (`app/arena-3d/page.tsx`, `apiSend('/api/arena', 'POST', …)`), and the entry drives the last
    // card in the `summary` states, so those two send a write. A recorder run at 360 light shows one
    // POST /api/arena in each summary state and none in setup or duel, which is why the declaration
    // is those two states and that endpoint. The harness's wire recorder keeps the method and the
    // path and not the body, so this asserts the endpoint and the state; a body predicate would need
    // the entry to expose its own recorder. `settle-twice` plays two runs to their ends, so it
    // settles twice.
    writes: [
      { state: 'summary-en', method: 'POST', path: '/api/arena' },
      { state: 'summary-ar', method: 'POST', path: '/api/arena' },
      { state: 'settle-twice-en', method: 'POST', path: '/api/arena' },
      { state: 'settle-twice-ar', method: 'POST', path: '/api/arena' },
    ],
    interact: async (page, ctx) => {
      if (!ctx.state.label.startsWith('settle-twice')) return {}
      const probe = { settleWait: 'ok' }
      try {
        await page.waitForFunction(() => (window.__arena?.settlements() || []).length >= 2, null, {
          timeout: 60000,
        })
      } catch {
        probe.settleWait = 'the second settlement never arrived'
      }
      const read = await page.evaluate(async () => {
        const store = window.__arena
        const later = await (await fetch('/api/arena/history')).json()
        return {
          settlements: (store?.settlements() || []).map((row) => ({
            runId: row.runId,
            rowId: row.rowId,
            result: row.result,
            rounds: row.rounds,
            correct: row.correct,
            accuracy: row.accuracy,
            bestCombo: row.bestCombo,
            score: row.score,
            coins: row.coins,
            xp: row.xp,
          })),
          historyRuns: (later.runs || []).map((run) => ({
            id: run.id,
            rounds: run.rounds,
            correct: run.correct,
            score: run.score,
          })),
          resultsScore:
            document.querySelector('[data-testid="results-score"]')?.textContent ?? null,
        }
      })
      return { probe: { ...probe, ...read } }
    },
    probe: (page) => page.evaluate(SCREEN_PROBE_SOURCE),
    check: (probe, ctx) => {
      const problems = [...SCREEN_CHECK(probe)]
      if (!ctx.state.label.startsWith('settle-twice')) return problems
      const settled = probe.settlements || []
      if (probe.settleWait !== 'ok') problems.push(probe.settleWait)
      if (settled.length < 2) {
        problems.push(`the store holds ${settled.length} settlement(s), expected 2`)
        return problems
      }
      const [first, second] = settled
      if (first.runId === second.runId) problems.push('both settlements carry the same runId')
      if (
        first.rounds === second.rounds &&
        first.correct === second.correct &&
        first.score === second.score
      )
        problems.push(
          'the two settlements are identical, so nothing distinguishes the rounds that were played',
        )
      // The write has to show up on a later read, not only in the answer that made it.
      const runs = probe.historyRuns || []
      for (const row of settled)
        if (!runs.some((run) => run.id === row.rowId))
          problems.push(`the history read does not hold the settled run ${row.runId}`)
      // The page drew the score the store answered with, not a number the fixture picked. Read only
      // where the digits are the ones this locale prints.
      const last = settled[settled.length - 1]
      if (last && ctx.state.label.endsWith('-en')) {
        const shown = String(probe.resultsScore ?? '').replace(/[^0-9]/g, '')
        if (shown !== String(last.score))
          problems.push(
            `the results screen shows ${probe.resultsScore}, the store settled ${last.score}`,
          )
      }
      return problems
    },
  },
  /**
   * The Today dashboard's agenda-skip (#3274). The entry's `agenda-skip` route answered `{ ok: true }`
   * while the rest of that fixture held rows, so a shot could prove the request was sent and not that
   * anything moved. The row it names now leaves the agenda `/api/dashboard` answers from, and this
   * state asserts that: the focus row is next up, the card's own "Not today" hides it, and the card
   * the read then draws is the review row.
   *
   * `system=grid` is load-bearing, not decoration: `NextUpCard` is drawn only by the grid system
   * (apps/web/app/page.tsx:377-379, `system.kind === 'grid' ? <><NextUpCard data={d} />`), and every
   * other system answers "what is next" with its own blocks (apps/web/app/page.tsx:467-468 mounts
   * `SystemHost` in the other branch). Opened in `choose`, this state shot the "choose what is next"
   * tiles with the agenda behind a collapsed section, so the control it means to press was never on
   * the page. There is also no `/api/layouts` write to declare here: the only POST to that route is
   * the arrangement seed in use-arrangement.ts:94-103, and `SystemHost` is the only caller, so the
   * grid system sends none. Declaring one would fail as "no matching request was sent"
   * (write-proofs.mjs:117-121).
   */
  dashboard: {
    legacy: null,
    page: 'dashboard.html',
    states: [
      {
        label: 'agenda-skip',
        query: 'system=grid&agenda=focus-first',
        widths: [{ width: 390, height: 900 }],
      },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 2000,
    waitFor: '#root',
    name: 'dashboard/{state}-{width}-{theme}.png',
    writes: [
      {
        state: 'agenda-skip',
        method: 'POST',
        path: '/api/dashboard/agenda-skip',
        where: (body) => body?.kind === 'focus',
      },
    ],
    interact: async (page, ctx) => {
      if (ctx.state.label !== 'agenda-skip') return {}
      const probe = { skipPressed: false }
      try {
        await page
          .getByRole('button', { name: 'Not today', exact: true })
          .first()
          .click({ timeout: 20000 })
        probe.skipPressed = true
      } catch {
        probe.skipPressed = false
      }
      // The agenda array the read answers from is the harness's own; it loses the row the moment the
      // POST is handled, which is before React has drawn anything. Waiting on it proved the request
      // and not the card: the light shot caught the pre-skip card with the focus row still on it
      // while this array already read `["review"]`. Wait for the card itself to stop drawing the
      // row, and for the row that is next up to be named.
      await page
        .waitForFunction(
          () => {
            const card = document.querySelector('section[aria-label="Next up"]')
            const text = card?.textContent ?? ''
            return (
              text.length > 0 && !/One focus block/.test(text) && /Review 18 due cards/.test(text)
            )
          },
          null,
          { timeout: 15000 },
        )
        .catch(() => {})
      const read = await page.evaluate(() => ({
        agendaKinds: (window.__dashboard?.agenda() || []).map((row) => row.kind),
        cardText: document.querySelector('section[aria-label="Next up"]')?.textContent ?? null,
      }))
      return { probe: { ...probe, ...read } }
    },
    check: (probe, ctx) => {
      if (ctx.state.label !== 'agenda-skip') return []
      const problems = []
      if (probe.skipPressed !== true)
        problems.push('the "Not today" control was not there to press')
      const kinds = probe.agendaKinds || []
      if (kinds.includes('focus'))
        problems.push(
          `the agenda the read answers from still holds the focus row: ${kinds.join(', ')}`,
        )
      if (!/Review 18 due cards/.test(String(probe.cardText)))
        problems.push(`the card does not name the row that is now next up: ${probe.cardText}`)
      if (/One focus block/.test(String(probe.cardText)))
        problems.push('the card still draws the row the skip took out')
      return problems
    },
  },

  /**
   * /cards (issue #2231): the list keeps its toolbar and its structure in every state, the bulk bar
   * appears on a selection and acts on it, and a card can be added from the page with the floating
   * action button. 390 is the width he asked for; the list state is shot at 1280 too, because the
   * table and the fixed button are the two things a desktop width can break.
   */
  cards: {
    legacy: null,
    page: 'cards.html',
    states: [
      {
        label: 'empty',
        query: 'state=empty',
        widths: [{ width: 390, height: 900 }],
        fullPage: false,
      },
      {
        label: 'list',
        query: 'state=list',
        widths: [
          { width: 390, height: 900 },
          { width: 1280, height: 900 },
        ],
        // The selection bar is fixed to the bottom of the viewport; a full-page capture would paint it
        // at the top of a 2000px image, in a place no one ever sees it.
        fullPage: false,
      },
      {
        // Scrolled to the very bottom with a selection: the state that proves the page's own padding
        // clears the pinned bar instead of letting it sit on the last row.
        label: 'bottom',
        query: 'state=list',
        widths: [{ width: 390, height: 900 }],
        fullPage: false,
      },
      {
        // Two cards selected, Delete pressed: the destructive confirm, which has to name the count
        // and ask for the word before it will run.
        label: 'delete',
        query: 'state=list',
        widths: [{ width: 390, height: 900 }],
        fullPage: false,
      },
      {
        // A filter with nothing selected: the state the add button's own position has to survive.
        label: 'plain',
        query: 'state=list',
        widths: [{ width: 390, height: 900 }],
        fullPage: false,
      },
      {
        label: 'add',
        query: 'state=add',
        widths: [{ width: 390, height: 900 }],
        // The sheet's backdrop is fixed and inset-0, so the same rule applies: shoot the viewport.
        fullPage: false,
      },
      {
        // One card suspended through the bar: it has to stay in the list and say so on its own row,
        // which is the difference between a state the page shows and one only the store knows.
        label: 'suspend',
        query: 'state=list',
        widths: [{ width: 390, height: 900 }],
        fullPage: false,
      },
      {
        // Select this page, then act on every row it ticked: the control that exists so a person does
        // not tick thirty rows by hand.
        label: 'select-all',
        query: 'state=list',
        widths: [{ width: 390, height: 900 }],
        fullPage: false,
      },
    ],
    // Every write a state makes, declared (write-proofs.mjs): a state that sends a request this list
    // does not name fails as "sent but undeclared", and one that never sends a declared request, or
    // has it refused, fails too. check() below reads the same requests' bodies.
    writes: [
      {
        state: 'list',
        method: 'POST',
        path: '/api/cards/bulk',
        where: (b) => b?.mode === 'preview' && b?.action?.action === 'suspend',
      },
      {
        state: 'delete',
        method: 'POST',
        path: '/api/cards/bulk',
        where: (b) => b?.mode === 'preview' && b?.action?.action === 'delete',
      },
      {
        state: 'delete',
        method: 'POST',
        path: '/api/cards/bulk',
        where: (b) => b?.mode === 'apply' && b?.action?.action === 'delete',
      },
      {
        state: 'add',
        method: 'POST',
        path: '/api/cards',
        where: (b) => typeof b?.content?.basic?.front === 'string',
      },
      {
        state: 'suspend',
        method: 'POST',
        path: '/api/cards/bulk',
        where: (b) => b?.mode === 'preview' && b?.action?.action === 'suspend',
      },
      {
        state: 'suspend',
        method: 'POST',
        path: '/api/cards/bulk',
        where: (b) => b?.mode === 'apply' && b?.action?.action === 'suspend',
      },
      {
        state: 'select-all',
        method: 'POST',
        path: '/api/cards/bulk',
        where: (b) => b?.mode === 'preview' && b?.action?.action === 'suspend',
      },
      {
        state: 'select-all',
        method: 'POST',
        path: '/api/cards/bulk',
        where: (b) => b?.mode === 'apply' && b?.action?.action === 'suspend',
      },
    ],
    widths: [{ width: 390, height: 900 }],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 900,
    name: 'cards/{state}-{width}-{theme}.png',
    interact: async (page, ctx) => {
      const probe = {}
      if (ctx.state.label !== 'empty') {
        // The browser reads nothing until a filter is set (CBR-002 rule 4), so the deck filter is
        // the first control a person touches.
        await page.locator('select').first().selectOption({ label: 'Biology' })
        await page.getByText('What does the mitochondrion make?').first().waitFor()
      }
      if (ctx.state.label === 'list' || ctx.state.label === 'bottom') {
        const row = page.getByRole('checkbox', { name: 'Select this card' }).first()
        await row.check()
        // A tick is a state, not a click: assert the box holds the state and that the page counted
        // it, so a bar printing a number from somewhere else cannot pass this.
        probe.rowChecked = await row.isChecked()
        probe.checkedRows = await page.locator('tbody input[type="checkbox"]:checked').count()
        const bar = page.getByRole('toolbar', { name: 'Bulk actions for the selected cards' })
        await bar.waitFor()
        // The bar enters with a fade; a shot taken the instant it mounts catches it half transparent
        // and reads as a bar with the list showing through it.
        await page.waitForTimeout(500)
        probe.bulkBar = (await bar.innerText()).replace(/\s+/g, ' ')
        if (ctx.state.label === 'bottom') {
          await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
          await page.waitForTimeout(300)
          Object.assign(
            probe,
            await page.evaluate(() => {
              const root = document.querySelector('[data-state] > div')
              const bar = document.querySelector('[role="toolbar"]')
              const lastRow = [...document.querySelectorAll('tbody tr')].pop()
              const barTop = bar.getBoundingClientRect().top
              const rowBottom = lastRow.getBoundingClientRect().bottom
              return {
                barTop: Math.round(barTop),
                lastRowBottom: Math.round(rowBottom),
                barClearsLastRow: rowBottom <= barTop,
                paddingBottom: root ? getComputedStyle(root).paddingBottom : null,
                scrollBottom: Math.round(window.scrollY + window.innerHeight),
                docHeight: document.documentElement.scrollHeight,
              }
            }),
          )
        }
      }
      if (ctx.state.label === 'delete') {
        await page.getByRole('checkbox', { name: 'Select this card' }).nth(0).check()
        await page.getByRole('checkbox', { name: 'Select this card' }).nth(1).check()
        await page
          .getByRole('toolbar', { name: 'Bulk actions for the selected cards' })
          .getByRole('button', { name: 'Delete', exact: true })
          .click()
        await page.getByText('This will change 2 cards', { exact: true }).waitFor()
        await page.waitForTimeout(500)
        probe.deleteConfirm = (
          await page
            .getByRole('toolbar', { name: 'Bulk actions for the selected cards' })
            .innerText()
        ).replace(/\s+/g, ' ')
      }
      if (ctx.state.label === 'suspend') {
        await page.getByRole('checkbox', { name: 'Select this card' }).first().check()
        const bar = page.getByRole('toolbar', { name: 'Bulk actions for the selected cards' })
        await bar.waitFor()
        await page.waitForTimeout(500)
        await bar.getByRole('button', { name: 'Suspend', exact: true }).click()
        await bar.locator('section[aria-live="polite"]').waitFor()
        probe.suspendConfirm = (await bar.innerText()).replace(/\s+/g, ' ')
      }
      if (ctx.state.label === 'select-all') {
        await page.getByRole('button', { name: 'Select this page' }).click()
        const bar = page.getByRole('toolbar', { name: 'Bulk actions for the selected cards' })
        await bar.waitFor()
        await page.waitForTimeout(500)
        probe.selectAllBar = (await bar.innerText()).replace(/\s+/g, ' ')
        probe.selectedAfterSelectAll = await page
          .locator('tbody input[type="checkbox"]:checked')
          .count()
      }
      if (ctx.state.label === 'add') {
        await page.getByRole('button', { name: 'Add a card' }).first().click()
        const sheet = page.getByRole('dialog')
        await sheet.waitFor()
        // Same for the sheet and its backdrop: both animate in, and the scrim is only the scrim at
        // full opacity.
        await page.waitForTimeout(500)
        await page
          .getByPlaceholder('The question or prompt')
          .fill('What does the mitochondrion make?')
        await page.getByPlaceholder('The answer').fill('ATP: it is the cell\u2019s power plant.')
        probe.sheet = (await sheet.innerText()).replace(/\s+/g, ' ')
      }
      return { probe }
    },
    afterShot: async (page, ctx) => {
      // The two things the page could not do before, done rather than described: the bar's action
      // opening its count-first preview, and the sheet's button creating the card.
      const probe = {}
      if (ctx.state.label === 'list') {
        await page
          .getByRole('toolbar', { name: 'Bulk actions for the selected cards' })
          .getByRole('button', { name: 'Suspend', exact: true })
          .click()
        const panel = page.locator('section[aria-live="polite"]')
        await panel.waitFor()
        // What the confirm says is the subject here, not only that it appeared: it used to give a
        // count and no name, which left a person at 390 unable to tell which card was changing.
        probe.preview = (await panel.innerText()).replace(/\s+/g, ' ').trim()
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({
          path: ctx.shotPath('cards/preview-{width}-{theme}.png'),
          fullPage: false,
        })
        // Scroll the ticked row above the pinned bar, then measure instead of trusting the scroll: a
        // confirm that covers the row it is confirming is the defect this shot exists to catch, so it
        // is an assertion and not only a picture.
        await page.evaluate(() => {
          const row = document.querySelector('tbody tr')
          if (row) window.scrollBy(0, row.getBoundingClientRect().top - 96)
        })
        await page.waitForTimeout(200)
        Object.assign(
          probe,
          await page.evaluate(() => {
            const row = document.querySelector('tbody tr')
            const bar = document.querySelector('[role="toolbar"]')
            const said = document.querySelector('section[aria-live="polite"]')?.textContent || ''
            if (!row || !bar) return { tickedRowVisible: false, previewNamesCard: false }
            const r = row.getBoundingClientRect()
            const b = bar.getBoundingClientRect()
            return {
              tickedRowVisible: r.top >= 0 && r.bottom <= b.top,
              tickedRowGap: Math.round(b.top - r.bottom),
              previewNamesCard: said.includes('What does the mitochondrion make?'),
            }
          }),
        )
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: ctx.shotPath('cards/ticked-row-{width}-{theme}.png') })
      }
      if (ctx.state.label === 'delete') {
        // `interact` opens this confirm, and the bar swaps its action buttons for the confirm panel
        // when a draft is open, so the Delete button this block used to click a second time is no
        // longer in the DOM: that click timed out at both widths in run 47496960777. Open the confirm
        // only when it is not already open, so the block is right whichever half ran first.
        const bar = page.getByRole('toolbar', { name: 'Bulk actions for the selected cards' })
        const confirmPanel = bar.locator('section[aria-live="polite"]')
        if ((await confirmPanel.count()) === 0) {
          await page.getByRole('checkbox', { name: 'Select this card' }).nth(0).check()
          await page.getByRole('checkbox', { name: 'Select this card' }).nth(1).check()
          await bar.getByRole('button', { name: 'Delete', exact: true }).click()
        }
        // The confirm arrives from a mutation, so wait on its own sentence rather than on the box,
        // which is there a render before the preview data is.
        await confirmPanel.getByText('This will change 2 cards', { exact: true }).waitFor()
        probe.deleteConfirm = (await bar.innerText()).replace(/\s+/g, ' ')
        // A confirm is a promise; the act is the Apply. Delete is the one action that asks for a typed
        // word before the button is enabled (packages/core/src/browser/bulk.ts:132), so the word goes
        // in first, and the wait is on the total, which is the number the apply changes.
        await confirmPanel.getByRole('textbox').fill('delete')
        await confirmPanel.getByRole('button', { name: 'Apply', exact: true }).click()
        await page.getByText('10 cards match', { exact: true }).waitFor()
        // What the page SENT, read from the fixture's own log: the apply that removed the cards, with
        // its method, path, ids, action and typed word.
        probe.applyCall = await page.evaluate(() =>
          window.cardsHarness
            .calls()
            .filter(
              (c) =>
                c.method === 'POST' && c.path === '/api/cards/bulk' && c.body?.mode === 'apply',
            )
            .map((c) => ({ method: c.method, path: c.path, status: c.status, body: c.body })),
        )
        probe.unhandled = await page.evaluate(() =>
          window.cardsHarness
            .calls()
            .filter((c) => c.status === 404)
            .map((c) => `${c.method} ${c.path}`),
        )
        probe.serverIds = await page.evaluate(() => window.cardsHarness.cards().map((c) => c.id))
        Object.assign(
          probe,
          await page.evaluate(() => {
            const total = document.querySelector('p[aria-live="polite"]')
            const said = document.body.innerText
            return {
              appliedTotal: (total?.textContent || '').trim(),
              rowsAfterDelete: document.querySelectorAll('tbody tr').length,
              // The two rows that were ticked, by the text the list showed them as.
              deletedCardsGone:
                !said.includes('What does the mitochondrion make?') &&
                !said.includes('Which organelle folds proteins?'),
              bulkBarGone: document.querySelector('[role="toolbar"]') === null,
              appliedNotice: /Changed 2 cards\./.test(said),
            }
          }),
        )
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: ctx.shotPath('cards/deleted-{width}-{theme}.png') })
      }
      if (ctx.state.label === 'suspend' || ctx.state.label === 'select-all') {
        // Suspend is the action that has to leave the rows where they are and mark them, so what is
        // read back is the rows themselves: how many there are, which of them say suspended, and the
        // count above them. The request is read too, so a page that marked the right rows by accident
        // still has to have sent the right ids.
        const bar = page.getByRole('toolbar', { name: 'Bulk actions for the selected cards' })
        const confirmPanel = bar.locator('section[aria-live="polite"]')
        // The suspend state opens its confirm in `interact`; the select-all state deliberately does
        // not, because its shot is the bar naming every row rather than a confirm. This block has to
        // be right in both, so it opens the confirm when it is not already open. Run #6 on 84dafb488
        // failed here for want of this click: the wait timed out after 30s and every probe below it
        // came back undefined, which read like the page not selecting anything.
        if ((await confirmPanel.count()) === 0) {
          await bar.getByRole('button', { name: 'Suspend', exact: true }).click()
        }
        await confirmPanel.waitFor()
        await confirmPanel.getByRole('button', { name: 'Apply', exact: true }).click()
        // The list refetches after the apply, and the bar goes a render before the rows come back, so
        // the wait is on the flag arriving rather than on the bar leaving.
        const expected = ctx.state.label === 'select-all' ? 12 : 1
        await page
          .waitForFunction(
            (n) => document.querySelectorAll('tbody tr[data-suspended="true"]').length === n,
            expected,
            { timeout: 15000 },
          )
          .catch(() => {})
        probe.suspendCall = await page.evaluate(() =>
          window.cardsHarness
            .calls()
            .filter(
              (c) =>
                c.method === 'POST' && c.path === '/api/cards/bulk' && c.body?.mode === 'apply',
            )
            .map((c) => ({ status: c.status, action: c.body?.action?.action, ids: c.body?.ids })),
        )
        Object.assign(
          probe,
          await page.evaluate(() => {
            const rows = [...document.querySelectorAll('tbody tr')]
            const flagged = rows.map((row) => row.getAttribute('data-suspended') === 'true')
            return {
              rowsAfterSuspend: rows.length,
              suspendedRows: flagged.filter(Boolean).length,
              firstRowSuspended: flagged[0] === true,
              otherRowsSuspended: flagged.slice(1).some(Boolean),
              totalAfterSuspend: (
                document.querySelector('p[aria-live="polite"]')?.textContent || ''
              ).trim(),
              bulkBarGone: document.querySelector('[role="toolbar"]') === null,
            }
          }),
        )
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({
          path: ctx.shotPath(`cards/${ctx.state.label}-applied-{width}-{theme}.png`),
          fullPage: false,
        })
      }
      if (ctx.state.label === 'add') {
        await page.getByRole('dialog').getByRole('button', { name: 'Add card' }).click()
        await page.getByText('Card added.').waitFor()
        probe.added = true
        probe.createCall = await page.evaluate(() =>
          window.cardsHarness
            .calls()
            .filter((c) => c.method === 'POST' && c.path === '/api/cards')
            .map((c) => ({ status: c.status, body: c.body })),
        )
        probe.serverHasNewCard = await page.evaluate(() =>
          window.cardsHarness
            .cards()
            .some((c) => c.preview === 'What does the mitochondrion make?' && c.id > 12),
        )
        // The page's own number, not the fixture's: the list refetches after the create, so thirteen
        // cards is the count moving because of the add rather than because the fixture said so.
        await page.getByText('13 cards match', { exact: true }).waitFor()
        probe.totalAfterAdd = (
          await page.locator('p[aria-live="polite"]').first().innerText()
        ).trim()
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({
          path: ctx.shotPath('cards/added-{width}-{theme}.png'),
          fullPage: false,
        })
      }
      return { probe }
    },
    probe: (page) =>
      page.evaluate(() => {
        const panel = document.querySelector('.panel.scroll-x')
        const box = document.querySelector('tbody tr input[type="checkbox"]')
        const title = document.querySelector('tbody tr td:nth-child(2)')
        const boxRect = box ? box.getBoundingClientRect() : null
        const titleRect = title ? title.getBoundingClientRect() : null
        return {
          rawKeys: (document.body.innerText.match(/cards\.browser\./g) || []).length,
          rowCheckboxes: document.querySelectorAll('tbody input[type="checkbox"]').length,
          // The measurement that matters at 390: a row is readable, so the checkbox keeps its own
          // space (a real gap, nothing running under it) and the row never scrolls sideways.
          checkboxGap: boxRect && titleRect ? Math.round(titleRect.left - boxRect.right) : null,
          checkboxOverlapsTitle: boxRect && titleRect ? boxRect.right > titleRect.left + 0.5 : null,
          rowOverflow: panel ? panel.scrollWidth - panel.clientWidth : null,
          rowWidth: titleRect ? Math.round(titleRect.width) : null,
          buttons: [...document.querySelectorAll('button')]
            .map((b) => (b.textContent || '').trim() || b.getAttribute('aria-label') || '')
            .filter(Boolean),
        }
      }),
    check: (probe, ctx) => {
      const problems = []
      // The two things the page could not do before: a row a person can tick, and an action that runs
      // on the selection. Both are read after the interaction, so a page that merely loaded is not
      // this check's subject.
      if (ctx.state.label === 'list' || ctx.state.label === 'bottom') {
        if (probe.rowChecked !== true) problems.push('the row did not stay checked after the click')
        if (probe.checkedRows !== 1) problems.push(`${probe.checkedRows} checked rows, expected 1`)
        if (probe.bulkBar && !/1 card/.test(probe.bulkBar))
          problems.push(`the bulk bar did not name the one selected card: ${probe.bulkBar}`)
      }
      if (ctx.state.label === 'list') {
        if (probe.previewNamesCard !== true)
          problems.push('the confirm gives a count without naming the card')
        if (probe.tickedRowVisible !== true)
          problems.push(
            `the confirm covers the ticked row it is confirming (gap ${probe.tickedRowGap}px)`,
          )
      }
      if (ctx.state.label === 'delete') {
        // The delete state is the only one that proves an action landed rather than that it was
        // offered: the two cards it confirmed have to be gone from the list and from the count.
        if (probe.appliedTotal !== '10 cards match')
          problems.push(`the total after deleting two read: ${probe.appliedTotal}`)
        if (probe.rowsAfterDelete !== 10)
          problems.push(`${probe.rowsAfterDelete} rows after deleting two, expected 10`)
        if (probe.deletedCardsGone !== true)
          problems.push('a card the delete confirmed is still on the page')
        if (probe.bulkBarGone !== true)
          problems.push('the bulk bar still names a selection after the delete landed')
        if (probe.appliedNotice !== true) problems.push('no notice said the two cards changed')
        // The request, not the picture: one apply, a POST to /api/cards/bulk, for the two ticked ids
        // (1 and 2, the first two rows), as a delete, carrying the typed word, and the server took it.
        const apply = probe.applyCall ?? []
        if (apply.length !== 1)
          problems.push(`${apply.length} apply requests were sent, expected 1`)
        else {
          const sent = apply[0]
          if (sent.status !== 200) problems.push(`the apply was refused with ${sent.status}`)
          if (JSON.stringify(sent.body.ids) !== '[1,2]')
            problems.push(`the apply carried ids ${JSON.stringify(sent.body.ids)}, expected [1,2]`)
          if (sent.body.action?.action !== 'delete')
            problems.push(
              `the apply carried action ${JSON.stringify(sent.body.action)}, expected delete`,
            )
          if (sent.body.confirm !== 'delete')
            problems.push('the apply did not carry the typed word')
        }
        if (JSON.stringify(probe.serverIds) !== JSON.stringify([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]))
          problems.push(
            `the fixture server holds ids ${JSON.stringify(probe.serverIds)} after the delete`,
          )
        if ((probe.unhandled ?? []).length)
          problems.push(`calls the fixture does not answer: ${probe.unhandled.join(', ')}`)
      }
      if (ctx.state.label === 'suspend') {
        // Suspended, not removed: the row is still there and the row itself says so.
        if (probe.rowsAfterSuspend !== 12)
          problems.push(`${probe.rowsAfterSuspend} rows after suspending one, expected 12`)
        if (probe.suspendedRows !== 1)
          problems.push(`${probe.suspendedRows} rows say suspended, expected exactly 1`)
        if (probe.firstRowSuspended !== true)
          problems.push('the row that was ticked is not the row that says suspended')
        if (probe.otherRowsSuspended !== false)
          problems.push('a row that was never selected says suspended')
        if (probe.totalAfterSuspend !== '12 cards match')
          problems.push(`the total after a suspend read: ${probe.totalAfterSuspend}`)
        if (probe.bulkBarGone !== true)
          problems.push('the bulk bar stayed after the suspend landed')
        const sent = probe.suspendCall ?? []
        if (
          sent.length !== 1 ||
          sent[0].action !== 'suspend' ||
          JSON.stringify(sent[0].ids) !== '[1]'
        )
          problems.push(`the apply sent ${JSON.stringify(sent)}, expected one suspend for [1]`)
      }
      if (ctx.state.label === 'select-all') {
        if (probe.selectedAfterSelectAll !== 12)
          problems.push(`Select this page ticked ${probe.selectedAfterSelectAll} of the 12 rows`)
        if (!/12 cards/.test(probe.selectAllBar || ''))
          problems.push(`the bar did not name all twelve: ${probe.selectAllBar}`)
        if (probe.rowsAfterSuspend !== 12)
          problems.push(`${probe.rowsAfterSuspend} rows after acting on all twelve, expected 12`)
        if (probe.suspendedRows !== 12)
          problems.push(`${probe.suspendedRows} rows say suspended after acting on all twelve`)
        if (probe.bulkBarGone !== true) problems.push('the bulk bar stayed after the apply landed')
        const sent = probe.suspendCall ?? []
        if (
          sent.length !== 1 ||
          sent[0].action !== 'suspend' ||
          JSON.stringify(sent[0].ids) !== JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
        )
          problems.push(
            `the apply sent ${JSON.stringify(sent)}, expected one suspend for all twelve`,
          )
      }
      if (ctx.state.label === 'add') {
        const made = probe.createCall ?? []
        if (made.length !== 1) problems.push(`${made.length} create requests were sent, expected 1`)
        else if (made[0].body?.content?.basic?.front !== 'What does the mitochondrion make?')
          problems.push(`the create carried ${JSON.stringify(made[0].body)}, not the typed card`)
        if (probe.serverHasNewCard !== true)
          problems.push('the fixture server did not gain the new card')
        if (probe.totalAfterAdd !== '13 cards match')
          problems.push(`the total after the add read: ${probe.totalAfterAdd}`)
      }
      if (probe.rawKeys > 0) problems.push('a raw catalog key is on screen')
      if (probe.checkboxOverlapsTitle) problems.push('the row checkbox runs under the card text')
      if (typeof probe.checkboxGap === 'number' && probe.checkboxGap < 8)
        problems.push(`only ${probe.checkboxGap}px between the checkbox and the card text`)
      if (typeof probe.rowOverflow === 'number' && probe.rowOverflow > 1)
        problems.push(`the row scrolls sideways by ${probe.rowOverflow}px`)
      return problems
    },
  },

  /**
   * `/planner` and the three redesign directions drawn on top of it.
   *
   * The baseline state is the shipped page; `a`, `b` and `c` are prototypes composed from the same
   * shipped cards and the same `/api/*` answers (`planner-fixtures.ts`), rendered at the width the
   * redesign was argued at. The probe is the measurement the issue cites: how many surfaces compete,
   * how many controls exist, where the first real control starts, how many type voices a reader
   * meets above the fold, and how tall the page is.
   */
  planner: {
    // Not readOnly: the page posts the day ledger on mount (/api/study-days), four times, before
    // anything is clicked. Declaring that request is the honest statement - the preset asserts the
    // page sends it - and it is what stops every planner run ending dirty on a write nobody named.
    writes: [{ method: 'POST', path: '/api/study-days' }],
    page: 'planner.html',
    states: ['baseline', 'a', 'b', 'c'].flatMap((variant) =>
      ['en', 'ar'].map((locale) => ({
        label: `${variant}-${locale}`,
        query: `variant=${variant}&locale=${locale}`,
        vars: { variant, locale },
      })),
    ),
    widths: [
      { width: 390, height: 844 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 1400,
    reducedMotion: true,
    name: 'planner/planner-{state}-{width}-{theme}.png',
    probe: (page) => page.evaluate(measureInPage),
  },

  /**
   * The lesson discussion's write paths, driven through the real panel (spec 20.9). Each action is a
   * click on the page's own control; the fixture server (`discussion-entry.tsx`) keeps the questions,
   * so the run asserts the requests the page sent AND the list the fixture holds afterwards.
   *
   * What a run can claim: the panel sent ask / answer / accept / remove-own with these bodies, the
   * fixture changed its question list accordingly, an action it does not implement (report) came back
   * 400 and changed nothing, and a route it does not stand in for (moderate) came back 404.
   */
  'discussion-write': {
    page: 'discussion.html',
    states: [
      { label: 'learner', query: 'as=learner&lang=en' },
      { label: 'teacher', query: 'as=teacher&lang=en' },
    ],
    widths: [{ width: 390, height: 900 }],
    themes: ['light'],
    themeMode: 'atelier',
    settle: 900,
    fullPage: false,
    name: 'discussion-write/{state}-{width}-{theme}.png',
    writes: [
      {
        state: 'learner',
        method: 'POST',
        path: '/api/curriculum/discussion',
        where: (b) =>
          b?.action === 'ask' &&
          b?.body === 'Does the pretest effect work for maths?' &&
          b?.lessonId === 41 &&
          b?.courseId === 12,
      },
      {
        state: 'learner',
        method: 'POST',
        path: '/api/curriculum/discussion',
        where: (b) =>
          b?.action === 'answer' &&
          b?.body === 'Yes, if you check your guess against the worked answer.',
      },
      {
        state: 'learner',
        method: 'POST',
        path: '/api/curriculum/discussion',
        where: (b) => b?.action === 'accept' && typeof b?.answerId === 'string',
      },
      {
        state: 'learner',
        method: 'POST',
        path: '/api/curriculum/discussion',
        where: (b) => b?.action === 'remove-own',
      },
      {
        state: 'learner',
        method: 'POST',
        path: '/api/curriculum/discussion',
        expectStatus: 400,
        where: (b) => b?.action === 'report',
      },
      {
        state: 'teacher',
        method: 'POST',
        path: '/api/curriculum/discussion/moderate',
        expectStatus: 404,
        where: (b) => b?.action === 'remove',
      },
    ],
    interact: async (page, ctx) => {
      const probe = {}
      const panel = page.locator('[data-testid="lesson-discussion"]')
      await panel.waitFor()
      const snapshot = () =>
        page.evaluate(() => JSON.parse(JSON.stringify(window.discussionHarness.questions())))
      if (ctx.state.label === 'learner') {
        const ask = 'Does the pretest effect work for maths?'
        await panel.getByLabel('Your question').fill(ask)
        await panel.getByRole('button', { name: 'Post the question' }).click()
        const thread = panel.locator('li', { hasText: ask }).first()
        await step('the asked question appears in the list', thread.waitFor())
        probe.afterAsk = await snapshot()
        const answer = 'Yes, if you check your guess against the worked answer.'
        await thread.getByLabel('Your answer').fill(answer)
        await thread.getByRole('button', { name: 'Post the answer' }).click()
        await step('the answer appears under the question', thread.getByText(answer).waitFor())
        probe.afterAnswer = await snapshot()
        await thread.getByRole('button', { name: 'Accept this answer' }).click()
        await step(
          'the answer is marked accepted',
          thread
            .getByText('Marked as the accepted answer.')
            .or(panel.getByText('Marked as the accepted answer.'))
            .first()
            .waitFor(),
        )
        probe.afterAccept = await snapshot()
        // An action the fixture does not implement: it must refuse, and change nothing.
        const before = await snapshot()
        await panel
          .locator('li', { hasText: 'Why does the second worked example' })
          .first()
          .getByRole('button', { name: 'Report', exact: true })
          .last()
          .click()
        await step(
          'the report call was answered 400',
          page.waitForFunction(() =>
            window.discussionHarness.calls().some((c) => c.status === 400),
          ),
        )
        probe.reportUnchanged = JSON.stringify(before) === JSON.stringify(await snapshot())
        await thread.getByRole('button', { name: 'Delete my question' }).click()
        await step(
          'the own question is removed in the fixture',
          page.waitForFunction(() =>
            window.discussionHarness.questions().some((q) => q.removed && q.mine),
          ),
        )
        probe.afterRemove = await snapshot()
      } else {
        const before = await snapshot()
        await panel.getByRole('button', { name: 'Remove', exact: true }).first().click()
        await step(
          'the moderate call was answered 404',
          page.waitForFunction(() =>
            window.discussionHarness.calls().some((c) => c.status === 404),
          ),
        )
        probe.moderateUnchanged = JSON.stringify(before) === JSON.stringify(await snapshot())
      }
      return { probe }
    },
    check: (probe, ctx) => {
      const problems = []
      if (ctx.state.label === 'learner') {
        const ask = 'Does the pretest effect work for maths?'
        const answer = 'Yes, if you check your guess against the worked answer.'
        const q = probe.afterAsk?.find((x) => x.body === ask)
        if (!q || q.mine !== true)
          problems.push("the fixture did not gain the asked question as the viewer's own")
        const a = probe.afterAnswer
          ?.find((x) => x.body === ask)
          ?.answers?.find((x) => x.body === answer)
        if (!a) problems.push('the fixture did not hold the answer under the asked question')
        const acc = probe.afterAccept?.find((x) => x.body === ask)
        if (
          !a ||
          acc?.acceptedAnswerId !== a.id ||
          !acc?.answers?.some((x) => x.id === a.id && x.accepted)
        )
          problems.push('accept did not mark that answer as the accepted one on the fixture')
        if (probe.reportUnchanged !== true)
          problems.push('the refused report changed the fixture list')
        const gone = probe.afterRemove?.find((x) => x.id === q?.id)
        if (!gone || gone.removed !== true || gone.body !== null)
          problems.push('remove-own did not remove the question on the fixture')
      } else if (probe.moderateUnchanged !== true)
        problems.push('the 404 moderate call changed the fixture list')
      return problems
    },
  },

  /**
   * The wrong-answer report panel's submit, driven through the real panel. The fixture server
   * (`authoring-report-entry.tsx`) stores a sent report as pending and has no outcome for it: the only
   * outcome on screen is the one report it already held at load, and `itemReport.seen` retires that.
   *
   * The 400 for a send with no item id is NOT reachable through the page (its Send button stays disabled
   * until an id is typed), so that one is asserted by posting to the fixture directly from the page
   * context. That checks the fixture, not the panel, and the run says so.
   */
  'authoring-report-submit': {
    page: 'authoring-report.html',
    states: [
      { label: 'standalone', query: 'as=standalone&lang=en' },
      { label: 'item', query: 'as=item&lang=en' },
    ],
    widths: [{ width: 390, height: 900 }],
    themes: ['light'],
    themeMode: 'atelier',
    settle: 900,
    fullPage: false,
    name: 'authoring-report-submit/{state}-{width}-{theme}.png',
    writes: [
      {
        state: 'standalone',
        method: 'POST',
        path: '/api/course-authoring',
        where: (b) =>
          b?.action === 'itemReport.send' &&
          b?.itemId === 'bank-item-9' &&
          b?.answer === 'B is correct, not C.',
      },
      {
        state: 'item',
        method: 'POST',
        path: '/api/course-authoring',
        where: (b) =>
          b?.action === 'itemReport.send' &&
          b?.itemId === 'bank-item-9' &&
          b?.answer === 'B is correct, not C.',
      },
      {
        method: 'POST',
        path: '/api/course-authoring',
        where: (b) => b?.action === 'itemReport.seen' && b?.id === 'report-1',
      },
      {
        state: 'standalone',
        method: 'POST',
        path: '/api/course-authoring',
        expectStatus: 400,
        where: (b) => b?.action === 'itemReport.send' && String(b?.itemId ?? '').trim() === '',
      },
    ],
    interact: async (page, ctx) => {
      const probe = {}
      await page
        .getByText('Thank you. We checked this item and corrected its marked answer.')
        .waitFor()
      if (ctx.state.label === 'standalone') await page.getByLabel('Item id').fill('bank-item-9')
      await page.getByLabel('The answer you think is right').fill('B is correct, not C.')
      await page.getByRole('button', { name: 'Send the report' }).click()
      await page.getByText('Report sent.', { exact: false }).waitFor()
      probe.reports = await page.evaluate(() =>
        JSON.parse(JSON.stringify(window.authoringReportHarness.reports())),
      )
      probe.outcomeRows = await page.locator('ul li').count()
      probe.badges = await page.locator('ul li').allInnerTexts()
      if (ctx.state.label === 'standalone') {
        // Fixture-direct: the page cannot send this (the button is disabled with no id).
        probe.noItemStatus = await page.evaluate(async () => {
          const res = await fetch('/api/course-authoring?workspaceId=w', {
            method: 'POST',
            body: JSON.stringify({ action: 'itemReport.send', itemId: '  ', answer: 'x' }),
          })
          return res.status
        })
        probe.reportsAfterNoItem = await page.evaluate(
          () => window.authoringReportHarness.reports().length,
        )
      }
      return { probe }
    },
    check: (probe, ctx) => {
      const problems = []
      const sent = probe.reports?.find((r) => r.id !== 'report-1')
      if (!sent) problems.push('the fixture did not store the sent report')
      else {
        if (sent.state !== 'pending')
          problems.push(`the sent report is "${sent.state}", expected pending`)
        if (sent.itemId !== 'bank-item-9' || sent.answer !== 'B is correct, not C.')
          problems.push(`the stored report carries ${JSON.stringify(sent)}`)
      }
      if (probe.reports?.length !== 2)
        problems.push(`the fixture holds ${probe.reports?.length} reports, expected 2`)
      // The only outcome line is the report decided before load; nothing was decided for the new one.
      if (probe.outcomeRows !== 1)
        problems.push(`${probe.outcomeRows} outcome rows on screen, expected 1`)
      if ((probe.badges ?? []).some((t) => /pending/i.test(t)))
        problems.push('a pending report is shown as an outcome')
      if (ctx.state.label === 'standalone') {
        if (probe.noItemStatus !== 400)
          problems.push(`a send with no item id answered ${probe.noItemStatus}, expected 400`)
        if (probe.reportsAfterNoItem !== 2) problems.push('the refused send was stored')
      }
      return problems
    },
  },

  /** Blocks nested inside a column and inside a tab (#3842): they must draw, not disappear. */
  nested: {
    page: 'nested.html',
    // The shell loads `nested-bundle.js`; the runner builds it when it is not on disk.
    bundles: ['nested'],
    states: [{ label: 'nested', query: '', vars: {} }],
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light'],
    themeMode: 'atelier',
    settle: 600,
    readOnly: true,
    name: 'nested/nested-{state}-{width}-{theme}.png',
  },

  /**
   * `/forms` with a form open: the Embed and Abuse tabs, which are the two panels a forms PR keeps
   * changing and no shot has ever shown.
   *
   * `forms-503.html` answers every read 503, so it can only show the page's failure state - no form
   * exists to select and both panels take a `formId`. `forms-fixture.html` answers the four reads
   * those panels make (workspaces, databases, the form list, and each panel's own payload), so these
   * shots carry data rather than the empty state the 503 shell already proved.
   *
   * The tab comes from the page's own deep link (`?form=<id>&tab=<tab>`, read on mount by
   * `FormsWorkspace`), which is the route a notice links to, so the shot lands on the panel under
   * review without a click.
   */
  /**
   * The dashboard inside its real `AppShell` (#2207): what the owner sees, not a route in a column.
   *
   * The palette is set explicitly and the mode is the frame's own, so a palette whose character is
   * light can be photographed light. Two steps the entry cannot know about are here rather than in
   * it, both from SHELL-FRAMES.md: the shell's logo is an absolute `/icon.svg` that a `file://`
   * document cannot resolve, and the first-run permission nudges queue over the header.
   */
  'dashboard-shell': {
    page: 'dashboard-shell.html',
    bundles: ['dashboard-shell'],
    // The shell posts its layout state on mount; declaring it is the harness's accounting, not a
    // claim that anything was saved - the page is a file:// document with no server behind it.
    writes: [{ method: 'POST', path: '/api/layouts' }],
    states: [{ label: 'atelier', query: '', vars: {} }],
    widths: [
      { width: 360, height: 900 },
      { width: 1280, height: 900 },
    ],
    themes: ['light'],
    themeMode: 'palette',
    palette: 'atelier',
    // The phone frame is the viewport: the bottom tab bar is fixed, and a full-page capture pastes
    // it into the middle of the image, which reads as a broken layout.
    fullPage: false,
    settle: 900,
    name: 'shell/shell-{state}-{width}-{theme}.png',
    interact: async (page, ctx) => {
      const icon = readFileSync(join(import.meta.dirname, '..', 'public', 'icon.svg'))
      // Carry the runner's palette into storage, then reload: the shell's own ThemeSync reads the
      // palette and resolves the mode from it, so the frame is the app's resolution and not a class
      // the harness painted on.
      //
      // `LH_SEED_THEME=0` photographs the nothing-stored path, where the palette alone decides the
      // mode - the case #2207 is about. Otherwise the frame's mode is stored explicitly, because a
      // dark-first palette cannot be shot light (nor a light-first one dark) any other way. The seed
      // runs as an init script so it is in place before the reloaded document's own scripts read it.
      const palette = await page.evaluate(() => document.documentElement.dataset.theme || 'atelier')
      const seedTheme = process.env.LH_SEED_THEME === '0' ? null : ctx.theme
      await page.addInitScript(
        ({ name, theme }) => {
          try {
            localStorage.setItem('lh-palette', name)
            if (theme) localStorage.setItem('lh-theme', theme)
            else localStorage.removeItem('lh-theme')
          } catch {
            // storage restrictions are not this frame's subject
          }
        },
        { name: palette, theme: seedTheme },
      )
      // The route has to exist before the document asks for the icon, so reload once with it in place.
      await page.route('**/icon.svg', (route) =>
        route.fulfill({ status: 200, contentType: 'image/svg+xml', body: icon }),
      )
      await page.reload({ waitUntil: 'load' })
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const later = page.getByRole('button', { name: 'Later' })
        if ((await later.count()) === 0) break
        await later
          .first()
          .click({ timeout: 2000 })
          .catch(() => {})
        await page.waitForTimeout(200)
      }
      return {}
    },
  },

  'forms-fixture': {
    page: 'forms-fixture.html',
    // The shell picks its entry from the query: `forms-bundle.js` in English, `forms-ar-bundle.js`
    // for `lang=ar`. Both have to exist or the Arabic states shoot a blank page, so the runner
    // builds whichever is missing before the first shot.
    bundles: ['forms', 'forms-ar'],
    // The shell answers every read from a stub and the only click is the Embed chip, which is a tab
    // and not a write control. A run's probe (`fetches`) shows GET only - workspaces, databases, the
    // form list, the embed payload, the abuse payload, purge-burst - so this preset makes no claim
    // about a write and says so rather than declaring an empty `writes` list.
    readOnly: true,
    states: [
      { label: 'embed', query: 'form=f1&tab=embed', vars: { tab: 'embed' } },
      { label: 'embed-ar', query: 'form=f1&tab=embed&lang=ar', vars: { tab: 'embed' } },
      { label: 'abuse', query: 'form=f1&tab=abuse', vars: { tab: 'abuse' } },
      { label: 'abuse-ar', query: 'form=f1&tab=abuse&lang=ar', vars: { tab: 'abuse' } },
    ],
    widths: [
      { width: 390, height: 844 },
      { width: 1280, height: 900 },
    ],
    themes: ['light', 'dark'],
    themeMode: 'atelier',
    settle: 1500,
    name: 'forms/forms-{state}-{width}-{theme}.png',
    // Which reads the page actually made, so a shot that shows a failure state says which call it
    // failed on instead of leaving the reader to guess.
    probe: (page) =>
      page.evaluate(() => ({
        fetches: window.__fetchLog || [],
        alert: (document.querySelector('[role=alert]') || {}).textContent || '',
        selects: [...document.querySelectorAll('select')].map((s) => s.value),
        errors: window.__errors || [],
        clicked: window.__clicked || null,
      })),
  },
  // The /focus redesign brief: the page is not understandable, so the shot is read as a first-time
  // visitor reads it. `baseline` is the page as it ships; the three directions are the proposals.
  // The probe turns the brief's own test into a number: where the first primary action sits at 390,
  // measured from the top of the page. Anything past one phone screen (844px) means a person has to
  // scroll before the page tells them what to do.
  // The eleven pages in the focus-and-sessions family, as they ship, at phone width in both themes.
  // One render per page is what each page audit cites as its before state.
  pages: {
    legacy: null,
    // No write. Each of the eleven pages mounts with `window.fetch` answering 404
    // (`pages-entry.tsx`) and reads only. Read page by page, and the studio each one delegates to:
    // focus/goals and focus/review (FocusGoalCard, WeeklyReviewCard, PlannedVersusDone), sessions
    // (SessionsStudio, whose mount effect calls `load()` — a GET — and whose three POSTs are revoke
    // buttons), study-session (StudySessionStudio; StudyTogetherPanel's `createRoom` is a submit),
    // session-regions (SessionRegionStudio's `answer` is a button), weekly (`validate` is a button),
    // sleep-tmr (`mintRecent`, `recordPlayback` and the night loop are buttons), srl
    // (`handleSaveCycle` is a button), motivation (`logActivity`, `completeQuest`, the goal and
    // commitment forms are buttons), readiness (no request at all).
    readOnly: true,
    page: 'pages.html',
    states: [
      'focus-goals',
      'focus-review',
      'sessions',
      'study-session',
      'study-session-timer',
      'session-regions',
      'weekly',
      'sleep-tmr',
      'srl',
      'motivation',
      'readiness',
    ].map((slug) => ({ label: slug, query: `p=${slug}`, vars: { slug } })),
    widths: [{ width: 390, height: 844 }],
    themes: ['light', 'dark'],
    themeMode: 'both',
    settle: 1400,
    touch: true,
    name: 'pages/{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const root = document.getElementById('root')
        const text = root?.innerText || ''
        const main = root && root.firstElementChild
        return {
          docHeight: document.documentElement.scrollHeight,
          headings: [...document.querySelectorAll('h1,h2,h3')].map((h) =>
            (h.textContent || '').trim().slice(0, 60),
          ),
          buttons: document.querySelectorAll('button').length,
          inputs: document.querySelectorAll('input,textarea,select').length,
          panels: document.querySelectorAll('.panel').length,
          primaryLabel: (document.querySelector('.btn')?.innerText || '').trim().slice(0, 40),
          blank: text.trim().length === 0,
          width: main ? Math.round(main.getBoundingClientRect().width) : null,
        }
      }),
    check: (probe) => (probe.blank ? ['rendered nothing'] : []),
  },

  'focus-directions': {
    // No write: every state is reached by query string (`d`, `lang`, `running`, `task`), not by an
    // action, so the shot loads a URL and probes the DOM. /focus does POST `/api/distractions` and
    // `/api/focus/max` (page.tsx:290, :301, :670), but all three sit behind handlers the preset never
    // invokes. Unrun: no shot was taken here, so a run that shows a write should move this to
    // `writes` with the endpoint named.
    readOnly: true,
    legacy: null,
    page: 'focus-directions.html',
    states: [
      // The idle screen a first-time reader meets, in both languages.
      ...['baseline', 'one-block', 'today', 'lock-in'].flatMap((d) =>
        ['en', 'ar'].map((lang) => ({
          label: `${d}-${lang}`,
          query: `d=${d}&lang=${lang}`,
          vars: { d, lang },
        })),
      ),
      // The same page after the one primary action: the state change each direction promises.
      ...['one-block', 'today', 'lock-in'].flatMap((d) =>
        ['en', 'ar'].map((lang) => ({
          label: `${d}-running-${lang}`,
          query: `d=${d}&lang=${lang}&running=1&task=${encodeURIComponent(
            lang === 'ar' ? 'أعد كتابة الفقرة الأولى' : 'Rewrite the intro paragraph',
          )}`,
          vars: { d, lang },
        })),
      ),
    ],
    widths: [{ width: 390, height: 844 }],
    themes: ['light', 'dark'],
    // The app's boot script sets data-theme in both modes (`app/layout.tsx`), so atelier is the
    // palette in light and dark alike; that is what a person sees on their phone.
    themeMode: 'both',
    settle: 1400,
    touch: true,
    name: 'focus-directions/{state}-{width}-{theme}.png',
    probe: (page) =>
      page.evaluate(() => {
        const root = document.getElementById('root')
        const text = root?.innerText || ''
        const primary = document.querySelector('.btn')
        const box = primary?.getBoundingClientRect()
        return {
          primaryTop: box ? Math.round(box.top + window.scrollY) : null,
          primaryLabel: (primary?.innerText || '').trim().slice(0, 40),
          panels: document.querySelectorAll('.panel').length,
          buttons: document.querySelectorAll('button').length,
          docHeight: document.documentElement.scrollHeight,
          dir: document.documentElement.dir,
          lang: document.documentElement.lang,
          rawKeys: [
            ...new Set(text.match(/\b[a-z][a-zA-Z0-9]*(?:\.[a-z][a-zA-Z0-9]*){2,}\b/g) || []),
          ],
          blank: text.trim().length === 0,
        }
      }),
    check: (probe, ctx) => {
      const failures = []
      if (probe.blank) failures.push('rendered nothing')
      if (probe.rawKeys.length) failures.push(`raw keys visible: ${probe.rawKeys.join(', ')}`)
      if (ctx.state.vars.d !== 'baseline') {
        if (probe.primaryTop === null) failures.push('no primary action on the page')
        else if (probe.primaryTop > 844)
          failures.push(`first primary action at ${probe.primaryTop}px, below one phone screen`)
      }
      return failures
    },
  },
  /**
   * The three states a block only reaches by running one, photographed from the real page.
   *
   * This is the answer to "did moving the session panel out of the drawer fix the page": the running
   * bar, the break and the wrap-up are the states the old layout hid behind a shut disclosure, and a
   * claim about them that rests on a unit test is not the same as a picture of them.
   *
   * Nothing is posed. The fixture presses the page's own Start button, and then moves the clock, which
   * is what a phone does when it comes back to a block it has been away from: the bar, the break and
   * the wrap-up are drawn by the app's own machine from that. `clock` installs the fake clock before
   * the page's first script, so the start time and the jump are the same clock.
   *
   * The two writes are declared because the page really sends them: the start creates the session row
   * and the end PATCHes it. `focus-directions-entry.tsx` answers exactly those two paths, so the run
   * follows the success path a person's device follows rather than the 404 a server-less fixture gives.
   */
  'focus-session-states': {
    writes: [
      { state: 'running', method: 'POST', path: '/api/focus' },
      { state: 'running-ar', method: 'POST', path: '/api/focus' },
      { state: 'break-due', method: 'POST', path: '/api/focus' },
      { state: 'wrap-up', method: 'POST', path: '/api/focus' },
      { state: 'wrap-up', method: 'PATCH', path: '/api/focus/1' },
      { state: 'wrap-up', method: 'POST', path: '/api/sessions' },
      // The notification centre logs the block's completion on its way out.
      { state: 'wrap-up', method: 'POST', path: '/api/notifications/log' },
      { state: 'wrap-up-ar', method: 'POST', path: '/api/focus' },
      { state: 'wrap-up-ar', method: 'PATCH', path: '/api/focus/1' },
      { state: 'wrap-up-ar', method: 'POST', path: '/api/sessions' },
      { state: 'wrap-up-ar', method: 'POST', path: '/api/notifications/log' },
    ],
    legacy: null,
    page: 'focus-directions.html',
    clock: '2026-12-08T09:00:00',
    states: [
      // Started, nothing else: the clock and the bar under it.
      {
        label: 'running',
        query: 'd=baseline&lang=en&phase=running&fixture=session',
        vars: { phase: 'running' },
      },
      // The same start, in Arabic: the label and the row are the two things a Latin word shows up in.
      {
        label: 'running-ar',
        query: 'd=baseline&lang=ar&phase=running&fixture=session',
        vars: { phase: 'running' },
      },
      // The break the 20-minute rhythm brings due inside a 25-minute block.
      {
        label: 'break-due',
        query: 'd=baseline&lang=en&phase=break&fixture=session',
        vars: { phase: 'break-due' },
      },
      // The block over, with no breaks, so the wrap-up is the next thing on the page.
      {
        label: 'wrap-up',
        query: 'd=baseline&lang=en&phase=wrap&fixture=session',
        vars: { phase: 'wrap-up' },
      },
      // The same state in Arabic: the numbers are formatted per locale, so the frame has to be shot
      // in the language whose plural rules the line is written for.
      {
        label: 'wrap-up-ar',
        query: 'd=baseline&lang=ar&phase=wrap&fixture=session',
        vars: { phase: 'wrap-up' },
      },
    ],
    widths: [{ width: 390, height: 844 }],
    themes: ['light'],
    themeMode: 'both',
    settle: 1400,
    touch: true,
    name: 'focus-session-states/{state}-{width}.png',
    interact: async (page, ctx) => {
      const phase = ctx.state.vars.phase
      // The choices are made on the page's own controls: the summary's break select and the block
      // card's one start button. Writing the draft straight into the store would photograph a screen
      // nobody can produce.
      // By test id, not by label: the label is translated, and a preset that can only find its
      // controls in English cannot photograph the Arabic screen at all.
      if (phase === 'wrap-up')
        await page.selectOption('[data-testid="focus-break-interval"]', '0')
      if (phase === 'break-due')
        await page.selectOption('[data-testid="focus-break-interval"]', '20')
      await page.getByTestId('focus-start').click()
      await page.waitForSelector('[data-testid="focus-running-bar"]', { timeout: 20000 })
      // Time is moved with `fastForward`, not by setting the system time: the block's length is
      // measured against the monotonic clock (AMB-5300), so a wall-clock-only jump is deliberately
      // ignored and would photograph a block that never ends. Each call fires the page's own
      // one-second ticks, and the stages stay separate because a phase change re-creates that
      // interval in a React effect, which only runs between stages.
      const forward = async (minutes) => {
        await page.clock.fastForward(minutes * 60_000)
        await page.waitForTimeout(400)
      }
      if (phase === 'break-due') {
        await forward(21)
        await page.waitForSelector('[data-testid="focus-break-panel"]', { timeout: 20000 })
      }
      if (phase === 'wrap-up') {
        // The block's own 25 minutes, then the break that follows it. Stepping past the block's end
        // in the first jump is what used to make the wrap-up read 26 minutes: focus keeps accruing
        // until the wrap-up renders, so a coarse jump turns a one-second behaviour into a one-minute
        // number. Two stages, each ending where the thing they move to begins.
        await forward(25)
        await forward(5)
        await page.waitForSelector('[data-testid="focus-wrapup"]', { timeout: 20000 })
      }
    },
    probe: (page) =>
      page.evaluate(() => {
        const root = document.getElementById('root')
        const text = root?.innerText || ''
        const clock = document.querySelector('[data-testid="focus-clock"]')
        return {
          bar: document.querySelector('[data-testid="focus-running-bar"]') !== null,
          breakPanel: document.querySelector('[data-testid="focus-break-panel"]') !== null,
          wrapPanel: document.querySelector('[data-testid="focus-wrapup"]') !== null,
          summary: document.querySelector('[data-testid="focus-start-summary"]') !== null,
          clock: (clock?.innerText || '').trim().slice(0, 12),
          rawKeys: [
            ...new Set(text.match(/\b[a-z][a-zA-Z0-9]*(?:\.[a-z][a-zA-Z0-9]*){2,}\b/g) || []),
          ],
          blank: text.trim().length === 0,
        }
      }),
    check: (probe, ctx) => {
      const failures = []
      if (probe.blank) failures.push('rendered nothing')
      if (probe.rawKeys.length) failures.push(`raw keys visible: ${probe.rawKeys.join(', ')}`)
      const phase = ctx.state.vars.phase
      if (phase === 'running' && !probe.bar)
        failures.push('no running bar: the block never started')
      if (phase === 'break-due' && !probe.breakPanel) failures.push('the break never came due')
      if (phase === 'wrap-up' && !probe.wrapPanel) failures.push('no wrap-up panel')
      if (phase === 'wrap-up' && probe.summary)
        failures.push('the pre-start summary is still on the page under the wrap-up')
      return failures
    },
  },
}
