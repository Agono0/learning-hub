// Run: node --test scripts/check-component-mocks.test.mjs
//
// Each case is a scratch tree, so the gate is judged on the shapes it claims to read rather than on
// today's tree: a stub of a component nothing mounts fails, the same stub beside a test that mounts
// the component does not, and a mock the scanner cannot follow is reported rather than passed.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { callArguments, factoryIsStub, scan, staticSpecifier } from './check-component-mocks.mjs'

const roots = []
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-mocks-'))
  roots.push(root)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}
after(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true })
})

const PANEL = 'apps/web/src/components/forms/Panel.tsx'
const PANEL_SOURCE = "export function Panel() {\n  return null\n}\n"
const STUB_TEST = `import { vi } from 'vitest'\nvi.mock('@/components/forms/Panel', () => ({ Panel: () => null }))\n`

test('a component stubbed to null and mounted by no test is a finding', () => {
  const root = tree({ [PANEL]: PANEL_SOURCE, 'apps/web/tests/dom/around.test.tsx': STUB_TEST })
  const { findings } = scan(root)
  assert.equal(findings.length, 1, JSON.stringify(findings))
  assert.equal(findings[0].rule, 'component-stubbed-only')
  assert.equal(findings[0].key, PANEL)
  assert.deepEqual(findings[0].stubbedBy, ['apps/web/tests/dom/around.test.tsx'])
})

test('the same stub is not a finding when another test mounts the component', () => {
  const root = tree({
    [PANEL]: PANEL_SOURCE,
    'apps/web/tests/dom/around.test.tsx': STUB_TEST,
    'apps/web/tests/dom/panel.test.tsx': `import { Panel } from '@/components/forms/Panel'\n`,
  })
  assert.deepEqual(scan(root).findings, [])
})

test('the file that stubs the component does not count as mounting it', () => {
  const root = tree({
    [PANEL]: PANEL_SOURCE,
    'apps/web/tests/dom/both.test.tsx': `${STUB_TEST}import { Panel } from '@/components/forms/Panel'\n`,
  })
  assert.equal(scan(root).findings.length, 1)
})

test('a stub of a module outside apps/web/src/components is not a finding', () => {
  const root = tree({
    [PANEL]: PANEL_SOURCE,
    'apps/web/src/lib/api.ts': 'export const api = 1\n',
    'apps/web/tests/dom/around.test.tsx':
      "import { vi } from 'vitest'\nvi.mock('@/lib/api', () => ({}))\n",
  })
  assert.deepEqual(scan(root).findings, [])
})

test('a hook module with no capitalised export is not a component', () => {
  const root = tree({
    'apps/web/src/components/ui/use-thing.tsx': 'export function useThing() {\n  return 1\n}\n',
    'apps/web/tests/dom/around.test.tsx':
      "import { vi } from 'vitest'\nvi.mock('@/components/ui/use-thing', () => ({ useThing: () => 1 }))\n",
  })
  assert.deepEqual(scan(root).findings, [])
})

test('a template specifier naming a component path is reported, not passed', () => {
  const root = tree({
    [PANEL]: PANEL_SOURCE,
    'apps/web/tests/dom/loop.test.tsx':
      "import { vi } from 'vitest'\nfor (const panel of ['Panel']) {\n  vi.doMock(`@/components/forms/${panel}`, () => ({ [panel]: () => null }))\n}\n",
  })
  const { findings } = scan(root)
  assert.equal(findings.length, 1)
  assert.equal(findings[0].rule, 'dynamic-mock-specifier')
  assert.match(findings[0].at, /loop\.test\.tsx:3$/)
})

test('a mock inside a comment is not a mock', () => {
  const root = tree({
    [PANEL]: PANEL_SOURCE,
    'apps/web/tests/dom/around.test.tsx':
      "// vi.mock('@/components/forms/Panel', () => ({ Panel: () => null }))\nimport { vi } from 'vitest'\n",
  })
  assert.deepEqual(scan(root).findings, [])
})

test('the factory shapes that cannot render are read as stubs', () => {
  for (const factory of [
    '() => null',
    '() => undefined',
    '() => ({})',
    '() => ({ Panel: () => null })',
    '() => ({ Panel: null })',
    '() => { return null }',
    'async () => null',
  ])
    assert.equal(factoryIsStub(factory), true, factory)
  for (const factory of [
    '() => ({ Panel: PanelStub })',
    '() => ({ Panel: () => <div /> })',
    '() => ({ apiGet: () => Promise.resolve({}) })',
    '',
  ])
    assert.equal(factoryIsStub(factory), false, factory)
})

test('a comma inside a string does not split the arguments', () => {
  const text = "vi.mock('@/components/forms/Panel', () => ({ Panel: () => null }))"
  const open = text.indexOf('(')
  assert.deepEqual(callArguments(text, open), [
    "'@/components/forms/Panel'",
    '() => ({ Panel: () => null })',
  ])
  assert.equal(staticSpecifier("'@/components/forms/Panel'"), '@/components/forms/Panel')
  assert.equal(staticSpecifier('`@/components/${x}`'), null)
})
