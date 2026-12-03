import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import {
  CATALOG_DOMAIN,
  coreDomainOf,
  domainBreakdown,
  namedDomains,
  symbolDomains,
} from './route-bytes-domains.mjs'

const BASE = '/repo/apps/web'
const START = resolve(BASE, 'out/entry.js')
const chunk = (bytes, inputs) => ({ bytes, imports: [], inputs })
const outputsWith = (inputs) => ({ 'out/entry.js': chunk(1000, inputs) })

test('a core module is attributed to its domain folder', () => {
  assert.equal(
    coreDomainOf('../packages/core/src/dynamic-assessment/content.ts'),
    'dynamic-assessment',
  )
  assert.equal(coreDomainOf('../packages/core/src/i18n/catalogs/ar.ts'), CATALOG_DOMAIN)
})

test('a file directly under core/src is named as the core root, not passed off as a domain', () => {
  assert.equal(coreDomainOf('../packages/core/src/index.ts'), '(core root)')
})

test('catalogs are counted apart from the rest of the domain tail', () => {
  const breakdown = domainBreakdown(
    outputsWith({
      '../packages/core/src/dynamic-assessment/content.ts': { bytesInOutput: 700 },
      '../packages/core/src/i18n/catalogs/ar.ts': { bytesInOutput: 200 },
      '../apps/web/app/route.tsx': { bytesInOutput: 100 },
    }),
    START,
    { base: BASE },
  )
  assert.equal(breakdown.total, 1000)
  assert.equal(breakdown.core, 900)
  assert.equal(breakdown.catalogs, 200)
  assert.equal(breakdown.nonCatalog, 700)
  assert.deepEqual(breakdown.domains, [
    ['dynamic-assessment', 700],
    [CATALOG_DOMAIN, 200],
  ])
})

// The planted failure. A core path the script cannot attribute used to be dropped, which reports a
// total that is smaller and looks cleaner. It has to throw instead.
test('a planted core path outside src/ fails loudly instead of shrinking the total', () => {
  assert.throws(
    () =>
      domainBreakdown(
        outputsWith({
          '../packages/core/src/blocks/content.ts': { bytesInOutput: 400 },
          '../packages/core/dist/index.js': { bytesInOutput: 600 },
        }),
        START,
        { base: BASE },
      ),
    /core bytes with no domain: packages\/core\/dist\/index\.js/,
  )
})

test('a route with no attributable core bytes fails loudly instead of reporting zero', () => {
  assert.throws(
    () =>
      domainBreakdown(outputsWith({ '../apps/web/app/route.tsx': { bytesInOutput: 100 } }), START, {
        base: BASE,
      }),
    /no core bytes attributed/,
  )
})

test('named imports resolve to the declaring domain and unknown names are counted, not dropped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'route-bytes-domains-'))
  const core = join(dir, 'core')
  const app = join(dir, 'app')
  mkdirSync(join(core, 'anchored'), { recursive: true })
  mkdirSync(app, { recursive: true })
  writeFileSync(
    join(core, 'anchored', 'engine.ts'),
    'export const anchoredThing = 1\nexport function otherThing() {}\n',
  )
  writeFileSync(
    join(app, 'page.tsx'),
    [
      "import { anchoredThing, notInCore } from '@learning-hub/core'",
      "import { helper } from '@learning-hub/core/representation/engine'",
      '',
    ].join('\n'),
  )
  const map = symbolDomains(core)
  assert.equal(map.get('anchoredThing'), 'anchored')
  const named = namedDomains(join(app, 'page.tsx'), map, { appDir: app, srcDir: join(dir, 'src') })
  assert.deepEqual([...named.domains].sort(), ['anchored', 'representation'])
  assert.equal(named.symbols, 2)
  assert.equal(named.unresolved, 1)
})
