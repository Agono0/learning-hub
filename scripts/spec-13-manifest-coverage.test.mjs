/**
 * A coverage ref that is not an exact key match is an error, not a 0.67 pass.
 *
 * `docs/product-spec/13-settings-i18n/manifest.json` records, per topic, which settings key covers
 * it. That field was filled by a token match, so `advanced.review-screen-settings` came to name
 * `settings.discovery.advertiseScreenOn.label` at 0.67 - a key no catalog contains, and one that
 * the generator's own near match later moved away from, which is what turned the folder red.
 *
 * The score deciding coverage is the bug: a 0.67 match is two labels sharing words, not a key
 * covering a topic. `--check-coverage` answers only for exact matches, and this test holds both
 * sides of it - a manifest that claims a near match fails, and the committed manifest passes.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const script = join(here, 'spec-13-manifest.py')
const manifest = join(here, '..', 'docs', 'product-spec', '13-settings-i18n', 'manifest.json')

const run = (args) => spawnSync('python3', [script, ...args], { encoding: 'utf8' })

test('a coverage ref with no exact match fails the check', () => {
  const dir = mkdtempSync(join(tmpdir(), 'spec13-coverage-'))
  const file = join(dir, 'manifest.json')
  writeFileSync(
    file,
    JSON.stringify({
      topics: [
        {
          id: 'advanced.review-screen-settings',
          coverage: {
            kind: 'settings-key',
            ref: 'settings.discovery.advertiseScreenOn.label',
            score: 0.67,
          },
        },
      ],
    }),
  )
  const res = run(['--check-coverage', file])
  assert.equal(res.status, 1, 'a 0.67 token match must not pass as coverage')
  assert.match(res.stderr, /advanced\.review-screen-settings/)
  assert.match(res.stderr, /0\.67/)
})

test('the committed manifest claims only exact coverage', () => {
  const res = run(['--check-coverage', manifest])
  assert.equal(res.status, 0, res.stderr)
})
