import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { classify, otherRunner, ownerOf, vitestPackages } from './test-collection.mjs'

const pkgs = [
  { dir: '/r/packages/core', rel: 'packages/core', configs: ['vitest.config.ts'] },
  { dir: '/r/apps/web', rel: 'apps/web', configs: ['vitest.config.ts', 'vitest.dom.config.ts'] },
]

describe('which runner owns a file', () => {
  it('reads Playwright from the import, not from the directory', () => {
    assert.match(
      otherRunner('apps/web/tests/ui/shots.spec.ts', "import { test } from '@playwright/test'"),
      /playwright/i,
    )
    assert.match(
      otherRunner('tests/e2e/flow.test.ts', "import { test } from '@playwright/test'"),
      /vitest\.e2e\.config\.mjs/,
    )
  })

  it('reads node:test from the import', () => {
    assert.match(
      otherRunner('packages/core/tests/x.test.mjs', "import { test } from 'node:test'"),
      /run-node-tests/,
    )
  })

  it('keeps the scripts/ convention for a file that imports neither', () => {
    assert.match(
      otherRunner('scripts/check-thing.test.mjs', "import { x } from './x.mjs'"),
      /run-node-tests/,
    )
  })

  it('leaves a plain vitest file to its package', () => {
    assert.equal(
      otherRunner('packages/core/tests/anki.test.ts', "import { describe, it } from 'vitest'"),
      null,
    )
  })
})

describe('which package owns a file', () => {
  it('takes the nearest package above the file', () => {
    assert.equal(ownerOf('apps/web/tests/dom/x.test.tsx', pkgs).rel, 'apps/web')
    assert.equal(ownerOf('packages/core/src/x.test.ts', pkgs).rel, 'packages/core')
  })

  it('owns nothing outside a package it was given', () => {
    assert.equal(ownerOf('tests/e2e/x.test.ts', pkgs), null)
  })
})

describe('classify', () => {
  const root = '/r'
  const selected = new Map([
    [
      'packages/core',
      { files: new Set(['/r/packages/core/tests/anki.test.ts']), asked: ['vitest.config.ts'] },
    ],
    ['apps/web', { files: new Set(), asked: ['vitest.config.ts', 'vitest.dom.config.ts'] }],
  ])

  it('names a test file its own runner did not select', () => {
    const r = classify({
      root,
      entries: [{ file: '/r/packages/core/src/lost.test.ts', head: "import { it } from 'vitest'" }],
      packages: pkgs,
      collected: selected,
    })
    assert.equal(r.uncollected.length, 1)
    assert.equal(r.uncollected[0][0], 'packages/core/src/lost.test.ts')
    assert.deepEqual(r.uncollected[0][2], ['vitest.config.ts'])
  })

  it('passes a file the runner selected', () => {
    const r = classify({
      root,
      entries: [
        { file: '/r/packages/core/tests/anki.test.ts', head: "import { it } from 'vitest'" },
      ],
      packages: pkgs,
      collected: selected,
    })
    assert.equal(r.uncollected.length, 0)
    assert.equal(r.checked, 1)
  })

  it('does not call another runner’s file uncollected', () => {
    const r = classify({
      root,
      entries: [
        {
          file: '/r/apps/web/tests/ui/shots.spec.ts',
          head: "import { test } from '@playwright/test'",
        },
      ],
      packages: pkgs,
      collected: selected,
    })
    assert.equal(r.uncollected.length, 0)
    assert.equal(r.outOfScope.length, 1)
  })

  it('reports a file whose package was never asked instead of passing it', () => {
    const r = classify({
      root,
      entries: [{ file: '/r/apps/web/tests/dom/x.test.tsx', head: "import { it } from 'vitest'" }],
      packages: pkgs,
      collected: new Map(),
    })
    assert.equal(r.checked, 0)
    assert.equal(r.unasked.length, 1)
  })
})

describe('discovery', () => {
  it('finds the packages that run vitest by reading their scripts', () => {
    const found = vitestPackages(process.cwd())
    const rels = found.map((p) => p.rel)
    for (const expected of ['apps/web', 'packages/core', 'packages/db'])
      assert.ok(rels.includes(expected), `${expected} not discovered`)
  })
})
