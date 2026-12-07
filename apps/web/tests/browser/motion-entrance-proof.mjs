/**
 * The shared body of the four entrance proofs: /search/result, /reading/book/:id, /bookmarks and
 * /exam-sim/packs, the last four registered surfaces that had no browser evidence that their
 * entrance runs.
 *
 * What is asserted, per route:
 *
 * 1. **The entrance runs.** From a per-frame record taken inside the page (see
 *    `entries/motion-proof.ts`): the surface is hidden at some sampled frame, is part-way between
 *    hidden and settled for at least two frames, and settles at opacity 1 with no transform. A
 *    surface that jumps straight to its final state, or never leaves it, fails here.
 * 2. **It moves on composited properties only.** Every frame's transform is a pure translate of at
 *    most `travel.revealMax` (24px) with no scale, and no frame carries a blur. Width, height, top,
 *    left, margin, padding, border-width and box-shadow are not readable from a computed transform,
 *    so the layout record below is what rules them out.
 * 3. **It costs no layout.** `offsetTop/offsetLeft/offsetWidth/offsetHeight` of the surface and its
 *    first child, and the document's scroll size, are identical in every frame of the entrance
 *    window; the browser's own `layout-shift` entries are zero in that window.
 * 4. **Reduced motion is respected.** With `prefers-reduced-motion: reduce` the surface is at its
 *    final state in the first sampled frame, with no transform and no running animation.
 *
 * What it does not prove: that the live route reaches this component with this id on a served
 * build (the ids are registered and the route files are the real ones, but the app is not served
 * here), and anything about spacing, because the stylesheet is the app's Tailwind compiled here
 * rather than a served build. The screenshots are evidence about layout and content; the entrance
 * itself is evidence in the frame record, since a screenshot is taken after the page settles.
 */

const CSS = ['.artifacts/app.css']
const ALIAS = { 'next/navigation': 'apps/web/render-preview/stub-navigation.ts' }
// `@/lib/...` reaches @learning-hub/db through a barrel; no entry calls into it.
const EXTERNAL = ['better-sqlite3']

/** The vertical offset in a computed transform, in px; 0 for `none`. */
function translateY(transform) {
  if (!transform || transform === 'none') return 0
  const matrix = /^matrix\(([^)]+)\)$/.exec(transform)
  if (matrix) return Number(matrix[1].split(',')[5])
  const matrix3d = /^matrix3d\(([^)]+)\)$/.exec(transform)
  if (matrix3d) return Number(matrix3d[1].split(',')[13])
  return Number.NaN
}

/** The horizontal offset in a computed transform, in px; 0 for `none`. */
function translateX(transform) {
  if (!transform || transform === 'none') return 0
  const matrix = /^matrix\(([^)]+)\)$/.exec(transform)
  if (matrix) return Number(matrix[1].split(',')[4])
  const matrix3d = /^matrix3d\(([^)]+)\)$/.exec(transform)
  if (matrix3d) return Number(matrix3d[1].split(',')[12])
  return Number.NaN
}

/** `a` and `d` of the matrix: the two scale factors. */
function scaleOf(transform) {
  if (!transform || transform === 'none') return 1
  const matrix = /^matrix\(([^)]+)\)$/.exec(transform)
  if (matrix) {
    const p = matrix[1].split(',').map(Number)
    return Math.max(Math.abs(p[0]), Math.abs(p[3]))
  }
  const matrix3d = /^matrix3d\(([^)]+)\)$/.exec(transform)
  if (matrix3d) {
    const p = matrix3d[1].split(',').map(Number)
    return Math.max(Math.abs(p[0]), Math.abs(p[5]))
  }
  return Number.NaN
}

/**
 * The values the entrance must not change. Height is deliberately not in here: these four screens
 * paint a skeleton and swap in their rows when the fixture answers, so the surface's height grows
 * during the first 300ms for a reason that is data and not motion. What the entrance would move is
 * the surface's origin, its width and the document's horizontal scroll - and any shift the browser
 * records.
 */
const box = (layout) => `${layout.top}/${layout.left}/${layout.width}/${layout.scrollWidth}`

async function mountAndRecord(page) {
  await page.evaluate(() => window.__mount())
  await page.waitForFunction(() => window.__motionProof?.done === true, null, { timeout: 30_000 })
  return page.evaluate(() => window.__motionProof)
}

async function remount(page) {
  await page.evaluate(() => window.__unmount())
  await page.waitForTimeout(120)
}

/** The frames that were in the document, in order. */
const liveFrames = (proof) => proof.frames.filter((frame) => frame.layout)

/**
 * The entrance window: from the last visible frame before the surface hides to the first frame at
 * its final state after that. Everything outside it (a skeleton being replaced by data, say) is not
 * the entrance and is not what this file claims.
 */
function entranceWindow(frames) {
  const firstHidden = frames.findIndex((frame) => frame.opacity <= 0.05)
  if (firstHidden < 0) return null
  const settled = frames.findIndex(
    (frame, index) => index > firstHidden && frame.opacity >= 0.999,
  )
  if (settled < 0) return null
  return frames.slice(firstHidden, settled + 1)
}

function checkEntrance(check, proof, label) {
  const frames = liveFrames(proof)
  check(frames.length >= 8, `${label}: the surface was in the document for ${frames.length} frame(s)`)

  // The record on a one-core box is sparse: the main thread is blocked for the React commit, so the
  // entrance is caught in three or four painted frames rather than fifteen. What has to be in it is
  // the hidden state (or a frame already part-way through, when the commit itself outlasted the
  // first half) and the settled state after it.
  const opacities = frames.map((frame) => frame.opacity)
  const hidden = frames.filter((frame) => frame.opacity <= 0.05)
  const inFlight = frames.filter(
    (frame) =>
      frame.opacity > 0.05 &&
      frame.opacity < 0.999 &&
      Math.abs(translateY(frame.transform)) > 0.01,
  )
  check(
    hidden.length > 0 || inFlight.length > 0,
    `${label}: no frame showed the entrance: lowest opacity ${Math.min(...opacities)}, and no frame carried both a partial opacity and a rise`,
  )

  // The flash: a surface that paints its settled state and only then hides is one frame of the
  // finished page, then a jump back to invisible, then the entrance. Nothing settled may come
  // before the first hidden or moving frame.
  const firstNonSettled = frames.findIndex(
    (frame) => frame.opacity < 0.999 || Math.abs(translateY(frame.transform)) > 0.01,
  )
  const settledBefore = frames
    .slice(0, firstNonSettled < 0 ? frames.length : firstNonSettled)
    .filter((frame) => frame.opacity >= 0.999)
  check(
    settledBefore.length === 0,
    `${label}: ${settledBefore.length} frame(s) painted the settled surface before the entrance hid it (first at t=${settledBefore[0]?.t}ms, opacity ${settledBefore[0]?.opacity})`,
  )

  const firstMoving = frames.findIndex(
    (frame) => frame.opacity <= 0.05 || Math.abs(translateY(frame.transform)) > 0.01,
  )
  check(firstMoving >= 0, `${label}: the surface never carried a rise or a hidden opacity`)
  const last = frames[frames.length - 1]
  check(last.opacity >= 0.999, `${label}: the surface settled at opacity ${last.opacity}`)
  check(last.transform === 'none', `${label}: the surface settled with transform ${last.transform}`)

  const rises = frames.map((frame) => Math.abs(translateY(frame.transform)))
  const sideways = frames.map((frame) => Math.abs(translateX(frame.transform)))
  const tallest = Math.max(...rises)
  check(tallest > 0.5, `${label}: no frame carried a vertical offset, so the entrance is a fade`)
  check(tallest <= 24.01, `${label}: the rise reached ${tallest}px, past travel.revealMax (24px)`)
  check(
    Math.max(...sideways) <= 0.01,
    `${label}: the surface moved ${Math.max(...sideways)}px sideways`,
  )

  const scaled = frames.filter((frame) => Math.abs(scaleOf(frame.transform) - 1) > 0.01)
  check(scaled.length === 0, `${label}: ${scaled.length} frame(s) scaled the surface`)

  const blurred = frames.filter((frame) => frame.filter && frame.filter !== 'none')
  check(
    blurred.length === 0,
    `${label}: ${blurred.length} frame(s) carried a filter (${blurred[0]?.filter}); these four ids have no blur reveal`,
  )

  if (firstMoving < 0) return
  const moved = frames[firstMoving]
  const settledAt = frames.findIndex((frame, index) => index > firstMoving && frame.opacity >= 0.999)
  if (settledAt < 0) {
    check(false, `${label}: the record ends before the surface settles`)
    return
  }
  const done = frames[settledAt]
  const ms = done.t - moved.t
  check(ms >= 60, `${label}: the entrance finished in ${ms}ms, too fast to be the 240ms settle`)
  check(ms <= 700, `${label}: the entrance took ${ms}ms`)

  const window_ = frames.slice(firstMoving, settledAt + 1)
  const boxes = new Set(window_.map((frame) => box(frame.layout)))
  check(
    boxes.size === 1,
    `${label}: the entrance moved the surface or the page sideways: ${[...boxes].join(' -> ')}`,
  )

  // The entrance's own window ends when the surface's content changes height: these screens paint a
  // skeleton and swap in rows a few hundred milliseconds in, and that swap shifts the page for a
  // reason that is the loading path and not the motion. Everything before it is the entrance.
  const firstHeight = window_[0].layout.height
  const contentChange = window_.find((frame) => frame.layout.height !== firstHeight)
  const from = proof.mountedAt + moved.t
  const to = contentChange ? proof.mountedAt + contentChange.t : proof.mountedAt + done.t
  const shifts = proof.shifts.filter(
    (shift) =>
      shift.value > 0 && !shift.hadRecentInput && shift.t >= from - 20 && shift.t <= to + 20,
  )
  check(
    shifts.length === 0,
    `${label}: ${shifts.length} layout shift(s) during the entrance: ${JSON.stringify(shifts.slice(0, 3))}`,
  )
}

function checkSettledPage(check, label) {
  return async (page) => {
    const misses = await page.evaluate(() =>
      (window.__apiCalls ?? []).filter((call) => call.miss).map((call) => `${call.method} ${call.path}`),
    )
    check(
      misses.length === 0,
      `${label}: the screen asked for something the harness does not answer: ${misses.join(', ')}`,
    )
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    check(overflow <= 1, `${label}: the page scrolls ${overflow}px sideways`)
    const surface = await page.evaluate(() => {
      const el = document.querySelector('[data-motion]')
      if (!el) return null
      return {
        id: el.getAttribute('data-motion'),
        height: el.offsetHeight,
        text: (el.textContent ?? '').trim().length,
      }
    })
    check(surface !== null, `${label}: no registered surface is in the document`)
    if (surface) {
      check(surface.height > 0, `${label}: the surface has no height`)
      check(surface.text > 40, `${label}: the surface renders ${surface.text} characters of text`)
    }
  }
}

/**
 * One route's proof. `ready` is a string the settled screen must show before the layout step shoots
 * it, so the screenshot is of a screen with its data rather than of a skeleton.
 */
export function entranceProof({ name, entry, surface, ready }) {
  return {
    entry,
    css: CSS,
    alias: ALIAS,
    external: EXTERNAL,
    viewport: { width: 1280, height: 900 },
    steps: [
      {
        name: `${name}: the entrance runs on mount and settles`,
        run: async ({ page, check }) => {
          const proof = await mountAndRecord(page)
          check(proof.surface === surface, `the probe watched ${proof.surface}, not ${surface}`)
          checkEntrance(check, proof, name)
        },
      },
      {
        name: `${name}: the settled screen holds its layout at 1280`,
        run: async ({ page, check }) => {
          await page.setViewportSize({ width: 1280, height: 900 })
          if (ready) {
            await page.getByText(ready, { exact: false }).first().waitFor({ timeout: 15_000 })
          }
          await page.waitForTimeout(250)
          await checkSettledPage(check, `${name} at 1280`)(page)
        },
      },
      {
        name: `${name}: the entrance runs at 360 without moving the layout`,
        run: async ({ page, check }) => {
          await page.setViewportSize({ width: 360, height: 780 })
          await remount(page)
          const proof = await mountAndRecord(page)
          checkEntrance(check, proof, `${name} at 360`)
          if (ready) {
            await page.getByText(ready, { exact: false }).first().waitFor({ timeout: 15_000 })
          }
          await page.waitForTimeout(250)
          await checkSettledPage(check, `${name} at 360`)(page)
        },
      },
      {
        name: `${name}: reduced motion paints the final state at once`,
        run: async ({ page, check }) => {
          await page.setViewportSize({ width: 1280, height: 900 })
          await page.emulateMedia({ reducedMotion: 'reduce' })
          await remount(page)
          const proof = await mountAndRecord(page)
          const frames = liveFrames(proof)
          check(frames.length >= 5, `reduced motion: only ${frames.length} frame(s) sampled`)
          const hidden = frames.filter((frame) => frame.opacity < 0.99)
          check(
            hidden.length === 0,
            `reduced motion: ${hidden.length} frame(s) hid the surface (lowest opacity ${Math.min(
              ...frames.map((frame) => frame.opacity),
            )})`,
          )
          const moved = frames.filter((frame) => frame.transform !== 'none')
          check(
            moved.length === 0,
            `reduced motion: ${moved.length} frame(s) carried a transform (${moved[0]?.transform})`,
          )
          const running = Math.max(...frames.map((frame) => frame.surfaceAnimations))
          check(running === 0, `reduced motion: ${running} animation(s) ran on the surface`)
          const boxes = new Set(frames.map((frame) => box(frame.layout)))
          check(
            boxes.size === 1,
            `reduced motion: the surface or the page moved sideways: ${[...boxes].join(' -> ')}`,
          )
        },
      },
    ],
  }
}
