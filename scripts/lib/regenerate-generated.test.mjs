import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { regenerateGeneratedFiles } from './regenerate-generated.mjs'

/** A throwaway repo carrying one fake generator that writes out.txt from input.txt. */
function repo({ generator = null } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'regen-'))
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 'T',
    GIT_AUTHOR_EMAIL: 't@e',
    GIT_COMMITTER_NAME: 'T',
    GIT_COMMITTER_EMAIL: 't@e',
  }
  const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', env }).trim()
  git('init', '-q', '-b', 'main')
  mkdirSync(join(dir, 'scripts'), { recursive: true })
  writeFileSync(
    join(dir, 'scripts', 'generated-paths.json'),
    JSON.stringify({ files: [{ path: 'out.txt', generator: 'scripts/gen-fake.mjs' }] }, null, 2),
  )
  writeFileSync(
    join(dir, 'scripts', 'gen-fake.mjs'),
    generator ??
      [
        "import { readFileSync, writeFileSync } from 'node:fs'",
        "const body = readFileSync('input.txt', 'utf8')",
        "const out = body.split('\\n').filter(Boolean).map((l) => `generated: ${l}`).join('\\n') + '\\n'",
        'const mode = process.argv[2]',
        "const current = (() => { try { return readFileSync('out.txt', 'utf8') } catch { return null } })()",
        'if (mode === "--check") {',
        '  if (current !== out) { console.error("out.txt is stale"); process.exit(1) }',
        '  process.exit(0)',
        '}',
        "writeFileSync('out.txt', out)",
      ].join('\n'),
  )
  const commit = (message) => {
    git('add', '-A')
    git('commit', '-q', '-m', message)
    return git('rev-parse', 'HEAD')
  }
  return { dir, git, commit }
}

const GEN = [{ label: 'fake', script: 'scripts/gen-fake.mjs', via: 'node' }]

test('a stale generated file is regenerated into the tree the landing commits', () => {
  const { dir, git, commit } = repo()
  try {
    writeFileSync(join(dir, 'input.txt'), 'one\ntwo\n')
    const mainSha = commit('base with a generated file')
    // main moves the input and does not regenerate: the stale artifact a landing must repair
    writeFileSync(join(dir, 'input.txt'), 'one\ntwo\nthree\n')
    const headSha = commit('main moves the input')
    const tree = git('rev-parse', `${headSha}^{tree}`)
    const logs = []
    const out = regenerateGeneratedFiles({
      repo: dir,
      tree,
      mainSha,
      headSha,
      generators: GEN,
      log: (m) => logs.push(m),
    })
    assert.notEqual(out.tree, tree, 'the regenerated tree differs from the stale one')
    assert.equal(out.regenerated.length, 1)
    assert.equal(out.regenerated[0].file, 'out.txt')
    assert.match(logs.join('\n'), /regenerated out\.txt: \+3 -0/)
    const body = execFileSync('git', ['show', `${out.tree}:out.txt`], {
      cwd: dir,
      encoding: 'utf8',
    })
    assert.match(body, /generated: three/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a generator that is still stale after --write stops the landing and names itself', () => {
  const stubborn = [
    "import { writeFileSync } from 'node:fs'",
    'const mode = process.argv[2]',
    'if (mode === "--check") { console.error("out.txt is stale"); process.exit(1) }',
    "writeFileSync('out.txt', 'whatever the generator decided\\n')",
  ].join('\n')
  const { dir, git, commit } = repo({ generator: stubborn })
  try {
    writeFileSync(join(dir, 'input.txt'), 'one\n')
    const mainSha = commit('base')
    writeFileSync(join(dir, 'input.txt'), 'two\n')
    const headSha = commit('branch')
    const tree = git('rev-parse', `${headSha}^{tree}`)
    assert.throws(
      () => regenerateGeneratedFiles({ repo: dir, tree, mainSha, headSha, generators: GEN }),
      /could not be regenerated: fake: out\.txt is stale/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('regenerating never deletes a line the branch itself added to a generated file', () => {
  const { dir, git, commit } = repo()
  try {
    writeFileSync(join(dir, 'input.txt'), 'one\n')
    const mainSha = commit('base')
    // the branch hand-writes a line into the generated file, which the generator will not emit
    writeFileSync(join(dir, 'input.txt'), 'one\ntwo\n')
    writeFileSync(join(dir, 'out.txt'), 'generated: one\nhand written by the lane\n')
    const headSha = commit('branch writes into a generated file')
    const tree = git('rev-parse', `${headSha}^{tree}`)
    assert.throws(
      () => regenerateGeneratedFiles({ repo: dir, tree, mainSha, headSha, generators: GEN }),
      /would delete work this branch added.*out\.txt: hand written by the lane/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a regenerated surface manifest names the lanes that moved, not the line count', () => {
  const dir = mkdtempSync(join(tmpdir(), 'regen-lanes-'))
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 'T',
    GIT_AUTHOR_EMAIL: 't@e',
    GIT_COMMITTER_NAME: 'T',
    GIT_COMMITTER_EMAIL: 't@e',
  }
  const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', env }).trim()
  const commit = (message) => {
    git('add', '-A')
    git('commit', '-q', '-m', message)
    return git('rev-parse', 'HEAD')
  }
  try {
    git('init', '-q', '-b', 'main')
    mkdirSync(join(dir, 'scripts'), { recursive: true })
    writeFileSync(
      join(dir, 'scripts', 'generated-paths.json'),
      JSON.stringify(
        { files: [{ path: 'lib-lanes.ts', generator: 'scripts/gen-lanes.mjs' }] },
        null,
        2,
      ),
    )
    writeFileSync(
      join(dir, 'scripts', 'gen-lanes.mjs'),
      [
        "import { readFileSync, writeFileSync } from 'node:fs'",
        "const lanes = readFileSync('lanes.txt', 'utf8').split('\\n').filter(Boolean)",
        "const out = `export const LANES = [\\n${lanes.map((l) => `  '${l}',`).join('\\n')}\\n]\\n`",
        'const mode = process.argv[2]',
        "const current = (() => { try { return readFileSync('lib-lanes.ts', 'utf8') } catch { return null } })()",
        'if (mode === "--check") {',
        '  if (current !== out) { console.error("lib-lanes.ts is stale"); process.exit(1) }',
        '  process.exit(0)',
        '}',
        "writeFileSync('lib-lanes.ts', out)",
      ].join('\n'),
    )
    const many = Array.from({ length: 23 }, (_, i) => `lane-${i + 1}`)
    writeFileSync(join(dir, 'lanes.txt'), many.join('\n') + '\n')
    writeFileSync(
      join(dir, 'lib-lanes.ts'),
      `export const LANES = [\n${many.map((l) => `  '${l}',`).join('\n')}\n]\n`,
    )
    const mainSha = commit('base')
    writeFileSync(join(dir, 'lanes.txt'), [...many, 'vault-items'].join('\n') + '\n')
    const headSha = commit('main adds a lane')
    const tree = git('rev-parse', `${headSha}^{tree}`)
    const logs = []
    regenerateGeneratedFiles({
      repo: dir,
      tree,
      mainSha,
      headSha,
      generators: [{ label: 'lanes', script: 'scripts/gen-lanes.mjs', via: 'node' }],
      log: (m) => logs.push(m),
    })
    const said = logs.join('\n')
    assert.match(said, /regenerated lib-lanes\.ts: \+1 -0; 23 to 24 lanes, added vault-items/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a generator whose imports need the resolver hook runs under the strip-types rung', () => {
  // A `.mjs` generator importing a sibling TypeScript module with no extension: plain node cannot load
  // it, and the repo's own hook can. That is the shape that left six artefacts unregenerated on a box
  // with no tsx (#8402), and the ladder is what makes them run there instead of being skipped.
  const dir = mkdtempSync(join(tmpdir(), 'regen-ladder-'))
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 'T',
    GIT_AUTHOR_EMAIL: 't@e',
    GIT_COMMITTER_NAME: 'T',
    GIT_COMMITTER_EMAIL: 't@e',
  }
  const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', env }).trim()
  const commit = (message) => {
    git('add', '-A')
    git('commit', '-q', '-m', message)
    return git('rev-parse', 'HEAD')
  }
  try {
    git('init', '-q', '-b', 'main')
    mkdirSync(join(dir, 'scripts', 'lib'), { recursive: true })
    writeFileSync(
      join(dir, 'scripts', 'generated-paths.json'),
      JSON.stringify({ files: [{ path: 'out.txt', generator: 'scripts/gen-ts.mjs' }] }, null, 2),
    )
    // The real hook, not a stand-in: the rung under test is the one that loads it.
    writeFileSync(
      join(dir, 'scripts', 'lib', 'ts-extensionless.mjs'),
      readFileSync(new URL('./ts-extensionless.mjs', import.meta.url)),
    )
    writeFileSync(join(dir, 'scripts', 'helper.ts'), "export const WORD = 'from the typescript helper'\n")
    writeFileSync(
      join(dir, 'scripts', 'gen-ts.mjs'),
      [
        "import { readFileSync, writeFileSync } from 'node:fs'",
        "import { WORD } from './helper'",
        "const out = `${WORD}\\n`",
        'const mode = process.argv[2]',
        'if (mode === "--check") {',
        "  const current = (() => { try { return readFileSync('out.txt', 'utf8') } catch { return null } })()",
        '  if (current !== out) { console.error("out.txt is stale"); process.exit(1) }',
        '  process.exit(0)',
        '}',
        "writeFileSync('out.txt', out)",
      ].join('\n'),
    )
    const mainSha = commit('base')
    const tree = git('rev-parse', `${mainSha}^{tree}`)
    const out = regenerateGeneratedFiles({
      repo: dir,
      tree,
      mainSha,
      headSha: mainSha,
      generators: [{ label: 'ts', script: 'scripts/gen-ts.mjs', via: 'node' }],
      log: () => {},
    })
    assert.deepEqual(out.skipped, [], 'the generator ran rather than being skipped')
    assert.equal(out.regenerated[0].file, 'out.txt')
    const body = execFileSync('git', ['show', `${out.tree}:out.txt`], {
      cwd: dir,
      encoding: 'utf8',
    })
    assert.match(body, /from the typescript helper/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("a generator that reads another generator's output is regenerated again, not once", () => {
  const dir = mkdtempSync(join(tmpdir(), 'regen-chain-'))
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 'T',
    GIT_AUTHOR_EMAIL: 't@e',
    GIT_COMMITTER_NAME: 'T',
    GIT_COMMITTER_EMAIL: 't@e',
  }
  const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', env }).trim()
  const commit = (message) => {
    git('add', '-A')
    git('commit', '-q', '-m', message)
    return git('rev-parse', 'HEAD')
  }
  try {
    git('init', '-q', '-b', 'main')
    mkdirSync(join(dir, 'scripts'), { recursive: true })
    writeFileSync(
      join(dir, 'scripts', 'generated-paths.json'),
      JSON.stringify(
        {
          files: [
            { path: 'lanes.ts', generator: 'scripts/gen-manifests.mjs' },
            { path: 'subsets.ts', generator: 'scripts/gen-catalogs.mjs' },
          ],
        },
        null,
        2,
      ),
    )
    // manifests reads lanes.txt and writes lanes.ts
    writeFileSync(
      join(dir, 'scripts', 'gen-manifests.mjs'),
      [
        "import { readFileSync, writeFileSync } from 'node:fs'",
        "const lanes = readFileSync('lanes.txt', 'utf8').split('\\n').filter(Boolean)",
        "const out = lanes.map((l) => `export const ${l} = true`).join('\\n') + '\\n'",
        'const mode = process.argv[2]',
        "const cur = (() => { try { return readFileSync('lanes.ts', 'utf8') } catch { return null } })()",
        'if (mode === "--check") {',
        '  if (cur !== out) { console.error("lanes.ts is stale"); process.exit(1) }',
        '  process.exit(0)',
        '}',
        "writeFileSync('lanes.ts', out)",
      ].join('\n'),
    )
    // catalogs reads lanes.ts - another generator's output - and writes subsets.ts
    writeFileSync(
      join(dir, 'scripts', 'gen-catalogs.mjs'),
      [
        "import { readFileSync, writeFileSync } from 'node:fs'",
        "const lanes = readFileSync('lanes.ts', 'utf8').split('\\n').filter(Boolean)",
        "const out = 'export const SUBSETS = [\\n' + lanes.map((l) => `  '${l}',`).join('\\n') + '\\n]\\n'",
        'const mode = process.argv[2]',
        "const cur = (() => { try { return readFileSync('subsets.ts', 'utf8') } catch { return null } })()",
        'if (mode === "--check") {',
        '  if (cur !== out) { console.error("subsets.ts is stale"); process.exit(1) }',
        '  process.exit(0)',
        '}',
        "writeFileSync('subsets.ts', out)",
      ].join('\n'),
    )
    writeFileSync(join(dir, 'lanes.txt'), 'alpha\n')
    writeFileSync(join(dir, 'lanes.ts'), 'export const alpha = true\n')
    writeFileSync(join(dir, 'subsets.ts'), "export const SUBSETS = [\n  'alpha',\n]\n")
    writeFileSync(join(dir, 'own.txt'), 'x\n')
    const mainSha = commit('base')
    // A lane lands above this: lanes.ts is stale, and so is any subset built from lanes.ts - but only
    // after the manifest generator has rewritten lanes.ts, which is the ordering the real repo has.
    writeFileSync(join(dir, 'lanes.txt'), 'alpha\nvault-items\n')
    const headSha = commit('main adds a lane')
    const tree = git('rev-parse', `${headSha}^{tree}`)
    const out = regenerateGeneratedFiles({
      repo: dir,
      tree,
      mainSha,
      headSha,
      generators: [
        { label: 'catalogs', script: 'scripts/gen-catalogs.mjs', via: 'node' },
        { label: 'manifests', script: 'scripts/gen-manifests.mjs', via: 'node' },
      ],
      log: () => {},
    })
    const subsets = execFileSync('git', ['show', `${out.tree}:subsets.ts`], {
      cwd: dir,
      encoding: 'utf8',
    })
    // One pass would have written the subset from the old lanes.ts and left it stale.
    assert.match(subsets, /vault-items/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a baseline that would grow refuses the landing, and one that shrinks does not', () => {
  const jsonGen = [
    "import { readFileSync, writeFileSync } from 'node:fs'",
    "const rows = readFileSync('input.txt', 'utf8').split('\\n').filter(Boolean)",
    "const out = JSON.stringify({ undeclared: rows }, null, 2) + '\\n'",
    'const mode = process.argv[2]',
    "const current = (() => { try { return readFileSync('out.txt', 'utf8') } catch { return null } })()",
    'if (mode === "--check") {',
    '  if (current !== out) { console.error("out.txt is stale"); process.exit(1) }',
    '  process.exit(0)',
    '}',
    "writeFileSync('out.txt', out)",
  ].join('\n')
  const baseline = [{ path: 'out.txt', lists: ['undeclared'], what: 'accepted debt' }]

  // Growth: the branch adds a route the baseline does not record, and the generator would record it.
  const grew = repo({ generator: jsonGen })
  try {
    writeFileSync(join(grew.dir, 'input.txt'), 'a\n')
    writeFileSync(join(grew.dir, 'out.txt'), JSON.stringify({ undeclared: ['a'] }, null, 2) + '\n')
    const mainSha = grew.commit('base')
    writeFileSync(join(grew.dir, 'input.txt'), 'a\nb\n')
    const headSha = grew.commit('branch adds a route')
    const tree = grew.git('rev-parse', `${headSha}^{tree}`)
    assert.throws(
      () =>
        regenerateGeneratedFiles({
          repo: grew.dir,
          tree,
          mainSha,
          headSha,
          generators: GEN,
          baselines: baseline,
        }),
      /would grow a baseline.*out\.txt undeclared: 1 to 2, would add "b"/,
    )
  } finally {
    rmSync(grew.dir, { recursive: true, force: true })
  }

  // Shrink: main's baseline records more than the tree implies, which is progress and is allowed.
  const shrank = repo({ generator: jsonGen })
  try {
    writeFileSync(join(shrank.dir, 'input.txt'), 'a\n')
    writeFileSync(
      join(shrank.dir, 'out.txt'),
      JSON.stringify({ undeclared: ['a', 'b'] }, null, 2) + '\n',
    )
    const base = shrank.commit('base with a stale baseline')
    const tree = shrank.git('rev-parse', `${base}^{tree}`)
    const out = regenerateGeneratedFiles({
      repo: shrank.dir,
      tree,
      mainSha: base,
      headSha: base,
      generators: GEN,
      baselines: baseline,
      log: () => {},
    })
    assert.equal(out.regenerated[0].file, 'out.txt')
  } finally {
    rmSync(shrank.dir, { recursive: true, force: true })
  }
})
