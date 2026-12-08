#!/usr/bin/env node
/**
 * Drives the one flow the immersive scene screen exists for, in a real browser, and records what
 * both screens show and what the screens sent.
 *
 *   cd apps/web
 *   node render-preview/drive-scene-wiring.mjs --out /downloads/scene-wiring --tag after
 *
 * The flow: pick the clock on the Focus Time page, start a block there, open the immersive scene
 * from that page, pause the block on the scene, extend it, come back to Focus Time, then end the
 * block on the scene. Every step screenshots the page and reads the timer, the task, the recorded
 * API calls and the persisted timer state, so a claim about the wiring is a set of observations
 * rather than a reading of the code.
 *
 * The same script runs against a tree without the change (`--tag before`).
 */
import fs from 'node:fs'
import path from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const here = import.meta.dirname

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : process.argv[index + 1]
}

const outDir = arg('out', '/downloads/scene-wiring')
const tag = arg('tag', 'run')
const width = Number(arg('width', '1280'))
const height = Number(arg('height', '900'))

fs.mkdirSync(outDir, { recursive: true })

const BUNDLE = path.join(here, 'scene-wiring-bundle.js')

async function bundle() {
  await build({
    bundle: true,
    entryPoints: [path.join(here, 'scene-wiring-entry.tsx')],
    outfile: BUNDLE,
    tsconfig: path.join(here, 'tsconfig.json'),
    jsx: 'automatic',
    format: 'iife',
    define: { 'process.env.NODE_ENV': '"development"' },
    banner: {
      js: 'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;',
    },
    alias: {
      'next/link': path.join(here, 'scene-wiring-link.tsx'),
      'next/navigation': path.join(here, 'scene-wiring-navigation.tsx'),
      '@/lib/transport': path.join(here, 'scene-wiring-transport.ts'),
    },
    external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
    loader: { '.svg': 'dataurl' },
    logLevel: 'warning',
  })
}

const chromePath =
  process.env.BROWSER_RENDER_CHROME && fs.existsSync(process.env.BROWSER_RENDER_CHROME)
    ? process.env.BROWSER_RENDER_CHROME
    : '/usr/bin/google-chrome'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function main() {
  await bundle()
  const browser = await chromium.launch({
    executablePath: fs.existsSync(chromePath) ? chromePath : undefined,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  })
  const context = await browser.newContext({ viewport: { width, height } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(`pageerror: ${String(error)}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })

  const steps = []
  const shot = async (name) => {
    const file = path.join(outDir, `${tag}-${name}.png`)
    // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
    // the font load is the right family at the wrong weight, which looks entirely right.
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: file, fullPage: false })
    return file
  }

  // Clicks the first button/link whose aria-label, title or own text is one of the given strings.
  // Runs inside the page and calls .click() on the element, so a control that fades its container
  // (pointer-events: none) or sits under another bar is still pressed - the point is to exercise
  // the handlers, not to grade the hit area.
  const press = async (...spec) =>
    page.evaluate((spec) => {
      const norm = (value) => (value ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
      const all = Array.from(document.querySelectorAll('button,a,[role="button"]'))
      const names = spec.map(norm)
      const exact = all.find((el) => {
        const own = [el.getAttribute('aria-label'), el.getAttribute('title'), el.textContent]
        return own.some((value) => names.includes(norm(value)))
      })
      const loose = all.find((el) => {
        const own = norm(
          `${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('title') ?? ''} ${el.textContent ?? ''}`,
        )
        return names.some((name) => own.includes(name))
      })
      const target = exact ?? loose
      if (!target) return { pressed: null, found: false }
      target.click()
      return {
        pressed: norm(target.getAttribute('aria-label')) || norm(target.textContent).slice(0, 48),
        found: true,
      }
    }, spec)

  const read = async () =>
    page.evaluate(() => {
      const text = (selector) => {
        const node = document.querySelector(selector)
        return node ? (node.textContent ?? '').trim() : null
      }
      const attr = (selector, name) => {
        const node = document.querySelector(selector)
        return node ? node.getAttribute(name) : null
      }
      const calls = (window.__calls ?? []).map((call) => ({
        method: call.method,
        path: call.path,
        body: call.body,
      }))
      const stored = {}
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index)
        if (key) stored[key] = localStorage.getItem(key)
      }
      let timer = null
      try {
        timer = JSON.parse(stored['lh-focus-timer-state'] ?? 'null')
      } catch {
        timer = null
      }
      return {
        hash: window.location.hash,
        focusClock: text('[data-testid="focus-clock"]'),
        focusRunningPanel: /FOCUS SESSION/i.test(document.body.innerText),
        focusHandoff: text('[data-scene-handoff]'),
        sceneSession: attr('[data-scene-session]', 'data-scene-session'),
        sceneTimer: text('[role="timer"]'),
        sceneTask: text('[data-scene-task]'),
        sceneClock: text('[data-scene-clock]'),
        scenePausedLabel: attr('[role="dialog"] button[aria-label="Play"]', 'aria-label'),
        timer:
          timer === null
            ? null
            : {
                phase: timer.phase,
                plannedMinutes: timer.plannedMinutes,
                paused: timer.pausedRemainingSeconds !== null,
                extensions: timer.extensions,
                leaks: timer.leaks,
                task: timer.task,
                serverSessionId: timer.serverSessionId,
              },
        calls,
        stored,
      }
    })

  const record = async (step, extra) => {
    const state = await read()
    steps.push({ step, shot: await shot(step), ...(extra ? { pressed: extra } : {}), state })
  }

  // 1. The Focus Time page: pick the clock the scene has to show, then start a block.
  await page.goto(`file://${here}/scene-wiring.html#/focus`)
  await page.waitForTimeout(1800)
  await record('focus-idle')
  const clockPressed = await press('24-hour', 'digital 24')
  await sleep(400)
  await record('focus-clock-chosen', clockPressed)

  const startPressed = await press('Start session', 'Start a session', 'Start focus session')
  await page.waitForTimeout(2200)
  await record('focus-running', startPressed)

  // 2. The immersive screen, opened from the Focus Time page.
  const scenePressed = await press('Immersive scene')
  await page.waitForTimeout(1800)
  await record('scene-opened', scenePressed)

  // 3. Pause the block on the scene.
  const pausePressed = await press('Pause')
  await page.waitForTimeout(1200)
  await record('scene-paused', pausePressed)

  // 4. Extend the block from the scene.
  const extendPressed = await press('Extend session')
  await sleep(400)
  const plusPressed = await press('+10 min')
  await page.waitForTimeout(1200)
  await record('scene-extended', { extendPressed, plusPressed })

  // 5. Back to the Focus Time page, which has to show the paused, extended block.
  const exitPressed = await press('Exit scene')
  await page.waitForTimeout(1800)
  await record('focus-after-scene', exitPressed)

  // 6. End the block on the scene, and read what the server was told.
  const backPressed = await press('Immersive scene')
  await page.waitForTimeout(1200)
  const endPressed = await press('End session')
  await sleep(400)
  const confirmPressed = await press('End it now?')
  await page.waitForTimeout(1500)
  await record('scene-ended', { backPressed, endPressed, confirmPressed })

  const report = { tag, width, height, errors, steps }
  fs.writeFileSync(path.join(outDir, `${tag}-report.json`), JSON.stringify(report, null, 2))
  console.log(
    JSON.stringify(
      {
        tag,
        errors,
        steps: steps.map((step) => ({
          step: step.step,
          pressed: step.pressed ?? null,
          hash: step.state.hash,
          focusClock: step.state.focusClock,
          focusRunningPanel: step.state.focusRunningPanel,
          focusHandoff: step.state.focusHandoff,
          scene: {
            session: step.state.sceneSession,
            timer: step.state.sceneTimer,
            task: step.state.sceneTask,
            clock: step.state.sceneClock,
            playButton: step.state.scenePausedLabel,
          },
          timer: step.state.timer,
          calls: step.state.calls.map((call) => `${call.method} ${call.path} ${call.body ?? ''}`),
        })),
      },
      null,
      2,
    ),
  )
  await browser.close()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
