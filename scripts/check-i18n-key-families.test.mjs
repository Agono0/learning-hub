/**
 * The key-family gate's own cases.
 *
 * The rule the gate lives or dies by: a family written inside a `t()` call is the generator's
 * business, and a family written anywhere else is the one that ships an English screen. Getting
 * those two the wrong way round makes the gate either useless (flags the pattern the generator
 * already handles, so everything is baselined) or silent (misses the pattern that caused the
 * defect). Both directions are tested here, on the pure function the gate calls.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { invisibleFamilyTemplates } from './lib/i18n-key-families.mjs'

/** The catalog the gate would be backed by, small enough to reason about. */
const CATALOG = [
  'notif.channel.review_due.title',
  'notif.channel.achievement.description',
  'nav.home',
]
const hasKeysUnder = (stem) => CATALOG.some((k) => k.startsWith(stem))

describe('invisibleFamilyTemplates', () => {
  it('ignores a template written straight into a t() call, which the generator reads', () => {
    const text = 'const x = t(`notif.channel.${id}.title`)\n'
    assert.deepEqual(invisibleFamilyTemplates(text, hasKeysUnder), [])
  })

  it('reports a template assigned to a variable and passed to t(), which the generator cannot see', () => {
    const text = ['const key = `notif.channel.${id}.title`', 'const value = t(key)'].join('\n')
    assert.deepEqual(invisibleFamilyTemplates(text, hasKeysUnder), [
      { stem: 'notif.channel.', line: 1 },
    ])
  })

  it('reports a template handed to a helper that calls t() inside', () => {
    const text =
      'const copy = (t, key, fallback) => t(key)\ncopy(t, `notif.channel.${id}.description`, fb)\n'
    assert.deepEqual(invisibleFamilyTemplates(text, hasKeysUnder), [
      { stem: 'notif.channel.', line: 2 },
    ])
  })

  it('does not report the same family twice', () => {
    const text = [
      'const a = `notif.channel.${id}.title`',
      'const b = `notif.channel.${id}.description`',
    ].join('\n')
    assert.deepEqual(invisibleFamilyTemplates(text, hasKeysUnder), [
      { stem: 'notif.channel.', line: 1 },
    ])
  })

  it('ignores a template with no substitution, which names one key and not a family', () => {
    const text = 'const k = `notif.channel.review_due.title`\nconst v = t(k)\n'
    assert.deepEqual(invisibleFamilyTemplates(text, hasKeysUnder), [])
  })

  it('ignores a template whose head is not a catalog namespace', () => {
    const text = ['const url = `/api/raids/${id}`', 'const sel = `.row-${n} .cell`'].join('\n')
    assert.deepEqual(invisibleFamilyTemplates(text, hasKeysUnder), [])
  })

  it('ends the stem at a dot, so a family cannot swallow its neighbour', () => {
    const catalog = ['notif.channel.review_due.title', 'notif.channelx.other']
    const has = (stem) => catalog.some((k) => k.startsWith(stem))
    const text = 'const k = `notif.channel${n}.title`\n'
    assert.deepEqual(invisibleFamilyTemplates(text, has), [{ stem: 'notif.', line: 1 }])
  })

  it('skips a family that also appears inside a t() call, because the subset has it either way', () => {
    const text = [
      'const direct = t(`notif.channel.${id}.title`)',
      'const key = `notif.channel.${id}.title`',
      'const value = t(key)',
    ].join('\n')
    assert.deepEqual(invisibleFamilyTemplates(text, hasKeysUnder), [])
  })
})

/**
 * The gate's own exit path. A baseline entry the tree no longer produces is allowance a real finding
 * can spend without the gate noticing, so it fails rather than printing a line under a green board.
 * The baseline path is overridden so this case does not depend on the committed baseline's contents.
 */
describe('the gate on a baseline with an entry that cannot fire', () => {
  it('exits 1 and names the entry', () => {
    const dir = mkdtempSync(join(tmpdir(), 'key-families-gone-'))
    const baseline = join(dir, 'baseline.json')
    writeFileSync(
      baseline,
      JSON.stringify({
        entries: [{ id: 'missing|apps/web/src/lib/no-such-file.ts|no.such.family.', why: 'gone' }],
        measuredAt: '2026-12-07',
      }),
    )
    const gate = join(dirname(fileURLToPath(import.meta.url)), 'check-i18n-key-families.mjs')
    const res = spawnSync(process.execPath, ['--import', 'tsx', gate], {
      env: { ...process.env, KEY_FAMILIES_BASELINE: baseline },
      encoding: 'utf8',
    })
    assert.equal(res.status, 1, res.stderr)
    assert.match(res.stderr, /1 baselined entr\(ies\) are gone/)
    assert.match(res.stderr, /GONE {2}missing\|/)
  })
})
