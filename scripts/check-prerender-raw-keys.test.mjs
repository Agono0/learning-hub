/**
 * The raw-key check has one job: catch a translation key that reached the prerendered HTML as text.
 * These cases pin the two ways it could go wrong in the other direction - a page that legitimately
 * carries a key in its hydration payload, and prose that looks dotted but is not a key - plus the
 * empty-tree case, which must fail rather than pass on nothing.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const script = resolve(root, 'scripts/check-prerender-raw-keys.mjs')

/** A key the catalogs really define, so the fixtures do not drift from the catalog. */
const RAW_KEY = 's4.el.probe.title'

function run(pages, baseline) {
  const dir = mkdtempSync(join(tmpdir(), 'raw-keys-'))
  try {
    for (const [name, html] of Object.entries(pages)) {
      const file = join(dir, name)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, html)
    }
    // Each case brings its own baseline, or none, so the repo's real baseline never decides a test.
    const baselinePath = join(dir, 'baseline.json')
    if (baseline) writeFileSync(baselinePath, JSON.stringify(baseline))
    const result = spawnSync(process.execPath, [script, dir], {
      encoding: 'utf8',
      env: { ...process.env, PRERENDER_RAW_KEYS_BASELINE: baselinePath },
    })
    return { status: result.status, stdout: result.stdout, stderr: result.stderr }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('a key in the page text fails the check and is named', () => {
  const result = run({
    'index.html': `<!doctype html><html><body><h1>${RAW_KEY}</h1></body></html>`,
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, new RegExp(RAW_KEY))
  assert.match(result.stderr, /1 raw key/)
})

test('a key in an attribute fails the check, because it is read out loud', () => {
  const result = run({
    'a.html': `<!doctype html><html><body><button aria-label="${RAW_KEY}">x</button></body></html>`,
  })
  assert.equal(result.status, 1)
})

test('a key in a data attribute is a test hook, not text, and does not fail', () => {
  // The measured shape: AudienceNoteView and SettingRowMeta put the key in a data attribute and
  // translate the sentence beside it, so a hit there is not a defect.
  const result = run({
    'a.html': `<!doctype html><html><body><p data-audience-note="${RAW_KEY}">Somebody else sees this.</p><span data-setting-sync="${RAW_KEY}">Not synced yet</span></body></html>`,
  })
  assert.equal(result.status, 0, result.stderr)
})

test('the diagnostics translations page is exempt by name, because its content is key names', () => {
  const result = run({
    'diagnostics/translations/index.html': `<!doctype html><html><body><td>${RAW_KEY}</td></body></html>`,
  })
  assert.equal(result.status, 0, result.stderr)
})

test('the exemption list is exactly one named page, and growing it fails here first', () => {
  // A named exemption is a rule; a pattern is a hiding place. If someone adds a page, this fails
  // until they edit this expectation in the same change, which is the point.
  const source = readFileSync(script, 'utf8')
  const literal = source.match(/const EXEMPT_PAGES = \[([^\]]*)\]/)
  assert.ok(literal, 'EXEMPT_PAGES must stay a literal array in the script')
  const pages = [...literal[1].matchAll(/'([^']*)'/g)].map((match) => match[1])
  assert.deepEqual(pages, ['diagnostics/translations/index.html'])
})

test('a key inside the hydration payload is not text and does not fail', () => {
  const result = run({
    'index.html': `<!doctype html><html><body><p>ok</p><script>self.__next_f.push([1,"${RAW_KEY}"])</script></body></html>`,
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /0 raw keys/)
})

test('dotted prose and versions are not keys', () => {
  const result = run({
    'index.html': `<!doctype html><html><body><p>www.example.com, e.g. this, v1.2.3, next.config.ts</p></body></html>`,
  })
  assert.equal(result.status, 0, result.stderr)
})

test('an empty tree is a could-not-run instead of a pass on nothing', () => {
  // An export that produced no pages measured nothing. Exit 2 is the repo's could-not-run code,
  // which `run-checks.mjs:567` reports as COULD-NOT-RUN rather than FAIL (#7560, #7998).
  const result = run({})
  assert.equal(result.status, 2)
  assert.match(result.stderr, /nothing to scan/)
})

test('a ratchet baseline lets a known count through and says it is not fixed', () => {
  const result = run(
    { 'index.html': `<!doctype html><html><body><h1>${RAW_KEY}</h1></body></html>` },
    { occurrences: 1, keys: 1, pages: 1 },
  )
  assert.equal(result.status, 0)
  assert.match(result.stdout, /no worse than baseline/)
  assert.match(result.stdout, /NOT FIXED/)
})

test('the ratchet fails when the count goes up', () => {
  const result = run(
    {
      'index.html': `<!doctype html><html><body><h1>${RAW_KEY}</h1></body></html>`,
      'other.html': `<!doctype html><html><body><h1>${RAW_KEY}</h1></body></html>`,
    },
    { occurrences: 1, keys: 1, pages: 1 },
  )
  assert.equal(result.status, 1)
  assert.match(result.stderr, /REGRESSED/)
})
