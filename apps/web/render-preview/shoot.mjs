#!/usr/bin/env node
/**
 * One runner for the component harness (RV-10).
 *
 * `apps/web/render-preview` photographs components that `next dev` cannot boot on this box (2 GB,
 * Turbopack panics on `node:dgram`), by bundling an entry with esbuild and opening it as a `file://`
 * page. It grew 16 entries, 20 `shoot-*.cjs` runners and 25 shells, each runner hand-copied from the
 * last, which is how four of them ended up shooting Playwright's default width instead of 360 and how
 * `/schedule` never got a runner at all. This is the one runner: the same launch, the same theme
 * handling, the same probe and the same exit code, with each old shot described once in `presets.mjs`.
 *
 *   cd apps/web
 *   node render-preview/shoot.mjs --preset billing-screen            # one ported runner
 *   node render-preview/shoot.mjs --preset billing-screen --out /tmp # same, other output
 *   node render-preview/shoot.mjs --all                              # every preset, in order
 *   node render-preview/shoot.mjs --list                             # the port table
 *   node render-preview/shoot.mjs --page schedule.html --widths 360,1280 --themes light,dark
 *
 * Flags that describe a shot: `--page`, `--state` (comma-separated; each becomes a query value and a
 * name fragment), `--query` (template with `{state}`/`{theme}`), `--widths`, `--themes`,
 * `--theme-mode` (`atelier`, `class`, `both`, `palette`, `query`, `none`), `--settle`, `--wait-for`,
 * `--out`, `--name` (template with `{state}`, `{width}`, `{height}`, `{theme}`, `{index}`),
 * `--no-full-page`, `--rtl`, `--lang`, `--reduced-motion`, `--base` (an http server instead of
 * `file://`), `--storage-state`, `--palette`, `--json`.
 *
 * Every shot prints what decides the layout, the same numbers the old runners printed: whether the
 * document scrolls sideways, the width of each table, the `--hub-bg`/`--hub-panel` the palette
 * resolved to, and any console or page error. A sideways scroll is a failure and exits non-zero, as
 * does any check a preset adds.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { PRESETS } from './presets.mjs'
import { lintPreset, readRecordedCalls, unbackedWrites } from './write-proofs.mjs'

const here = import.meta.dirname

/**
 * Build the bundles a preset's shell loads, if they are not on disk.
 *
 * A shell (`<page>.html`) loads `<name>-bundle.js` with a `<script src>`, and nothing in the runner
 * built it: a bundle that had never been built answered `ERR_FILE_NOT_FOUND`, and a page with no
 * app on it photographs as a blank frame rather than failing. `forms-fixture`'s two Arabic states
 * were shot that way - 7 KB of nothing, no fetches, no selects - and read as "the Arabic page is
 * empty". A preset used to name them in `bundles`, and only one preset ever did: every other shell
 * that loads `<name>-bundle.js` 404'd its own script and photographed as an empty frame with no
 * failure at all (the billing-screen and settings shells did, on a cold tree). A list a preset can
 * forget is a list that will be forgotten, so it is read from the page's own `<script src>`.
 * before the first shot so a fresh tree shoots the same frames as a warm one.
 */
/** The bundles a shell loads, read from the shell itself rather than declared beside it. */
function bundlesForShell(page) {
  const file = path.join(here, page)
  if (!fs.existsSync(file)) return []
  const html = fs.readFileSync(file, 'utf8')
  const names = new Set()
  for (const match of html.matchAll(/<script[^>]+src=["']([^"']+)["']/g)) {
    const base = path.basename(match[1])
    if (base.endsWith('-bundle.js')) names.add(base.slice(0, -'-bundle.js'.length))
  }
  return [...names]
}

function ensureBundles(names) {
  const missing = names.filter((name) => !fs.existsSync(path.join(here, `${name}-bundle.js`)))
  if (missing.length === 0) return
  console.error(`[shoot] building ${missing.join(', ')} (a shell loads <name>-bundle.js)`)
  execFileSync(process.execPath, [path.join(here, 'build.mjs'), ...missing], {
    cwd: here,
    stdio: 'inherit',
  })
  const still = names.filter((name) => !fs.existsSync(path.join(here, `${name}-bundle.js`)))
  if (still.length) throw new Error(`missing bundle(s) after build: ${still.join(', ')}`)
}

const DEFAULTS = {
  out: '/downloads',
  widths: [
    { width: 360, height: 800 },
    { width: 1280, height: 900 },
  ],
  themes: ['light', 'dark'],
  themeMode: 'atelier',
  settle: 900,
  fullPage: true,
  colorScheme: false,
  states: [{ label: '' }],
  name: '{state}-{width}-{theme}.png',
  timeout: 30000,
}

/** The probe every shot runs, before a preset's own: the numbers a person checks first. */
function commonProbe() {
  const doc = document.documentElement
  return {
    overflow: doc.scrollWidth - doc.clientWidth,
    doc: [doc.scrollWidth, doc.clientWidth],
    docHeight: doc.scrollHeight,
    // A table that is wider than its panel has to scroll inside it; the width says whether it does.
    tables: [...document.querySelectorAll('table')].map((table) => ({
      cols: table.querySelectorAll('thead th').length,
      rows: table.querySelectorAll('tbody tr').length,
      w: Math.round(table.getBoundingClientRect().width),
    })),
    // Where the first panel is on the page, for the pixel sample. Null when the frame has none.
    panelBox: (() => {
      const panel = document.querySelector('.panel')
      if (panel === null) return null
      const rect = panel.getBoundingClientRect()
      return {
        x: rect.left + rect.width / 2 + window.scrollX,
        y: rect.top + rect.height / 2 + window.scrollY,
        visible:
          rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight,
      }
    })(),
    text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 200),
  }
}

/**
 * Put a full-page capture in the state a person reaches by scrolling.
 *
 * `MotionSurface when="view"` starts at opacity 0 and only runs its entrance once it is 10% inside
 * the viewport (`useInView`, `once`). A full-page screenshot never scrolls: Playwright captures the
 * whole document in one pass from the top, so every deferred block below the fold is photographed
 * before it ever entered view and lands in the picture as an empty gap. The 390px /access shots lost
 * two panes exactly that way and read as a responsive defect. Scrolling the document through the
 * viewport first runs those entrances; the wait afterwards is the entrance duration plus its
 * stagger, so the last block is at rest when the shutter opens.
 */
async function revealDeferredSurfaces(page, settleMs) {
  const viewport = page.viewportSize()?.height ?? 800
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  const step = Math.max(200, Math.round(viewport * 0.8))
  for (let top = 0; top < height; top += step) {
    await page.evaluate((y) => window.scrollTo(0, y), top)
    await page.waitForTimeout(60)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(settleMs ?? 700)
}

/**
 * What the frame's own pixels are, read back from the PNG this shot just wrote.
 *
 * `--hub-bg` is a token, not the frame. It resolves to the palette's hub value on `:root` in both
 * modes, while a light frame paints `body` from the neutral ramp: atelier light is `rgb(253, 253,
 * 251)` cream, and the token beside it still said `#181715`. A lane read that field as the frame's
 * background, concluded the palette did not invert between modes, and was about to file it. The
 * frame had inverted correctly; the printed line was describing a variable.
 *
 * So `bg` is the most common pixel of the picture and `panel` is the pixel at the centre of the
 * first `.panel` box, both read through a canvas in the browser that took the shot, which keeps the
 * runner free of an image-decoding dependency. A frame with no panel prints no panel value.
 */
async function sampleFrame(page, png, panelBox, fullPage) {
  return page.evaluate(
    async ({ dataUrl, box, whole }) => {
      const image = new Image()
      image.src = dataUrl
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d', { willReadFrequently: true })
      context.drawImage(image, 0, 0)
      const pixels = context.getImageData(0, 0, image.width, image.height).data
      const hex = (r, g, b) =>
        `#${[r, g, b].map((value) => value.toString(16).padStart(2, '0')).join('')}`
      // The background is whatever most of the picture is, so count a coarse grid instead of every
      // pixel: a full-page shot at deviceScaleFactor 2 can be tens of millions of them.
      const counts = new Map()
      const stepX = Math.max(1, Math.floor(image.width / 200))
      const stepY = Math.max(1, Math.floor(image.height / 500))
      for (let y = 0; y < image.height; y += stepY) {
        for (let x = 0; x < image.width; x += stepX) {
          const i = (y * image.width + x) * 4
          const key = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]
          counts.set(key, (counts.get(key) ?? 0) + 1)
        }
      }
      let background = 0
      let seen = -1
      for (const [key, count] of counts) {
        if (count > seen) {
          seen = count
          background = key
        }
      }
      const at = (x, y) => {
        const i = (y * image.width + x) * 4
        return hex(pixels[i], pixels[i + 1], pixels[i + 2])
      }
      // A viewport shot starts at the scroll position; a full-page shot starts at the document's
      // origin. The box is in document coordinates, so a viewport shot has to come back to it.
      const panel =
        box === null || (!whole && !box.visible)
          ? ''
          : (() => {
              const dpr = window.devicePixelRatio || 1
              const x = Math.min(
                image.width - 1,
                Math.max(0, Math.round((box.x - (whole ? 0 : window.scrollX)) * dpr)),
              )
              const y = Math.min(
                image.height - 1,
                Math.max(0, Math.round((box.y - (whole ? 0 : window.scrollY)) * dpr)),
              )
              return at(x, y)
            })()
      return {
        bg: hex((background >> 16) & 255, (background >> 8) & 255, background & 255),
        panel,
      }
    },
    {
      dataUrl: `data:image/png;base64,${png.toString('base64')}`,
      box: panelBox,
      whole: Boolean(fullPage),
    },
  )
}

/**
 * Put the mode on `<html>`, the way `app/layout.tsx` does it (`class="dark" data-theme="atelier"`).
 * The modes are not interchangeable: the app reads both, and a dark shot with no `data-theme` is the
 * calm palette rather than the one it ships.
 */
async function applyTheme(page, theme, themeMode, palette) {
  if (themeMode === 'none' || themeMode === 'query') return
  await page.evaluate(
    ([mode, name, paletteName]) => {
      const el = document.documentElement
      const dark = mode === 'dark'
      el.classList.toggle('dark', dark)
      if (name === 'both' || name === 'palette') el.dataset.theme = paletteName || 'atelier'
      else if (name === 'atelier') {
        if (dark) el.dataset.theme = 'atelier'
        else delete el.dataset.theme
      }
      // `class`: the class only, which is the calm palette in both modes (the older runners' way).
    },
    [theme, themeMode, palette || 'atelier'],
  )
}

function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (whole, key) =>
    key in values ? String(values[key]) : whole,
  )
}

function queryFor(job, state, theme) {
  // A state's own query wins; `--query` is the job's, and an ad-hoc `--page` shot has no state that
  // carries one, so without this fallback the documented flag was silently dropped.
  const own = typeof state.query === 'function' ? state.query(state, theme) : state.query
  const query = own ?? job.query
  return query ? fill(query, { ...state.vars, theme, state: state.label }) : ''
}

function parseWidths(value) {
  return value.split(',').map((item) => {
    const [width, height] = item.split(/[x:]/)
    const parsed = Number(width)
    return { width: parsed, height: Number(height) || (parsed <= 480 ? 800 : 900) }
  })
}

async function shootOne(browser, job, preset, state, size, theme) {
  const { width, height } = size
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    ...(job.colorScheme ? { colorScheme: theme } : {}),
    ...(job.reducedMotion ? { reducedMotion: 'reduce' } : {}),
    // A phone: (pointer: coarse) matches, so the `min-h-11` touch targets apply.
    ...(job.touch ? { hasTouch: true, isMobile: true } : {}),
    ...(job.locale ? { locale: job.locale } : {}),
    ...(job.storageState ? { storageState: job.storageState } : {}),
  })
  // A fixture that answers inside the page (`window.fetch = ...`, as support-fixtures.js does) never
  // reaches the network, so the request listener below cannot see it. Wrap whatever gets assigned to
  // window.fetch, and XMLHttpRequest, so the write is recorded before any stub answers it.
  await context.addInitScript(() => {
    const seen = (window.__wireCalls = [])
    const note = (input, init) => {
      const method = String(
        init?.method || (typeof input === 'object' && input?.method) || 'GET',
      ).toUpperCase()
      if (method === 'GET' || method === 'HEAD') return
      const raw = typeof input === 'string' ? input : (input?.url ?? String(input))
      let path = raw
      try {
        path = new URL(raw, location.href).pathname
      } catch {}
      seen.push({ method, path })
    }
    let current = window.fetch
    Object.defineProperty(window, 'fetch', {
      configurable: true,
      get: () => (input, init) => {
        note(input, init)
        return current.call(window, input, init)
      },
      set: (next) => {
        current = next
      },
    })
    const open = XMLHttpRequest.prototype.open
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      note(String(url), { method })
      return open.call(this, method, url, ...rest)
    }
  })
  const page = await context.newPage()
  // Every non-GET request the browser itself sends, whatever the page records: a fixture that
  // answers inside the page never reaches here (its own recorder covers it), but a page that really
  // sends a write does, and a preset that declared nothing cannot hide it.
  const wire = []
  page.on('request', (request) => {
    const method = request.method()
    if (method === 'GET' || method === 'HEAD' || request.url().startsWith('data:')) return
    let pathname = request.url()
    try {
      pathname = new URL(request.url()).pathname
    } catch {}
    wire.push({ method, path: pathname })
  })
  page.setDefaultTimeout(job.timeout)
  const errors = []
  // An uncaught exception is not console noise: the page broke while it was being driven. It is kept
  // apart from the console chatter and turned into a failure below, so a run cannot report "clean"
  // over a page that threw.
  const pageErrors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 200))
  })
  page.on('pageerror', (error) => {
    const text = 'pageerror: ' + String(error).slice(0, 240)
    errors.push(text)
    pageErrors.push(text)
  })

  const pagePath = state.page || job.page
  const query = queryFor(job, state, theme)
  const url = job.base
    ? `${job.base.replace(/\/$/, '')}/${pagePath.replace(/^\//, '')}${query ? `?${query}` : ''}`
    : `file://${path.join(here, pagePath)}${query ? `?${query}` : ''}`

  const nameValues = {
    ...state.vars,
    preset: job.name0,
    state: state.label,
    page: pagePath,
    width,
    height,
    theme,
    index: job.index,
  }
  const shotPath = (template) => path.join(job.out, fill(template, nameValues))

  // A preset that photographs a state the clock produces declares `clock: '<ISO local time>'` and
  // the page runs on a fake clock from its first script: timers and `Date.now()` move only when the
  // preset's own `interact` moves them, so "twenty minutes into the block" is a state a shot can be
  // taken in instead of a state only a person who waited twenty minutes can see.
  if (job.clock) await page.clock.install({ time: new Date(job.clock) })
  await page.goto(url, { waitUntil: 'load' })
  await applyTheme(page, theme, job.themeMode, job.palette)
  if (job.rtl) {
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
      document.documentElement.lang = 'ar'
    })
  }
  const waitFor = state.waitFor || job.waitFor
  if (waitFor) await page.waitForSelector(waitFor, { timeout: job.timeout }).catch(() => {})
  if (job.settle) await page.waitForTimeout(job.settle)

  const ctx = { state, width, height, theme, out: job.out, shotPath, errors }
  const extra = (preset.interact && (await preset.interact(page, ctx))) || {}
  const probe = { ...(await page.evaluate(commonProbe)), ...(extra.probe || {}) }
  if (preset.probe) Object.assign(probe, await preset.probe(page, ctx))

  const file = shotPath(job.name)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  // A state may ask for the viewport rather than the whole page: a fixed bar or a modal backdrop is
  // painted at the viewport in a full-page capture, which puts it somewhere the person never sees it.
  const fullPage = state.fullPage ?? job.fullPage
  // A whole-page shot has to scroll once first, or every `when="view"` surface below the fold is
  // photographed before it entered the viewport and comes out blank.
  if (fullPage) await revealDeferredSurfaces(page, job.settle)
  // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
  // the font load is the right family at the wrong weight, which looks entirely right.
  await page.evaluate(() => document.fonts.ready)
  const png = await page.screenshot({ path: file, fullPage })
  // The bytes, so two states that drew the same screen can be caught instead of published.
  const hash = createHash('md5').update(png).digest('hex')
  // The frame's own colours, read back from the picture the shot just produced.
  const frame = await sampleFrame(page, png, probe.panelBox ?? null, fullPage)

  // A preset that has to click past its own subject (the exam's aids sheet) takes its extra shots and
  // reads its extra numbers after the main shot, so the main shot shows the screen on load.
  let afterFailure = null
  if (preset.afterShot) {
    // A preset's second half is a click away from the shot; a control that is not there is a finding
    // for that shot, not a reason to lose the pictures already taken.
    try {
      const after = (await preset.afterShot(page, ctx, probe)) || {}
      Object.assign(probe, after.probe || {})
    } catch (error) {
      afterFailure = `afterShot: ${String(error).split('\n')[0]}`
    }
  }
  // The requests the page sent, read before the page goes away: a write a preset claims is asserted
  // against these (write-proofs.mjs), not against what the page drew.
  const recorded = await page.evaluate(readRecordedCalls).catch(() => null)
  wire.push(...((await page.evaluate(() => window.__wireCalls || []).catch(() => [])) || []))
  await context.close()

  const failures = []
  if (pageErrors.length) failures.push(...pageErrors)
  if (afterFailure) failures.push(afterFailure)
  failures.push(...unbackedWrites(preset, state.label, recorded, wire))
  if (probe.overflow > 1) failures.push(`sideways scroll: ${probe.overflow}px`)
  if (preset.check) failures.push(...((await preset.check(probe, ctx)) || []))

  const label = `${state.label || pagePath} ${width}px ${theme}`
  const table = probe.tables.length ? probe.tables.map((t) => `${t.w}px`).join('/') : '-'
  probe.frameBg = frame.bg
  probe.framePanel = frame.panel
  console.log(
    `${label}: overflow=${probe.overflow}px table=${table} ` +
      `bg=${frame.bg || '(none)'} panel=${frame.panel || '(none)'} ${path.basename(file)}`,
  )
  // The common fields are on the line above; everything else is the preset's own probe.
  const printed = [
    'overflow',
    'doc',
    'docHeight',
    'tables',
    'frameBg',
    'framePanel',
    'panelBox',
    'text',
  ]
  const rest = Object.fromEntries(Object.entries(probe).filter(([key]) => !printed.includes(key)))
  if (Object.keys(rest).length) console.log(`  probe: ${JSON.stringify(rest)}`)
  if (errors.length) console.log(`  errors: ${JSON.stringify(errors.slice(0, 4))}`)
  for (const failure of failures) console.log(`  FAIL  ${failure}`)

  return { label, file, hash, state: state.label || pagePath, probe, errors, pageErrors, failures }
}

async function runJob(job, preset = {}) {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  })
  const rows = []
  let problems = 0
  try {
    for (const state of job.states) {
      for (const size of state.widths || job.widths) {
        for (const theme of job.themes) {
          const row = await shootOne(browser, job, preset, state, size, theme)
          rows.push(row)
          problems += row.failures.length
        }
      }
    }
  } finally {
    await browser.close()
  }
  // Two states of one preset that produced byte-identical pictures are not two pictures. The first
  // one is almost always the state the preset failed to leave, and a reviewer reading the pair as
  // evidence would be reading the same frame twice (issue: the wrap-up pair that agreed by being one
  // file). This fails the run rather than printing a note, because a shot that cannot differ from
  // another is a capture step that cannot fail.
  const firstByHash = new Map()
  for (const row of rows) {
    if (!row.hash) continue
    const seen = firstByHash.get(row.hash)
    if (seen && seen !== row.label) {
      problems += 1
      row.failures.push(`identical to ${seen}: both frames are ${row.hash.slice(0, 12)}`)
      console.log(`  FAIL  ${row.label} is the same picture as ${seen} (${row.hash.slice(0, 12)})`)
    } else if (!seen) {
      firstByHash.set(row.hash, row.label)
    }
  }
  if (job.resultsFile) {
    fs.writeFileSync(job.resultsFile, JSON.stringify(rows, null, 2))
    console.log(`results: ${job.resultsFile}`)
  }
  if (job.json) {
    const file = path.join(job.out, 'render-results.json')
    fs.mkdirSync(job.out, { recursive: true })
    fs.writeFileSync(file, JSON.stringify(rows, null, 2))
    console.log(`results: ${file}`)
  }
  console.log(
    `${rows.length} shot${rows.length === 1 ? '' : 's'}` +
      (problems === 0 ? ', clean' : `, ${problems} problem(s)`),
  )
  return { rows, problems }
}

function presetJob(name, overrides = {}) {
  const preset = PRESETS[name]
  if (!preset) throw new Error(`unknown preset ${name}; see --list`)
  // A preset that writes has to say which requests it asserts (write-proofs.mjs); one that does not
  // is refused before it shoots anything, rather than passing on what the page drew.
  const unasserted = lintPreset(name, preset)
  if (unasserted.length) throw new Error(`write-proof rule: ${unasserted.join('; ')}`)
  const shellBundles = preset.page ? bundlesForShell(preset.page) : []
  const declaredBundles = Array.isArray(preset.bundles) ? preset.bundles : []
  ensureBundles([...new Set([...shellBundles, ...declaredBundles])])
  const job = { ...DEFAULTS, ...preset, ...overrides, name0: name }
  job.states = (preset.states || DEFAULTS.states).map((state) =>
    typeof state === 'string' ? { label: state } : state,
  )
  // `--only a,b` keeps the states whose label contains one of the words, so one screen can be reshot.
  if (overrides.only?.length)
    job.states = job.states.filter((state) =>
      overrides.only.some((word) => state.label.includes(word)),
    )
  return { preset, job }
}

export async function runPreset(name, overrides = {}) {
  const { preset, job } = presetJob(name, overrides)
  return runJob(job, preset)
}

function usage(message) {
  if (message) console.error(message)
  console.error(
    'usage: node render-preview/shoot.mjs --preset <name> | --all | --list | --page <file.html> [...]',
  )
  process.exit(2)
}

/** The port table: every old runner, the preset that replaces it, and the one command that runs it. */
export function portTable() {
  const rows = Object.entries(PRESETS).map(([name, preset]) => ({
    preset: name,
    legacy: preset.legacy || '(new)',
    // Generated, so the presets that never declared anything need no edit: which ones can prove a write.
    proof:
      Array.isArray(preset.writes) && preset.writes.length > 0
        ? `WRITES(${preset.writes.length})`
        : preset.readOnly === true
          ? 'readOnly'
          : 'no write proof',
    command: `node render-preview/shoot.mjs --preset ${name}`,
  }))
  const width = Math.max(...rows.map((row) => row.legacy.length), 6)
  const proofWidth = Math.max(...rows.map((row) => row.proof.length))
  return rows
    .map((row) => `  ${row.proof.padEnd(proofWidth)}  ${row.legacy.padEnd(width)}  ${row.command}`)
    .join('\n')
}

export async function main(argv) {
  const overrides = {}
  const presets = []
  let all = false
  let list = false
  let raw = null

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    const next = () => {
      index += 1
      if (index >= argv.length) usage(`${arg} needs a value`)
      return argv[index]
    }
    switch (arg) {
      case '--preset':
        presets.push(...next().split(',').filter(Boolean))
        break
      case '--only':
        overrides.only = next().split(',').filter(Boolean)
        break
      case '--all':
        all = true
        break
      case '--list':
        list = true
        break
      case '--page':
        raw = { ...(raw || {}), page: next() }
        break
      case '--state':
        raw = {
          ...(raw || {}),
          states: next()
            .split(',')
            .map((label) => ({ label })),
        }
        break
      case '--query':
        raw = { ...(raw || {}), query: next() }
        break
      case '--widths':
        overrides.widths = parseWidths(next())
        break
      case '--themes':
        overrides.themes = next().split(',')
        break
      case '--theme-mode':
        overrides.themeMode = next()
        break
      case '--settle':
        overrides.settle = Number(next())
        break
      case '--wait-for':
        overrides.waitFor = next()
        break
      case '--out':
        overrides.out = path.resolve(next())
        break
      case '--name':
        overrides.name = next()
        break
      case '--no-full-page':
        overrides.fullPage = false
        break
      case '--full-page':
        overrides.fullPage = true
        break
      case '--rtl':
        overrides.rtl = true
        break
      case '--lang':
        overrides.locale = next()
        break
      case '--reduced-motion':
        overrides.reducedMotion = 'reduce'
        break
      case '--base':
        overrides.base = next()
        break
      case '--storage-state':
        overrides.storageState = next()
        break
      case '--palette':
        overrides.palette = next()
        break
      case '--json':
        overrides.json = true
        break
      default:
        usage(`unknown option ${arg}`)
    }
  }

  if (list) {
    console.log('presets:')
    console.log(portTable())
    return 0
  }

  if (raw) {
    // A one-off shot that no preset describes: `--page` plus whatever the flags say.
    const job = { ...DEFAULTS, ...raw, ...overrides, name0: 'adhoc' }
    job.states = (job.states || DEFAULTS.states).map((state) =>
      typeof state === 'string' ? { label: state } : state,
    )
    const { problems } = await runJob(job)
    return problems === 0 ? 0 : 1
  }

  const names = all
    ? Object.keys(PRESETS).filter((name) => !overrides.only || overrides.only.includes(name))
    : presets
  if (!names.length) usage()

  let problems = 0
  // A preset that cannot run is not a pass. The refusal used to escape `main` as a throw, so a
  // sweep stopped at the first preset it hit: every preset after it was never shot and never named,
  // and the output could not be told apart from a shorter sweep that finished. Name it, count it,
  // keep going with the rest, and let the count decide the exit code (#6801).
  const couldNotRun = []
  for (const name of names) {
    console.log(`\n== ${name}`)
    try {
      const result = await runPreset(name, overrides)
      problems += result.problems
    } catch (error) {
      console.log(`could not run: ${error instanceof Error ? error.message : String(error)}`)
      couldNotRun.push(name)
      problems += 1
    }
  }
  if (couldNotRun.length) {
    console.log(
      `\n${couldNotRun.length} preset${couldNotRun.length === 1 ? '' : 's'} could not run: ` +
        couldNotRun.join(', '),
    )
  }
  return problems === 0 ? 0 : 1
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)
if (invokedDirectly) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error instanceof Error ? error.message : error)
      process.exit(1)
    },
  )
}
