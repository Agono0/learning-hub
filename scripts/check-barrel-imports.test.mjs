/**
 * The barrel-import gate has to be right in both directions: loud on a name the barrel does not
 * export (the way main broke on 2026-12-03) and quiet on every shape that is fine, including the
 * one it cannot follow, which it must count rather than guess.
 */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checkImports, workspaceBarrels } from './check-barrel-imports.mjs'

/** A fake workspace: `packages/core` named @learning-hub/core, and files to import from it. */
function workspace(files) {
  const root = mkdtempSync(join(tmpdir(), 'barrel-imports-'))
  const all = {
    // The real package reaches every subpath through `./*`; without it the fixture cannot exercise
    // subpath checking at all, which is how two of these tests came to assert the wrong thing.
    'packages/core/package.json': JSON.stringify({
      name: '@learning-hub/core',
      exports: { '.': './src/index.ts', './*': './src/*.ts' },
    }),
    'packages/core/src/index.ts': "export * from './thing'\n",
    'packages/core/src/thing.ts': 'export const present = 1\nexport type PresentType = 1\n',
    ...files,
  }
  const written = []
  for (const [name, source] of Object.entries(all)) {
    const full = join(root, name)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, source)
    if (name.endsWith('.ts') && name.startsWith('apps/')) written.push(full)
  }
  return { root, files: written, cleanup: () => rmSync(root, { recursive: true, force: true }) }
}

test('a name the barrel exports passes', () => {
  const w = workspace({ 'apps/web/src/a.ts': "import { present } from '@learning-hub/core'\n" })
  try {
    const result = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.deepEqual(result.missing, [])
    assert.equal(result.names, 1)
  } finally {
    w.cleanup()
  }
})

test('a name the barrel does not export fails, with file, line and column', () => {
  const w = workspace({
    'apps/web/src/a.ts': "// header\nimport { absent } from '@learning-hub/core'\n",
  })
  try {
    const { missing } = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.equal(missing.length, 1)
    assert.equal(missing[0].name, 'absent')
    assert.equal(missing[0].line, 2)
    assert.equal(missing[0].from, '@learning-hub/core')
    assert.match(missing[0].file, /apps\/web\/src\/a\.ts$/)
  } finally {
    w.cleanup()
  }
})

test('a type-only import of an exported type passes', () => {
  const w = workspace({
    'apps/web/src/a.ts': "import type { PresentType } from '@learning-hub/core'\n",
  })
  try {
    assert.deepEqual(checkImports(w.files, workspaceBarrels(w.root), { root: w.root }).missing, [])
  } finally {
    w.cleanup()
  }
})

test('a name that arrives through a star chain in the barrel passes', () => {
  const w = workspace({
    'packages/core/src/index.ts': "export * from './nested'\n",
    'packages/core/src/nested.ts': "export * from './thing'\n",
    'apps/web/src/a.ts': "import { present } from '@learning-hub/core'\n",
  })
  try {
    assert.deepEqual(checkImports(w.files, workspaceBarrels(w.root), { root: w.root }).missing, [])
  } finally {
    w.cleanup()
  }
})

test('a star source it cannot follow is counted, and its names are not called missing', () => {
  const w = workspace({
    'packages/core/src/index.ts': "export * from './thing'\nexport * from 'some-package'\n",
    'apps/web/src/a.ts': "import { anythingAtAll } from '@learning-hub/core'\n",
  })
  try {
    const result = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.deepEqual(result.missing, [])
    assert.equal(result.unfollowed, 1)
  } finally {
    w.cleanup()
  }
})

test('a subpath the exports map reaches is judged against the module it names', () => {
  const w = workspace({
    'packages/core/src/reading/arabic-fonts.ts': 'export const ARABIC_FONTS = 1\n',
    'apps/web/src/a.ts': "import { ARABIC_FONTS } from '@learning-hub/core/reading/arabic-fonts'\n",
  })
  try {
    const result = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.deepEqual(result.missing, [])
    assert.equal(result.subpaths, 1)
    assert.equal(result.subpathsChecked, 1)
    assert.equal(result.names, 1)
  } finally {
    w.cleanup()
  }
})

test('a subpath the exports map does not reach is counted and not judged', () => {
  const root = mkdtempSync(join(tmpdir(), 'barrel-imports-'))
  try {
    // A package whose map names only its root: '@learning-hub/core/reading/arabic-fonts' reaches no
    // file, so the import is counted and left alone rather than guessed at.
    const files = {
      'packages/core/package.json': JSON.stringify({
        name: '@learning-hub/core',
        exports: { '.': './src/index.ts' },
      }),
      'packages/core/src/index.ts': "export * from './thing'\n",
      'packages/core/src/thing.ts': 'export const present = 1\n',
      'packages/core/src/reading/arabic-fonts.ts': 'export const ARABIC_FONTS = 1\n',
      'apps/web/src/a.ts':
        "import { ARABIC_FONTS } from '@learning-hub/core/reading/arabic-fonts'\n",
    }
    const written = []
    for (const [name, source] of Object.entries(files)) {
      const full = join(root, name)
      mkdirSync(join(full, '..'), { recursive: true })
      writeFileSync(full, source)
      if (name.startsWith('apps/')) written.push(full)
    }
    const result = checkImports(written, workspaceBarrels(root), { root })
    assert.deepEqual(result.missing, [])
    assert.equal(result.subpaths, 1)
    assert.equal(result.subpathsChecked, 0)
    assert.equal(result.names, 0)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a name a subpath module does not export is missing, not skipped', () => {
  const w = workspace({
    'packages/core/src/reading/arabic-fonts.ts': 'export const ARABIC_FONTS = 1\n',
    'apps/web/src/a.ts': "import { NOT_THERE } from '@learning-hub/core/reading/arabic-fonts'\n",
  })
  try {
    const { missing } = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.equal(missing.length, 1)
    assert.equal(missing[0].name, 'NOT_THERE')
    assert.equal(missing[0].from, '@learning-hub/core/reading/arabic-fonts')
  } finally {
    w.cleanup()
  }
})

test('a subpath the package does not expose is counted, not judged', () => {
  const w = workspace({
    'apps/web/src/a.ts': "import { anything } from '@learning-hub/core/no/such/module'\n",
  })
  try {
    const result = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.deepEqual(result.missing, [])
    assert.equal(result.subpaths, 1)
    assert.equal(result.subpathsChecked, 0)
    assert.equal(result.names, 0)
  } finally {
    w.cleanup()
  }
})

test('a subpath the exports map reaches is checked, and a missing name is loud', () => {
  const w = workspace({
    'packages/core/package.json': JSON.stringify({
      name: '@learning-hub/core',
      exports: { './*': { types: './src/*.ts', default: './src/*.ts' } },
    }),
    'packages/core/src/reading/arabic-fonts.ts': 'export const ARABIC_FONTS = 1\n',
    'apps/web/src/a.ts': "import { ARABIC_FONT } from '@learning-hub/core/reading/arabic-fonts'\n",
  })
  try {
    const result = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.equal(result.subpaths, 1)
    assert.equal(result.subpathsChecked, 1)
    assert.deepEqual(
      result.missing.map((m) => m.name),
      ['ARABIC_FONT'],
    )
  } finally {
    w.cleanup()
  }
})

test('a directory module reached through its index file is checked by name', () => {
  const w = workspace({
    'packages/core/package.json': JSON.stringify({
      name: '@learning-hub/core',
      exports: {
        './*': { types: './src/*.ts', default: './src/*.ts' },
        './reading': { types: './src/reading/index.ts', default: './src/reading/index.ts' },
      },
    }),
    'packages/core/src/reading/index.ts': 'export const READING = 1\n',
    'apps/web/src/a.ts': "import { READING } from '@learning-hub/core/reading'\n",
  })
  try {
    const result = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.deepEqual(result.missing, [])
    assert.equal(result.subpathsChecked, 1)
    assert.equal(result.names, 1)
  } finally {
    w.cleanup()
  }
})

test('a re-export from the barrel is checked the same way as an import', () => {
  const w = workspace({ 'apps/web/src/a.ts': "export { absent } from '@learning-hub/core'\n" })
  try {
    const { missing } = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.equal(missing.length, 1)
    assert.equal(missing[0].name, 'absent')
  } finally {
    w.cleanup()
  }
})

test('a subpath the exports map names is checked, and a name it lacks fails', () => {
  const w = workspace({
    'packages/core/package.json': JSON.stringify({
      name: '@learning-hub/core',
      exports: { './*': { types: './src/*.ts', default: './src/*.ts' } },
    }),
    'packages/core/src/reading/arabic-fonts.ts': 'export const ARABIC_FONTS = 1\n',
    'apps/web/src/a.ts':
      "import { ARABIC_FONTS, MISSING_FONT } from '@learning-hub/core/reading/arabic-fonts'\n",
  })
  try {
    const result = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.deepEqual(
      result.missing.map((m) => m.name),
      ['MISSING_FONT'],
    )
    // `subpaths` counts every subpath import; `subpathsChecked` the ones whose target the exports
    // map resolved to a file. A resolvable import is both.
    assert.equal(result.subpaths, 1)
    assert.equal(result.subpathsChecked, 1)
  } finally {
    w.cleanup()
  }
})

test('a subpath the exports map does not resolve to a file is still counted as not checked', () => {
  const w = workspace({
    'packages/core/package.json': JSON.stringify({
      name: '@learning-hub/core',
      exports: { './*': { types: './src/*.ts', default: './src/*.ts' } },
    }),
    'apps/web/src/a.ts': "import { X } from '@learning-hub/core/reading/not-there'\n",
  })
  try {
    const result = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.deepEqual(result.missing, [])
    assert.equal(result.subpaths, 1)
    assert.equal(result.subpathsChecked, 0)
  } finally {
    w.cleanup()
  }
})

for (const [shape, source] of [
  ['dynamic destructuring', "const { absent: alias } = await import('@learning-hub/core')"],
  [
    'nested dynamic destructuring',
    "async function load() { const { absent = 1 } = await import('@learning-hub/core') }",
  ],
  ['module variable', "const core = await import('@learning-hub/core'); core.absent()"],
  ['namespace import', "import * as core from '@learning-hub/core'; core.absent()"],
  ['namespace type', "import type * as core from '@learning-hub/core'; type T = core.Absent"],
  ['literal member', "const core = await import('@learning-hub/core'); core['absent']()"],
  ['inline type', "type T = import('@learning-hub/core').Absent"],
  ['nested inline type', "type T = import('@learning-hub/core').Absent.Member"],
  ['inline typeof', "type T = typeof import('@learning-hub/core').absent"],
  ['type-only specifier', "import { type Absent } from '@learning-hub/core'"],
]) {
  test(`${shape} reports a removed export`, () => {
    const w = workspace({ 'apps/web/src/a.ts': source })
    try {
      const { missing } = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
      assert.equal(missing.length, 1)
      assert.match(missing[0].name, /^absent$/i)
      assert.equal(missing[0].from, '@learning-hub/core')
      assert.ok(missing[0].column > 0)
    } finally {
      w.cleanup()
    }
  })
}

test('namespace members respect shadowing, aliases, valid types and unknown computed members', () => {
  const w = workspace({
    'apps/web/src/a.ts': `
    import * as core from '@learning-hub/core'
    core.present
    type T = core.PresentType
    function f(core: { absent: number }) { return core.absent }
    const key = 'absent'
    core[key]
    const { present: alias } = await import('@learning-hub/core')
    type U = import('@learning-hub/core').PresentType
  `,
  })
  try {
    assert.deepEqual(checkImports(w.files, workspaceBarrels(w.root), { root: w.root }).missing, [])
  } finally {
    w.cleanup()
  }
})

test('dynamic and inline imports use the package subpath exports map', () => {
  const w = workspace({
    'packages/core/package.json': JSON.stringify({
      name: '@learning-hub/core',
      exports: { './*': './src/*.ts' },
    }),
    'apps/web/src/a.ts': `const { absent } = await import('@learning-hub/core/thing')
      type T = import('@learning-hub/core/thing').Absent`,
  })
  try {
    const result = checkImports(w.files, workspaceBarrels(w.root), { root: w.root })
    assert.equal(result.subpathsChecked, 2)
    assert.deepEqual(
      result.missing.map((m) => m.name),
      ['absent', 'Absent'],
    )
  } finally {
    w.cleanup()
  }
})
