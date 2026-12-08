/**
 * The icon generator has to fire on the defect it exists to catch, and its remedy has to work.
 *
 * The defect: a committed PNG that is not what `icon.svg` renders. That is the whole reason the
 * set is generated, so the cases below plant it three ways - one file's bytes replaced, every file
 * missing, and the source's own brand colour changed under a set that was fresh a moment ago - and
 * each one must exit 1 naming the file. A gate that only ever reads a fresh tree is a report, not
 * a gate.
 *
 * The control is the first case: a tree whose PNGs are exactly what the module renders passes. Two
 * more cases keep the check honest in the direction that is easy to lose. The render is pinned as
 * deterministic (two renders of one input are byte-identical), because a freshness check over a
 * non-deterministic rasterizer fails on a tree nobody touched. And `--write` is run against a stale
 * tree and then checked, because a failure message that tells a person to run `--write` is only
 * true if that leaves the tree green.
 *
 * The two COULD-NOT-RUN cases are separate from the findings on purpose: no `icon.svg`, or an SVG
 * with no background rectangle to take the canvas colour from, is not "the icons are wrong", it is
 * "nothing was compared", and this repo's gates say so with exit 2.
 *
 * The one control line: the `return 1` inside `if (stale.length > 0)` in `main` of
 * scripts/gen-app-icons.mjs. Delete it and the gate prints its findings and exits 0, which is
 * exactly the failure this test exists to catch. Every other line can change without turning a
 * planted case green.
 *
 * Run: node --test scripts/gen-app-icons.test.mjs
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { SOURCE, TARGETS, backgroundOf, render } from './gen-app-icons.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SCRIPT = join(HERE, 'gen-app-icons.mjs')

/** The SVG the cases render from: a brand square with a mark on it, in the shape the module parses. */
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#cc785c"/>
  <rect x="176" y="112" width="160" height="288" rx="16" fill="#faf9f5"/>
</svg>
`

function scratch(files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-app-icons-'))
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

function run(root, args = []) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
    env: { ...process.env, LH_GATE_ROOT: root },
    encoding: 'utf8',
  })
  return { code: result.status, out: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

/** A tree that is exactly what the generator produces, so a pass and a finding can be told apart. */
function freshTree(svg = SVG) {
  const background = backgroundOf(svg)
  const files = { [SOURCE]: svg }
  for (const target of TARGETS) {
    files[target.path] = render(svg, target.size, target.opaque ? background : null)
  }
  return files
}

test('the control: a tree whose PNGs are what the source renders passes', () => {
  const root = scratch(freshTree())
  try {
    const { code, out } = run(root)
    assert.equal(code, 0, out)
    assert.match(out, /4 icon\(s\) match apps\/web\/public\/icon\.svg/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a PNG that is not the render fails, and the finding names that file alone', () => {
  const files = freshTree()
  // The 512 render's bytes in the 192 file: a real PNG, the wrong size, and not what this source makes.
  files['apps/web/public/icon-192.png'] = render(SVG, 512, '#cc785c')
  const root = scratch(files)
  try {
    const { code, out } = run(root)
    assert.equal(code, 1, out)
    assert.match(out, /apps\/web\/public\/icon-192\.png: differs from the render/)
    assert.doesNotMatch(out, /icon-512\.png: differs/, 'the files that are fresh must not be named')
    assert.match(out, /1 of 4 icon\(s\)/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a missing PNG fails as a finding, not as COULD-NOT-RUN', () => {
  const files = freshTree()
  delete files['apps/web/public/apple-touch-icon.png']
  const root = scratch(files)
  try {
    const { code, out } = run(root)
    assert.equal(code, 1, out)
    assert.match(out, /apple-touch-icon\.png: missing/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a changed brand colour in the source fails every opaque icon', () => {
  const files = freshTree()
  files[SOURCE] = SVG.replace('#cc785c', '#1f6f5c')
  const root = scratch(files)
  try {
    const { code, out } = run(root)
    assert.equal(code, 1, out)
    for (const target of TARGETS.filter((entry) => entry.opaque)) {
      assert.match(out, new RegExp(`${target.path.replace(/[.]/g, '\\.')}: differs`))
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('--write is the remedy the failure message names: it leaves the tree passing', () => {
  const files = freshTree()
  files['apps/web/public/icon-32.png'] = 'not a png at all'
  const root = scratch(files)
  try {
    assert.equal(run(root).code, 1, 'the planted tree must start red')
    assert.equal(run(root, ['--write']).code, 0)
    const after = run(root)
    assert.equal(after.code, 0, after.out)
    assert.match(after.out, /4 icon\(s\) match/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the render is deterministic, or the check could fail on a tree nobody touched', () => {
  for (const target of TARGETS) {
    const background = target.opaque ? backgroundOf(SVG) : null
    const first = render(SVG, target.size, background)
    const second = render(SVG, target.size, background)
    assert.equal(first.equals(second), true, `${target.path} rendered two different byte strings`)
  }
})

test('the canvas rule: opaque targets are full squares, the favicon keeps its corners', () => {
  // Pinned here because it is a choice about what the set looks like, not an implementation detail:
  // maskable and touch icons must be opaque, and the 32px favicon ships the SVG's rounded corners.
  const background = backgroundOf(SVG)
  for (const target of TARGETS) {
    const png = render(SVG, target.size, target.opaque ? background : null)
    // A PNG's corner pixel is not readable without decoding it, so assert on the size of the
    // difference the canvas makes instead: flattening must change the bytes for the opaque set.
    const unflattened = render(SVG, target.size, null)
    if (target.opaque) {
      assert.equal(
        png.equals(unflattened),
        false,
        `${target.path} should be flattened onto the canvas colour`,
      )
    } else {
      assert.equal(
        png.equals(unflattened),
        true,
        `${target.path} should keep the SVG's transparency`,
      )
    }
  }
})

test('no icon.svg is COULD-NOT-RUN, not a finding', () => {
  const files = freshTree()
  delete files[SOURCE]
  const root = scratch(files)
  try {
    const { code, out } = run(root)
    assert.equal(code, 2, out)
    assert.match(out, /could not run - apps\/web\/public\/icon\.svg is not in this tree/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('an SVG with no background rectangle is COULD-NOT-RUN', () => {
  const root = scratch({
    [SOURCE]:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="200"/></svg>',
  })
  try {
    const { code, out } = run(root)
    assert.equal(code, 2, out)
    assert.match(out, /no <rect fill="#\.\.\.">/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the committed set in this tree is the render (the check this gate exists to run)', () => {
  // Not a scratch tree: the real files. This is the case that would have caught the drift.
  const { code, out } = run(join(HERE, '..'))
  assert.equal(code, 0, out)
  assert.match(readFileSync(join(HERE, '..', SOURCE), 'utf8'), /<rect[^>]*fill="#/)
})
