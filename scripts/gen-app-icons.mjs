#!/usr/bin/env node
/**
 * The web icon set, rendered from `apps/web/public/icon.svg`.
 *
 * Why this exists. The four PNGs the manifest and the layout point at (`icon-32.png`,
 * `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) were exports made by hand, and nothing
 * regenerated them or noticed when they fell behind the SVG. `credits.json` re-hashed whatever
 * bytes were there, so after the rebrand the tree carried a manifest that was true about files
 * nobody had re-exported. A derived file that only a person can produce is a file that drifts.
 *
 * So the set is derived here, from one source, and `check:app-icons` runs this with no `--write` in
 * CI: any difference between the committed PNGs and a fresh render fails the build.
 *
 * How a PNG is made: `@resvg/resvg-js` renders the SVG at the target size. It is pinned to an exact
 * version on purpose - resvg's output is deterministic for a given version and input on every
 * platform, which is the property a freshness check needs. A rasterizer that is whatever the box
 * has installed (ImageMagick is the usual one) makes the same input produce different bytes on two
 * machines, and a check that fails for that reason is a check nobody can fix.
 *
 * The canvas colour. `icon.svg` draws a rounded rectangle on a transparent canvas, so a straight
 * render leaves the corners transparent. Two of the four consumers need them opaque: the manifest
 * declares `purpose: "any maskable"`, and a maskable icon is a full square the platform masks
 * itself, while `apple-touch-icon.png` is composited by iOS onto black, which turns a transparent
 * corner into a black one. So those renders are flattened onto the brand fill the SVG's own
 * background rectangle carries. That colour is read out of the SVG on every run and never written
 * down here, so a brand change is a change to the SVG alone and the next render follows it.
 *
 * `icon-32.png` is the favicon and keeps the transparent corners the SVG draws, because that is the
 * mark the tree has always shipped at that size and a favicon is composited by the browser against
 * whatever the tab strip is, not onto a fixed colour. The set as committed says the same thing:
 * 32px transparent, the other three opaque.
 *
 * What it will not do:
 * - it does not redraw the native set (`apps/native/src-tauri/icons/**`), which is `tauri icon`'s
 *   output from `apps/native/icon.svg` and needs that CLI and a Rust toolchain;
 * - it does not decide whether the artwork is right. A change to the shape lands as new PNGs, and
 *   this check then records them; whether the mark looks right is a person's call, not a gate's;
 * - it does not compare pixels against anything but the render. A PNG that is the right render at
 *   the wrong size is caught only in the sense that the bytes differ.
 *
 * Modes: no flag is `--check` (renders in memory, writes nothing, exits 1 on any difference);
 * `--write` writes the set and prints each file's size and hash. Exit 2 when it could not run at
 * all (no `icon.svg`, or no background rectangle to take the canvas colour from).
 *
 * Run: node scripts/gen-app-icons.mjs
 * Write: node scripts/gen-app-icons.mjs --write
 * Cases: node --test scripts/gen-app-icons.test.mjs
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'

/** The one source. */
export const SOURCE = 'apps/web/public/icon.svg'

/**
 * The files derived from it, the pixel width each one is, and whether it is flattened onto the
 * canvas colour (`opaque: true`) or keeps the SVG's transparent corners (`opaque: false`).
 */
export const TARGETS = [
  { path: 'apps/web/public/icon-32.png', size: 32, opaque: false },
  { path: 'apps/web/public/apple-touch-icon.png', size: 180, opaque: true },
  { path: 'apps/web/public/icon-192.png', size: 192, opaque: true },
  { path: 'apps/web/public/icon-512.png', size: 512, opaque: true },
]

const HERE = dirname(fileURLToPath(import.meta.url))

/** The tree the gate reads: this checkout, or a scratch tree when the harness sets LH_GATE_ROOT. */
export const ROOT = process.env.LH_GATE_ROOT
  ? resolve(process.env.LH_GATE_ROOT)
  : resolve(HERE, '..')

/**
 * The canvas colour: the fill of the SVG's own background rectangle. Read, not written down, so the
 * brand colour lives in one place.
 */
export function backgroundOf(svg) {
  const match = /<rect[^>]*\bfill="(#[0-9a-fA-F]{3,8})"/.exec(svg)
  return match ? match[1] : null
}

/**
 * The PNG bytes for one size. `background` is the canvas colour to flatten onto, or null to keep the
 * SVG's own transparency. Pure given its arguments.
 */
export function render(svg, size, background) {
  const options = { fitTo: { mode: 'width', value: size } }
  if (background) options.background = background
  return Buffer.from(new Resvg(svg, options).render().asPng())
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

export function main(argv = process.argv.slice(2), root = ROOT) {
  const write = argv.includes('--write')
  const sourcePath = join(root, SOURCE)
  if (!existsSync(sourcePath)) {
    console.log(`gen-app-icons: could not run - ${SOURCE} is not in this tree.`)
    return 2
  }
  const svg = readFileSync(sourcePath, 'utf8')
  const background = backgroundOf(svg)
  if (!background) {
    console.log(
      `gen-app-icons: could not run - ${SOURCE} has no <rect fill="#..."> to take the canvas colour from, and a transparent canvas is not a maskable icon.`,
    )
    return 2
  }

  const stale = []
  for (const target of TARGETS) {
    const png = render(svg, target.size, target.opaque ? background : null)
    const path = join(root, target.path)
    if (write) {
      writeFileSync(path, png)
      console.log(
        `wrote ${target.path} (${target.size}x${target.size}, ${target.opaque ? `${background} canvas` : 'transparent'}, ${png.length} bytes, sha256 ${sha256(png).slice(0, 12)})`,
      )
      continue
    }
    if (!existsSync(path)) {
      stale.push(`${target.path}: missing (the render is ${png.length} bytes)`)
      continue
    }
    const before = readFileSync(path)
    if (Buffer.compare(before, png) !== 0) {
      stale.push(
        `${target.path}: differs from the render (file ${before.length} bytes, sha256 ${sha256(before).slice(0, 12)}; render ${png.length} bytes, sha256 ${sha256(png).slice(0, 12)})`,
      )
    }
  }
  if (write) return 0

  if (stale.length > 0) {
    for (const line of stale) console.log(line)
    console.log(
      `\ngen-app-icons: ${stale.length} of ${TARGETS.length} icon(s) are not what ${SOURCE} renders.`,
    )
    console.log(
      'Run `node scripts/gen-app-icons.mjs --write` to regenerate them, then commit the set.',
    )
    return 1
  }
  console.log(
    `gen-app-icons: ${TARGETS.length} icon(s) match ${SOURCE} (${TARGETS.map((target) => `${target.size}px ${target.opaque ? 'opaque' : 'transparent'}`).join(', ')})`,
  )
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  process.exit(main())
}
