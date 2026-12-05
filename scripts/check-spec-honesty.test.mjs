/**
 * Tests for the spec honesty check (spec 22/22 REL-2401 … REL-2408).
 *
 * Each case builds a tiny spec tree, so the check is tested without the real
 * 40k-entry spec standing in for the logic.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { checkSpec, fixCounts, parseEntries, placementRows } from './check-spec-honesty.mjs'

const entry = (id, { marker = '[ ]', baseline = true } = {}) =>
  [
    `### ${id} ${marker} A thing`,
    '',
    '- **What it does:** A thing.',
    ...(baseline ? ['- **Baseline:** `[ ]` nothing yet.'] : []),
    '',
  ].join('\n')

function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'spec-honesty-'))
  for (const [path, text] of Object.entries(files)) {
    const full = join(root, path)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, text)
  }
  return root
}

describe('parseEntries', () => {
  it('reads an id and its body', () => {
    const entries = parseEntries(`${entry('ABC-1')}\n${entry('ABC-2')}`)
    assert.equal(entries.length, 2)
    assert.equal(entries[0].id, 'ABC-1')
    assert.match(entries[0].body, /What it does/)
  })
})

describe('checkSpec', () => {
  it('passes a clean tree and counts its entries', () => {
    const root = tree({
      'docs/product-spec/01-a/01-file.md': `${entry('ABC-1')}\n${entry('ABC-2')}`,
      'docs/product-spec/01-a/02-file.md': entry('ABC-3'),
    })
    const { violations, counts } = checkSpec(root)
    assert.deepEqual(violations, [])
    assert.deepEqual(counts.get('01-a'), { files: 2, entries: 3 })
  })

  it('reads a dotted sub-entry id as its own id, not as its parent', () => {
    const root = tree({
      'docs/product-spec/01-a/01-file.md': entry('ABC-1') + '\n' + entry('ABC-1.1'),
    })
    const { violations } = checkSpec(root)
    assert.equal(violations.length, 0)
  })

  it('fails an id defined in two files', () => {
    const root = tree({
      'docs/product-spec/01-a/01-file.md': entry('ABC-1'),
      'docs/product-spec/01-a/02-file.md': entry('ABC-1'),
    })
    const { violations } = checkSpec(root)
    assert.equal(violations.length, 1)
    assert.match(violations[0].reason, /also defined in/)
  })

  it('warns, without failing, on a baseline that carries no marker', () => {
    const root = tree({
      'docs/product-spec/01-a/01-file.md': '### ABC-1 A thing\n\n- **Baseline:** it exists.\n',
    })
    const { violations, warnings } = checkSpec(root)
    assert.deepEqual(violations, [])
    assert.equal(warnings.length, 1)
    assert.match(warnings[0].reason, /no \[x\], \[~\] or \[ \] marker/)
  })

  it('accepts a file that states no baseline at all', () => {
    const root = tree({ 'docs/product-spec/01-a/01-file.md': entry('ABC-1', { baseline: false }) })
    assert.deepEqual(checkSpec(root).violations, [])
  })

  it('fails a header commit that is not a sha', () => {
    const root = tree({
      'docs/product-spec/01-a/01-file.md': `Header: repo checked at commit not-a-sha.\n\n${entry('ABC-1')}`,
    })
    const { violations } = checkSpec(root)
    assert.equal(violations.length, 1)
    assert.match(violations[0].reason, /not a 7-40 character sha/)
  })

  it('fails a README whose stated counts are wrong, and --fix corrects them', () => {
    const root = tree({
      'docs/product-spec/01-a/01-file.md': `${entry('ABC-1')}\n${entry('ABC-2')}`,
      'docs/product-spec/01-a/README.md': 'FINAL: 9 files, 99 distinct entries.\n',
    })
    const { violations } = checkSpec(root)
    assert.equal(violations.length, 1)
    assert.match(violations[0].reason, /states 9 files and 99 entries/)

    const changed = fixCounts(root)
    assert.deepEqual(changed, ['docs/product-spec/01-a/README.md'])
    assert.match(
      readFileSync(join(root, 'docs/product-spec/01-a/README.md'), 'utf8'),
      /1 files, 2 distinct entries/,
    )
    assert.deepEqual(checkSpec(root).violations, [])
  })
})

describe('placementRows', () => {
  it('reads the placement a done entry names, and whether that file is here', () => {
    const root = tree({
      'packages/core/src/here.ts': 'export const here = 1\n',
      'docs/product-spec/18-reading/01-thing.md': [
        '### THG-001 [x] A thing that exists',
        '',
        '- **Baseline:** `[x]` it is in the tree.',
        '- **Repo placement:** `packages/core/src/here.ts` (new)',
        '',
        '### THG-002 [x] A thing that is not',
        '',
        '- **Baseline:** `[x]` it is not.',
        '- **Repo placement:** `packages/core/src/missing.ts` (new)',
        '',
        '### THG-003 [ ] Nothing yet',
        '',
        '- **Baseline:** `[ ]` nothing.',
        '',
      ].join('\n'),
    })
    const text = readFileSync(join(root, 'docs/product-spec/18-reading/01-thing.md'), 'utf8')
    const rows = placementRows(root, text)
    assert.deepEqual(rows, [
      { id: 'THG-001', state: 'verified', file: 'packages/core/src/here.ts' },
      { id: 'THG-002', state: 'unverified', file: 'packages/core/src/missing.ts' },
      { id: 'THG-003', state: 'open', file: null },
    ])
  })

  it('reports a done entry whose placement is missing, without failing the check', () => {
    const root = tree({
      'docs/product-spec/18-reading/01-thing.md': [
        '### THG-002 [x] A thing that is not',
        '',
        '- **Baseline:** `[x]` it is not.',
        '- **Repo placement:** `packages/core/src/missing.ts` (new)',
        '',
      ].join('\n'),
    })
    const { violations, unplaced } = checkSpec(root)
    assert.equal(unplaced.length, 1)
    assert.match(unplaced[0].reason, /packages\/core\/src\/missing\.ts/)
    assert.deepEqual(violations, [])
  })
})
