// Run: node --test scripts/check-package-scripts.test.mjs
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import {
  workspaceTargets,
  workspaceScriptErrors,
  orphanScriptWarnings,
  countDriftErrors,
  absolutePathConfigErrorsIn,
} from './check-package-scripts.mjs'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'package-script-check-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const write = (path, body) => {
    const full = join(root, path)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, body)
  }
  write('package.json', JSON.stringify({ scripts: {} }))
  write(
    'packages/alpha/package.json',
    JSON.stringify({
      name: '@example/alpha',
      scripts: { build: 'node build.js', test: 'node --test' },
    }),
  )
  write(
    'apps/beta/package.json',
    JSON.stringify({ name: '@example/beta', scripts: { lint: 'eslint .' } }),
  )
  write('scripts/helper.mjs', 'npm run missing --workspace @example/alpha')
  write('scripts/runner.mjs', 'node scripts/helper.mjs')
  write('scripts/helper.mjs', 'npm run missing --workspace @example/alpha')
  write('scripts/orphan.mjs', 'console.log("orphan")')
  write('docs/guide.md', 'Run `scripts/documented.mjs` for setup.')
  write('scripts/documented.mjs', 'console.log("documented")')
  return { root, write }
}

test('recognizes both flag orders, assignment form, comma lists, and run-script', () => {
  assert.deepEqual(workspaceTargets('npm run build --workspace @example/alpha'), [
    { scriptName: 'build', workspace: '@example/alpha' },
  ])
  assert.deepEqual(workspaceTargets('npm --workspace=@example/alpha run-script build'), [
    { scriptName: 'build', workspace: '@example/alpha' },
  ])
  assert.deepEqual(workspaceTargets('npm run build -w alpha,beta'), [
    { scriptName: 'build', workspace: 'alpha' },
    { scriptName: 'build', workspace: 'beta' },
  ])
})

test('follows nested package scripts and identifies missing workspaces and scripts', (t) => {
  const { root, write } = fixture(t)
  const pkg = {
    scripts: {
      launch: 'node scripts/runner.mjs',
      missing: 'npm run build -w unknown',
      bad: 'npm --workspace=beta run build',
    },
  }
  assert.deepEqual(workspaceScriptErrors(root, pkg), [
    'root script "launch" -> scripts/runner.mjs -> scripts/helper.mjs: workspace "@example/alpha" defines no script "missing" (silent no-op — npm --if-present style failures mask this; define it or fix the name)',
    'root script "missing": workspace "unknown" does not exist (no package.json found)',
    'root script "bad": workspace "@example/beta" defines no script "build" (silent no-op — npm --if-present style failures mask this; define it or fix the name)',
  ])
})

test('optional workspace runs permit missing scripts, mandatory ones do not', (t) => {
  const { root } = fixture(t)
  const errors = workspaceScriptErrors(root, {
    scripts: {
      optional: 'npm run test --workspaces --if-present',
      mandatory: 'npm run lint --workspace @example/alpha',
    },
  })
  assert.equal(errors.length, 1)
  assert.match(errors[0], /mandatory/)
})

test('orphan detection requires exact script paths, follows siblings, and ignores directories', (t) => {
  const { root, write } = fixture(t)
  mkdirSync(join(root, 'scripts', 'folder.mjs'), { recursive: true })
  write('scripts/has-doc-prefix.mjs', 'name in a prose mention: undocumented.mjsish')
  const warnings = orphanScriptWarnings(root, { scripts: { launch: 'node scripts/runner.mjs' } })
  assert.ok(warnings.some((warning) => warning.startsWith('scripts/orphan.mjs ')))
  assert.ok(!warnings.some((warning) => warning.startsWith('scripts/helper.mjs ')))
  assert.ok(!warnings.some((warning) => warning.startsWith('scripts/documented.mjs ')))
  assert.ok(warnings.some((warning) => warning.startsWith('scripts/has-doc-prefix.mjs ')))
})

test('the script inventory is stable and does not count itself as a reference', (t) => {
  const { root, write } = fixture(t)
  write('scripts/self.mjs', 'const name = "self.mjs"')
  assert.ok(
    orphanScriptWarnings(root, { scripts: {} }).some((warning) =>
      warning.startsWith('scripts/self.mjs '),
    ),
  )
})

test('doc-count checks catch stale table and MCP counts', async (t) => {
  const { root, write } = fixture(t)
  write(
    'packages/db/src/schema.ts',
    'export const one = table("one", {}); export const two = table("two", {})',
  )
  write('docs/ENGINE-REFERENCE.md', '`packages/db/src/schema.ts` (1 table).')
  write(
    'apps/mcp/src/index.ts',
    `import { tools } from './tools/group'\nfor (const item of [...tools] as RegisteredTool[]) server.registerTool(item.name, {}, item.handler)`,
  )
  write('apps/mcp/src/tools/group.ts', 'export const tools = [{}, {}]')
  write('README.md', '2 MCP tools.')
  assert.deepEqual(await countDriftErrors(root), [
    'docs/ENGINE-REFERENCE.md table count is stale (1 claimed; 2 found)',
  ])
  write('README.md', '1 MCP tool.')
  assert.ok(
    (await countDriftErrors(root)).some((error) =>
      error.startsWith('README.md MCP tool count is stale'),
    ),
  )
})

test('MCP count guard fails a 274-tool tree that claims 273, badge and prose alike', async (t) => {
  const { root, write } = fixture(t)
  const group = Array.from(
    { length: 274 },
    (_, index) => `  { name: 'tool_${index + 1}', handler: () => {} },`,
  ).join('\n')
  write(
    'apps/mcp/src/index.ts',
    `import { group } from './tools/group'\nfor (const item of [...group] as RegisteredTool[]) server.registerTool(item.name, {}, item.handler)`,
  )
  write('apps/mcp/src/tools/group.ts', `export const group = [\n${group}\n]`)
  const README = [
    '[![MCP](https://img.shields.io/badge/MCP-273%20tools-blue)](https://example.invalid)',
    '',
    '273 built-in tools are registered.',
    '',
    '  client --> MCP["MCP server - 273 tools"]',
  ].join('\n')
  write('README.md', README)
  const errors = await countDriftErrors(root)
  assert.deepEqual(errors, [
    'README.md MCP tool count is stale (273 at line 1, 273 at line 3, 273 at line 5; 274 registered)',
  ])
  write('README.md', README.replaceAll('273', '274'))
  assert.deepEqual(await countDriftErrors(root), [])
})

test('the MCP count writer takes the number from the code and rewrites every claim', async (t) => {
  const { rewriteMcpCount, mcpToolCount } = await import('./check-package-scripts.mjs')
  const { root, write } = fixture(t)
  const group = Array.from(
    { length: 274 },
    (_, index) => `  { name: 'tool_${index + 1}', handler: () => {} },`,
  ).join('\n')
  write(
    'apps/mcp/src/index.ts',
    `import { group } from './tools/group'\nfor (const item of [...group] as RegisteredTool[]) server.registerTool(item.name, {}, item.handler)`,
  )
  write('apps/mcp/src/tools/group.ts', `export const group = [\n${group}\n]`)
  const README = [
    '[![MCP](https://img.shields.io/badge/MCP-273%20tools-blue)](https://example.invalid)',
    '',
    '273 built-in tools are registered.',
    '',
    '  client --> MCP["MCP server - 273 tools"]',
  ].join('\n')
  const count = await mcpToolCount(root)
  assert.equal(count, 274)
  const written = rewriteMcpCount(README, count)
  assert.match(written, /MCP-274%20tools/)
  assert.equal(written.match(/273/g), null)
  write('README.md', written)
  assert.deepEqual(await countDriftErrors(root), [])
})

test('flags a tracked JSON that hardcodes an absolute path, and only that', (t) => {
  const { root, write } = fixture(t)
  write('config/clean.json', JSON.stringify({ dir: './src' }))
  write('config/scratch.json', JSON.stringify({ paths: { '@/*': ['/tmp/lh/apps/web/src/*'] } }))
  write('config/home.json', JSON.stringify({ paths: { '@/*': ['/home/someone/checkout/src/*'] } }))
  assert.deepEqual(absolutePathConfigErrorsIn(root, ['config/clean.json']), [])
  assert.deepEqual(absolutePathConfigErrorsIn(root, ['config/missing.json']), [])
  const errors = absolutePathConfigErrorsIn(root, [
    'config/clean.json',
    'config/scratch.json',
    'config/home.json',
  ])
  assert.equal(errors.length, 2)
  assert.match(errors[0], /config\/scratch\.json hardcodes an absolute path \(\/tmp\/\)/)
  assert.match(errors[1], /config\/home\.json hardcodes an absolute path \(\/home\/\)/)
})

test('reads a route path as a route, not as a hardcoded path', (t) => {
  const { root, write } = fixture(t)
  // apps/web/tests/fixtures/undeclared-routes.json holds routes like this one: `home` is a route
  // namespace, and the segment after it is a page, not a directory in someone's checkout.
  write('config/routes.json', JSON.stringify({ undeclared: ['api/home/landing', 'api/home/note'] }))
  write('config/nav.json', JSON.stringify({ items: ['/home', '/home/landing', '/home/[id]'] }))
  assert.deepEqual(absolutePathConfigErrorsIn(root, ['config/routes.json']), [])
  assert.deepEqual(absolutePathConfigErrorsIn(root, ['config/nav.json']), [])
  // A string that starts with a root but cannot be a route - a glob, a file name - is still a path.
  write('config/checkout.json', JSON.stringify({ dirs: ['/home/someone/checkout/src/*'] }))
  write('config/stub.json', JSON.stringify({ main: '/tmp/lh/apps/web/stub.ts' }))
  const errors = absolutePathConfigErrorsIn(root, ['config/checkout.json', 'config/stub.json'])
  assert.equal(errors.length, 2)
  assert.match(errors[0], /config\/checkout\.json hardcodes an absolute path \(\/home\/\)/)
  assert.match(errors[1], /config\/stub\.json hardcodes an absolute path \(\/tmp\/\)/)
})
