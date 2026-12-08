/**
 * The squash-message composer: what it writes, what it removes, and that it refuses rather than
 * letting a `Co-authored-by` line reach main. No network here - `land()` is driven through
 * `composeSquashMessage` and `assertNoTrailer`, which are the parts that decide the commit.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  assertBaseIsCurrent,
  assertCommitIsOwner,
  assertLandingCarriesThePullRequest,
  assertOnlyClaimedFiles,
  assertMainUnmoved,
  assertNoTrailer,
  assertNotDraft,
  assertExpectedHead,
  assertHeadIsFetched,
  assertSameTree,
  assertTreeChanges,
  composeSquashMessage,
  OWNER_EMAIL,
  OWNER_NAME,
  regeneratedNote,
  regenerationSkipNote,
  gateSkipNote,
  staleBaseCollisions,
  stripCoAuthors,
  generatedPathMatches,
  verdictInputsFrom,
  verdictReuseBlockers,
  land,
  trailingNumberIsIssue,
  lockBreakReason,
  readLandingLock,
  releaseLandingLock,
  LOCK_MAX_AGE_MS,
  landingTrailers,
  assertOnlyDoorTrailers,
} from './land.mjs'

test('a trailer line is removed, whatever its case or indentation', () => {
  const message = [
    'feat(x): a subject',
    '',
    'A body line that stays.',
    'Co-authored-by: Instinct Agent <agent@instinct.com>',
    '  co-authored-by: Someone <someone@example.com>',
    'CO-AUTHORED-BY: agent <agent@local>',
    '',
  ].join('\n')
  const out = stripCoAuthors(message)
  assert.equal(out, 'feat(x): a subject\n\nA body line that stays.')
  assert.doesNotMatch(out, /co-authored-by/i)
})

test('a message with no trailer is returned as written', () => {
  const message = 'fix(y): a subject\n\nThe reasoning, with "Co-authored-by" nowhere in it.'
  assert.equal(stripCoAuthors(message), message)
})

test('the composed title names the pull request and the body joins its commits', () => {
  const message = composeSquashMessage({
    number: 4530,
    title: 'feat(schedule): the sitting report crosses as keys',
    commits: [{ commit: { message: 'one' } }, { commit: { message: 'two\n\nwith a body' } }],
  })
  assert.equal(message.title, 'feat(schedule): the sitting report crosses as keys (#4530)')
  assert.equal(message.body, 'one\n\ntwo\n\nwith a body')
  assert.equal(message.stripped, 0)
})

test('stripped counts the commits that carried a trailer, not the trailer lines', () => {
  const message = composeSquashMessage({
    number: 1,
    title: 't',
    commits: [
      {
        commit: {
          message: 'a\n\nCo-authored-by: x <x@example.com>\nCo-authored-by: y <y@example.com>',
        },
      },
      { commit: { message: 'b' } },
      { commit: { message: 'c\n\nCo-authored-by: agent <agent@local>' } },
    ],
  })
  assert.equal(message.stripped, 2)
  assert.equal(message.body, 'a\n\nb\n\nc')
  assert.doesNotMatch(message.body, /co-authored-by/i)
})

test('a trailer that survives is refused, not pushed', () => {
  assert.throws(
    () => assertNoTrailer('body\nCo-authored-by: agent <agent@local>', 'the body'),
    /refusing to push/,
  )
  assert.doesNotThrow(() => assertNoTrailer('body only', 'the body'))
})

test('a subject names the pull request it lands, and only its own', () => {
  const base = { number: 12, commits: [{ commit: { message: 'one' } }] }
  assert.equal(composeSquashMessage({ ...base, title: 'a title (#12)' }).title, 'a title (#12)')
  assert.equal(composeSquashMessage({ ...base, title: 'a title (12)' }).title, 'a title (12)')
  assert.equal(composeSquashMessage({ ...base, title: 'a title' }).title, 'a title (#12)')
  assert.throws(
    () => composeSquashMessage({ ...base, title: 'a title (#99)' }),
    /this is pull request #12/,
  )
  // An issue reference is not a claim about which pull request landed: the subject keeps it and
  // gains its own number, so both facts are on the line.
  assert.equal(
    composeSquashMessage({ ...base, title: 'a title (#99)', trailingIssue: true }).title,
    'a title (#99) (#12)',
  )
})

test('a trailing number is an issue only when the API says so', async () => {
  const seen = []
  const api = async (_token, path) => {
    seen.push(path)
    if (path.endsWith('/issues/99')) return { number: 99 }
    if (path.endsWith('/issues/98')) return { number: 98, pull_request: { url: 'x' } }
    throw new Error('404')
  }
  assert.equal(
    await trailingNumberIsIssue({ api, token: 't', title: 'a title (#99)', number: 12 }),
    true,
  )
  assert.equal(
    await trailingNumberIsIssue({ api, token: 't', title: 'a title (#98)', number: 12 }),
    false,
  )
  // The pull request's own number never costs a lookup, and a title with no trailing number never does either.
  seen.length = 0
  assert.equal(
    await trailingNumberIsIssue({ api, token: 't', title: 'a title (#12)', number: 12 }),
    false,
  )
  assert.equal(
    await trailingNumberIsIssue({ api, token: 't', title: 'a title', number: 12 }),
    false,
  )
  assert.deepEqual(seen, [])
  // An unreadable answer is a pull request, which refuses rather than rewrites.
  const broken = async () => {
    throw new Error('network')
  }
  assert.equal(
    await trailingNumberIsIssue({ api: broken, token: 't', title: 'a title (#97)', number: 12 }),
    false,
  )
})

test('the door refuses a head the lane did not push, and says where the pull request points', () => {
  const head = '5a9ce1950c3deb35f65c4d29e963a91e8134afe7'
  const other = 'bbb517db24'
  assert.throws(
    () =>
      assertExpectedHead({ expected: head, apiHead: other, branch: 'fix/6843-x', number: 7012 }),
    /on fix\/6843-x, not the 5a9ce1950c this landing was asked for/,
  )
  assert.doesNotThrow(() =>
    assertExpectedHead({ expected: head, apiHead: head, branch: 'fix/ar-x', number: 7012 }),
  )
  // Required, not optional: without it the door cannot tell its head from another branch's.
  assert.throws(
    () => assertExpectedHead({ expected: '', apiHead: head, number: 7012 }),
    /--expect-head <sha> is required/,
  )
})

test('a subject that is itself a trailer leaves nothing to commit but the title', () => {
  const message = composeSquashMessage({
    number: 7,
    title: 'real title',
    commits: [{ commit: { message: 'Co-authored-by: agent <agent@local>' } }],
  })
  assert.equal(message.body, '')
  assert.equal(message.stripped, 1)
  assert.equal(message.title, 'real title (#7)')
})

test('the two merges must agree, or nothing is pushed', () => {
  assert.doesNotThrow(() => assertSameTree('abc', 'abc'))
  assert.throws(() => assertSameTree('abc', 'def'), /not reproducible/)
})

test('a push is refused when main moved while the commit was built', () => {
  assert.doesNotThrow(() => assertMainUnmoved('aaa', 'aaa'))
  assert.throws(() => assertMainUnmoved('aaa', 'bbb'), /moved from aaa to bbb/)
})

test('the landed commit is written as the repository owner', () => {
  assert.equal(OWNER_NAME, 'Abdelrhman Mohamed')
  assert.equal(OWNER_EMAIL, '100796146+Agono0@users.noreply.github.com')
})

test('a merge commit stays out of the body, and is counted', () => {
  const message = composeSquashMessage({
    number: 4888,
    title: 'feat(cards): a sort control on the card browser, end to end',
    commits: [
      {
        commit: { message: 'feat(cards): a sort control on the card browser' },
        parents: [{ sha: 'a' }],
      },
      {
        commit: {
          message: 'Merge main into feat/cards-sort-control\n\n# Conflicts:\n#\tCardBrowser.tsx',
        },
        parents: [{ sha: 'a' }, { sha: 'b' }],
      },
    ],
  })
  assert.equal(message.body, 'feat(cards): a sort control on the card browser')
  assert.equal(message.merges, 1)
  assert.doesNotMatch(message.body, /Merge main into/)
})

test('a single-parent commit is not treated as a merge', () => {
  const message = composeSquashMessage({
    number: 1,
    title: 't',
    commits: [{ commit: { message: 'only one' }, parents: [{ sha: 'a' }] }],
  })
  assert.equal(message.merges, 0)
  assert.equal(message.body, 'only one')
})

test('a commit the owner wrote, with no trailer, passes the check', () => {
  const raw = [
    OWNER_NAME,
    OWNER_EMAIL,
    OWNER_NAME,
    OWNER_EMAIL,
    'feat(x): a subject',
    '',
    'A body with nothing to hide.',
  ].join('\n')
  assert.equal(assertCommitIsOwner(raw), true)
})

test('a trailer that survived the composer stops the landing', () => {
  const raw = [
    OWNER_NAME,
    OWNER_EMAIL,
    OWNER_NAME,
    OWNER_EMAIL,
    'feat(x): a subject',
    '',
    'Co-authored-by: Ag Lok <agonoo0@users.noreply.github.com>',
  ].join('\n')
  assert.throws(() => assertCommitIsOwner(raw), /co-author trailer/)
})

test('an author or committer address that is not the owner stops the landing', () => {
  const authorRaw = ['Somebody', 'agent@instinct.local', OWNER_NAME, OWNER_EMAIL, 'subject'].join(
    '\n',
  )
  assert.throws(() => assertCommitIsOwner(authorRaw), /author address/)
  const committerRaw = [
    OWNER_NAME,
    OWNER_EMAIL,
    'agono-instinct',
    'tkbpm1@mail.instinct.com',
    'subject',
  ].join('\n')
  assert.throws(() => assertCommitIsOwner(committerRaw), /committer address/)
})

test('a draft is refused, because a draft is the author saying not yet', () => {
  assert.throws(
    () => assertNotDraft({ number: 4773, draft: true }),
    /pull request #4773 is a draft/,
  )
})

test('a ready pull request is not refused', () => {
  assert.doesNotThrow(() => assertNotDraft({ number: 4773, draft: false }))
  assert.doesNotThrow(() => assertNotDraft({ number: 4773 }))
})

test('a draft lands only when --allow-draft says so', () => {
  assert.doesNotThrow(() => assertNotDraft({ number: 4773, draft: true }, { allowDraft: true }))
})

test('a tree identical to main is refused: the commit would describe a change it does not contain', () => {
  assert.doesNotThrow(() => assertTreeChanges('aaa111', 'bbb222', 1))
  assert.throws(() => assertTreeChanges('aaa111', 'aaa111', 4724), /nothing to land/)
})

test('land() checks the tree before it writes the commit', () => {
  const source = readFileSync(new URL('./land.mjs', import.meta.url), 'utf8')
  const guard = source.indexOf('assertTreeChanges(tree, git(')
  // The landing commit, not the lock's: the lock is committed before the gate and is a different
  // commit-tree call entirely.
  const commit = source.indexOf("'commit-tree', tree, '-p', mainSha")
  assert.ok(guard > -1, 'land() does not call assertTreeChanges')
  assert.ok(commit > -1, 'land() has no commit-tree call')
  assert.ok(guard < commit, 'the tree check runs after the commit is written')
})

test('a fetched head that is not the pull request head is refused', () => {
  assert.throws(
    () => assertHeadIsFetched('a'.repeat(40), 'b'.repeat(40)),
    /the pull request head moved while landing/,
  )
})

test('the same head passes, and so does a pull request with no head reported', () => {
  assert.doesNotThrow(() => assertHeadIsFetched('a'.repeat(40), 'a'.repeat(40)))
  assert.doesNotThrow(() => assertHeadIsFetched('a'.repeat(40), undefined))
})

/** A throwaway repository with a `main` and whatever branches a test builds on it. */
function tempRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'land-guard-'))
  const run = (args) =>
    execFileSync('git', args, {
      cwd: dir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
  const commit = (message) => {
    execFileSync('git', ['add', '-A'], { cwd: dir })
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Owner',
        '-c',
        'user.email=owner@example.com',
        'commit',
        '-q',
        '-m',
        message,
      ],
      { cwd: dir },
    )
  }
  run(['init', '-q', '-b', 'main'])
  return { dir, run, commit }
}

test('a file main moved after the branch was cut is a collision, with three line counts', () => {
  const { dir, run, commit } = tempRepo()
  try {
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\nthree\n')
    commit('base')
    run(['checkout', '-q', '-b', 'feature'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\nthree\nfour\n')
    commit('the branch adds a line')
    run(['checkout', '-q', 'main'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\nthree\nanother lane adds one\n')
    commit('another lane lands on the same file')

    const found = staleBaseCollisions({ repo: dir, mainSha: 'main', headSha: 'feature' })
    assert.equal(found.files.length, 1)
    assert.equal(found.collisions.length, 1)
    assert.equal(found.collisions[0].file, 'panel.ts')
    assert.deepEqual(found.collisions[0].lines, { base: 3, head: 4, main: 4 })
    assert.match(found.collisions[0].commits.join(' '), /another lane lands on the same file/)

    assert.throws(
      () => assertBaseIsCurrent({ repo: dir, mainSha: 'main', headSha: 'feature' }),
      /1 of 1 file\(s\) in this branch moved on main since it was cut/,
    )
    assert.throws(
      () => assertBaseIsCurrent({ repo: dir, mainSha: 'main', headSha: 'feature' }),
      /panel\.ts {2}base 3 {2}branch 4 {2}main 4/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a branch whose files main did not touch is not refused', () => {
  const { dir, run, commit } = tempRepo()
  try {
    writeFileSync(join(dir, 'a.ts'), 'a\n')
    commit('base')
    run(['checkout', '-q', '-b', 'feature'])
    writeFileSync(join(dir, 'new.ts'), 'new\n')
    commit('the branch adds a file of its own')
    run(['checkout', '-q', 'main'])
    writeFileSync(join(dir, 'other.ts'), 'other\n')
    commit('main moves elsewhere')

    const found = staleBaseCollisions({ repo: dir, mainSha: 'main', headSha: 'feature' })
    assert.equal(found.collisions.length, 0)
    assert.doesNotThrow(() =>
      assertBaseIsCurrent({ repo: dir, mainSha: 'main', headSha: 'feature' }),
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a reconciled branch lands, and the override prints what it overrides and the lane reason', () => {
  const { dir, run, commit } = tempRepo()
  try {
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\nthree\n')
    commit('base')
    run(['checkout', '-q', '-b', 'feature'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\nthree\nfour\n')
    commit('the branch adds a line')
    run(['checkout', '-q', 'main'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\nthree\nanother lane adds one\n')
    commit('another lane lands on the same file')

    const printed = []
    assert.doesNotThrow(() =>
      assertBaseIsCurrent({
        repo: dir,
        mainSha: 'main',
        headSha: 'feature',
        reconciled: 'merged main into the branch by hand, kept both sides of panel.ts',
        log: (line) => printed.push(line),
      }),
    )
    const output = printed.join('\n')
    assert.match(output, /OVERRIDING the stale-base guard/)
    assert.match(output, /merged main into the branch by hand/)
    assert.match(output, /panel\.ts {2}base 3 {2}branch 4 {2}main 4/)
    assert.match(output, /another lane lands on the same file/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('land() asks the stale-base guard before it pushes', () => {
  const source = readFileSync(new URL('./land.mjs', import.meta.url), 'utf8')
  const guard = source.indexOf('assertBaseIsCurrent({ repo, mainSha, headSha, reconciled, log })')
  // The push to main specifically: the landing lock also pushes, and it is taken before the gate.
  const push = source.indexOf('${commit}:refs/heads/main')
  assert.ok(guard > -1, 'land() does not call assertBaseIsCurrent')
  assert.ok(push > -1, 'land() has no push call')
  assert.ok(guard < push, 'the stale-base guard runs after the push')
})

test('the landing comment names the regenerated file and the lanes that moved', () => {
  const note = regeneratedNote([
    'regenerated lib-lanes.ts: +1 -0; 23 to 24 lanes, added vault-items',
  ])
  const text = note.join('\n')
  assert.match(text, /regenerated lib-lanes\.ts/)
  assert.match(text, /23 to 24 lanes, added vault-items/)
  assert.doesNotMatch(text, /\+1 -0$/)
})

test('a landing that regenerated nothing says nothing about regenerating', () => {
  assert.deepEqual(regeneratedNote([]), [])
})

test('the landing comment names every generator that could not run, and counts them', () => {
  const note = regenerationSkipNote([
    'surface catalogs: could not run - node_modules/.bin/tsx is missing (--write failed)',
    'lane catalogs: Cannot find package (--write failed)',
  ]).join('\n')
  assert.match(note, /2 of them could not run/)
  assert.match(note, /surface catalogs: could not run - node_modules\/\.bin\/tsx is missing/)
  assert.match(note, /lane catalogs: Cannot find package/)
  assert.match(note, /A generator that could not run is named rather than assumed/)
})

test('a landing where every generator ran says nothing about generators that did not', () => {
  assert.deepEqual(regenerationSkipNote([]), [])
})

test('a reused verdict still carries the skips the gate printed on the earlier attempt', () => {
  const note = gateSkipNote('land-ready: skipped - 5 gate(s) could not run: check:arabic: could not run')
  assert.match(note, /could not run 5 gate\(s\) could not run: check:arabic/)
  assert.doesNotMatch(note, /Every template gate/)
  assert.match(gateSkipNote(null), /Every template gate in the landing door ran on this tree/)
})

test("a file main moved is not a collision when the branch already carries main's copy", () => {
  const dir = mkdtempSync(join(tmpdir(), 'land-guard-'))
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
    git('init', '-q', '-b', 'mainline')
    writeFileSync(join(dir, 'shared.txt'), 'one\n')
    writeFileSync(join(dir, 'branch.txt'), 'b\n')
    const base = commit('base')
    // the branch changes its own file and happens to carry the same new shared.txt main writes
    git('checkout', '-q', '-b', 'feature', base)
    writeFileSync(join(dir, 'branch.txt'), 'b2\n')
    writeFileSync(join(dir, 'shared.txt'), 'two\n')
    const headSha = commit("feature: own change, and main's shared.txt")
    // main moves shared.txt from the same base: the merge base stays `base`, so main did move it
    git('checkout', '-q', 'mainline')
    writeFileSync(join(dir, 'shared.txt'), 'two\n')
    const mainSha = commit('mainline moves shared.txt')
    const { mergeBase, collisions } = staleBaseCollisions({ repo: dir, mainSha, headSha })
    assert.equal(mergeBase, base)
    // main moved the file, but the branch's copy is main's copy: landing it would not revert anything
    assert.deepEqual(
      collisions.map((c) => c.file),
      [],
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

// A `land-ready` verdict is about one tree. These are the cases that decide whether it can be reused
// when main moves: the answer is empty only when nothing main gained can change what the check says.

const INPUTS = {
  generatedPaths: [
    'apps/web/src/**/*-lanes.ts',
    'apps/web/src/ui/lane-catalogs/subsets/',
    'scripts/gate-map.json',
  ],
  generatorScripts: ['scripts/gen-surface-manifests.mjs'],
  baselines: ['scripts/i18n-keys-baseline.json'],
  gateSources: ['scripts/check-aria-labels.mjs', 'scripts/check-land-ready.mjs'],
}

test('a moved document is not a reason to re-gate', () => {
  assert.deepEqual(
    verdictReuseBlockers({
      moved: ['docs/spec-inventory.md', 'AGENTS.md'],
      prFiles: ['apps/web/x.ts'],
      ...INPUTS,
    }),
    [],
  )
})

test('a moved generated artefact is a reason, because the landing would carry the other copy', () => {
  const blockers = verdictReuseBlockers({
    moved: ['apps/web/src/ui/lane-catalogs/subsets/src-components--l2-pages-graph.ts'],
    prFiles: [],
    ...INPUTS,
  })
  assert.equal(blockers.length, 1)
  assert.equal(blockers[0].reason, 'generated artefact')
})

test('a moved baseline, gate source or generator script is a reason each', () => {
  const reasons = [
    'scripts/i18n-keys-baseline.json',
    'scripts/check-aria-labels.mjs',
    'scripts/gen-surface-manifests.mjs',
  ].map((path) => verdictReuseBlockers({ moved: [path], prFiles: [], ...INPUTS })[0].reason)
  assert.deepEqual(reasons, ['ratchet baseline', 'gate source', 'generator script'])
})

test('a moved file this pull request also edits is a reason, whatever it is', () => {
  const blockers = verdictReuseBlockers({
    moved: ['apps/web/src/server/handlers/exam-dates/_shared.ts'],
    prFiles: ['apps/web/src/server/handlers/exam-dates/_shared.ts'],
    ...INPUTS,
  })
  assert.deepEqual(blockers, [
    {
      path: 'apps/web/src/server/handlers/exam-dates/_shared.ts',
      reason: 'this pull request touches it too',
    },
  ])
})

test('the manifests and the build inputs are reasons, because a gate can read them', () => {
  for (const path of [
    'package.json',
    'pnpm-lock.yaml',
    'tsconfig.json',
    '.github/workflows/ci.yml',
  ]) {
    assert.equal(verdictReuseBlockers({ moved: [path], prFiles: [], ...INPUTS }).length, 1, path)
  }
})

test('a lint, format or test config is a build input wherever it sits', () => {
  // A change to one of these landing inside a reuse window changes what the lint, format or test
  // check would say about this tree, and none of them is a gate source, a manifest or a generated
  // artefact, so before this they were the one class of verdict input nothing blocked.
  for (const path of [
    'eslint.config.mjs',
    '.eslintrc.json',
    '.prettierrc',
    '.prettierignore',
    'vitest.config.ts',
    'vitest.e2e.config.mjs',
    'apps/web/vitest.config.ts',
    'apps/web/playwright.config.ts',
    'knip.json',
  ]) {
    assert.equal(verdictReuseBlockers({ moved: [path], prFiles: [], ...INPUTS }).length, 1, path)
  }
  // A source file whose name merely ends in one of them is not a config.
  for (const path of ['apps/web/src/lib/eslint.config.mjs.example.ts', 'docs/knip.json.md']) {
    assert.equal(verdictReuseBlockers({ moved: [path], prFiles: [], ...INPUTS }).length, 0, path)
  }
})

test('a listed path matches as a directory, a glob, or one file, and nothing else', () => {
  assert.ok(
    generatedPathMatches(
      'apps/web/src/ui/lane-catalogs/subsets/deep/file.ts',
      'apps/web/src/ui/lane-catalogs/subsets/',
    ),
  )
  assert.ok(generatedPathMatches('apps/web/src/a/b/c-lanes.ts', 'apps/web/src/**/*-lanes.ts'))
  assert.ok(generatedPathMatches('scripts/gate-map.json', 'scripts/gate-map.json'))
  assert.ok(!generatedPathMatches('scripts/gate-map.json.bak', 'scripts/gate-map.json'))
  assert.ok(!generatedPathMatches('apps/web/src/a/b/c-lanes.ts.bak', 'apps/web/src/**/*-lanes.ts'))
})

test('a moved product source file is not a reason by itself - the branch decides', () => {
  assert.deepEqual(
    verdictReuseBlockers({
      moved: ['apps/web/src/components/AppShell.tsx'],
      prFiles: ['apps/worker/x.ts'],
      ...INPUTS,
    }),
    [],
  )
})

test('empty verdict inputs throw rather than making every verdict reusable', () => {
  // The failure mode this guards: with no generated paths or no gate sources, verdictReuseBlockers
  // finds nothing to block, so every verdict looks reusable and the door stops gating in silence.
  assert.throws(
    () =>
      verdictInputsFrom({
        generated: { files: [] },
        quantities: { baselines: {} },
        gateMap: { gateSources: [] },
      }),
    /verdict inputs came back empty/,
  )
  // One empty side is enough: a gate-source list with no generated paths would still license reuse.
  assert.throws(
    () =>
      verdictInputsFrom({
        generated: { files: [{ path: 'a/', generator: 'scripts/g.mjs' }] },
        quantities: { baselines: {} },
        gateMap: { gateSources: [] },
      }),
    /verdict inputs came back empty/,
  )
})

test('the verdict inputs are read out of the three files, not written here', () => {
  const inputs = verdictInputsFrom({
    generated: { files: [{ path: 'a/', generator: 'scripts/g.mjs' }, { path: 'b.json' }] },
    quantities: { baselines: { 'scripts/x-baseline.json': { measuredBy: 'scripts/check-x.mjs' } } },
    gateMap: { gateSources: [{ path: 'scripts/check-y.mjs' }] },
  })
  assert.deepEqual(inputs.generatedPaths, ['a/', 'b.json'])
  assert.deepEqual(inputs.generatorScripts, ['scripts/g.mjs'])
  assert.deepEqual(inputs.baselines, ['scripts/x-baseline.json'])
  assert.deepEqual(inputs.gateSources.sort(), ['scripts/check-x.mjs', 'scripts/check-y.mjs'])
})

test('the attempt that pushed is the one that landed, and the loop ends there', () => {
  // The push site records its attempt and leaves the loop, so the post-loop "did not complete an
  // attempt" guard cannot fire on a landing that already reached main (#86fbf595, where both halves
  // went missing).
  const src = readFileSync(new URL('./land.mjs', import.meta.url), 'utf8')
  const push = src.indexOf('`${commit}:refs/heads/main`')
  assert.ok(push > 0, 'the push site is where this test expects it')
  const rest = src.slice(push)
  const record = rest.indexOf('landedOnAttempt = attempt')
  const leave = rest.indexOf('break')
  const caught = rest.indexOf('} catch (err) {')
  assert.ok(record > 0, 'the push site records the attempt that pushed')
  assert.ok(record < caught, 'the record is inside the attempt, before its catch')
  assert.ok(leave > 0 && leave < caught, 'the loop ends on the attempt that landed')
  assert.match(
    src,
    /if \(!landedOnAttempt\) throw new Error\('landing did not complete an attempt'\)/,
  )
})

test('a landing that reaches main returns success, and main carries the squash', async () => {
  // The success path, driven end to end through the real git operations: a bare origin, a clone, a
  // pull-request ref, and the push. The three things a test cannot run here are injected - the
  // GitHub API, land-ready, and the generator pass - and everything else is the script's own code.
  // Before this, nothing had ever driven the path that lands, which is how it reported failure after
  // a successful push (#86fbf595).
  const root = mkdtempSync(join(tmpdir(), 'land-e2e-'))
  const origin = join(root, 'origin.git')
  const work = join(root, 'work')
  const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  const identity = ['-c', `user.name=${OWNER_NAME}`, '-c', `user.email=${OWNER_EMAIL}`]

  git(['init', '--bare', '-q', origin], root)
  git(['init', '-q', '-b', 'main', work], root)
  mkdirSync(join(work, 'scripts'), { recursive: true })
  writeFileSync(
    join(work, 'scripts', 'land.mjs'),
    readFileSync(new URL('./land.mjs', import.meta.url)),
  )
  writeFileSync(join(work, 'README.md'), 'base\n')
  git([...identity, 'add', '-A'], work)
  git([...identity, 'commit', '-q', '-m', 'base'], work)
  git(['remote', 'add', 'origin', origin], work)
  git(['push', '-q', 'origin', 'main'], work)
  git(['checkout', '-q', '-b', 'feat-x'], work)
  writeFileSync(join(work, 'x.txt'), 'the change\n')
  git([...identity, 'add', '-A'], work)
  git([...identity, 'commit', '-q', '-m', 'feat(x): add x'], work)
  git(['push', '-q', 'origin', 'feat-x:refs/pull/1/head'], work)
  git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main'], work)
  const headSha = git(['rev-parse', 'feat-x'], work)

  const api = async (token, path, opts = {}) => {
    if (path.includes('/commits?per_page=100')) {
      return [{ sha: headSha, parents: [], commit: { message: 'feat(x): add x\n' } }]
    }
    if (opts.method === 'POST' || opts.method === 'PATCH') return {}
    return {
      number: 1,
      title: 'feat(x): add x',
      draft: false,
      state: 'open',
      head: { sha: headSha },
    }
  }

  const result = await land({
    number: 1,
    expectHead: headSha,
    token: 'test',
    repo: work,
    remote: 'origin',
    api,
    gate: () => {},
    regenerate: ({ tree }) => ({ tree }),
    log: (line) => process.stderr.write(`[land] ${line}\n`),
  })

  assert.equal(result.closed, true)
  assert.match(result.title, /feat\(x\): add x \(#1\)/)
  // And the push really happened: origin/main is the squashed commit, not the base.
  git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main'], work)
  assert.equal(git(['rev-parse', 'refs/remotes/origin/main'], work), result.commit)
  assert.equal(
    git(['log', '-1', '--format=%s', 'refs/remotes/origin/main'], work),
    'feat(x): add x (#1)',
  )
})

test('a lock is breakable only when it is too old or unreadable', () => {
  const now = Date.parse('2026-12-08T03:00:00Z')
  assert.equal(lockBreakReason({ date: '2026-12-08T02:50:00Z', now }), '')
  // The limit is 45 minutes because a gate pass is eleven and a legitimately held lock must not be
  // broken seconds before its own push.
  assert.equal(LOCK_MAX_AGE_MS, 45 * 60 * 1000)
  assert.match(lockBreakReason({ date: '2026-12-08T02:10:00Z', now }), /50 minutes ago/)
  assert.match(lockBreakReason({ date: '', now }), /no readable time/)
  assert.match(lockBreakReason({ date: 'not a date', now }), /no readable time/)
})

test('the lock is read from the remote, and its absence is not an error', async () => {
  const api = async (_token, path) => {
    if (path.endsWith('/git/ref/heads/landing-lock')) return { object: { sha: 'a'.repeat(40) } }
    if (path.endsWith('/git/commits/' + 'a'.repeat(40)))
      return { committer: { date: '2026-12-08T02:50:00Z' } }
    throw new Error(`GET ${path} -> 404: Not Found`)
  }
  assert.deepEqual(await readLandingLock({ api, token: 't' }), {
    sha: 'a'.repeat(40),
    date: '2026-12-08T02:50:00Z',
    message: '',
    parent: '',
  })
  const missing = async () => {
    throw new Error('GET /repos/x/git/ref/heads/landing-lock -> 404: Not Found')
  }
  assert.equal(await readLandingLock({ api: missing, token: 't' }), null)
  // A failure that is not "there is no lock" must not be read as "the lock is free".
  const broken = async () => {
    throw new Error('GET /repos/x -> 500: boom')
  }
  await assert.rejects(() => readLandingLock({ api: broken, token: 't' }), /500/)
})

test('the commit-tree mode writes the same four trailers the merge mode does', () => {
  const text = landingTrailers({ side: 'instinct', number: 7127, headSha: 'a'.repeat(40) })
  assert.equal(
    text,
    `Landed-By: Agono0\nLanded-Side: instinct\nLanded-PR: #7127\nLanded-Head: ${'a'.repeat(40)}`,
  )
  // The side is the caller's, never a default: bro's door stamps bro, and a hardcoded instinct
  // would misattribute every landing it makes.
  assert.match(
    landingTrailers({ side: 'bro', number: 1, headSha: 'b'.repeat(40) }),
    /Landed-Side: bro/,
  )
  assert.throws(
    () => landingTrailers({ side: 'someone', number: 1, headSha: 'b'.repeat(40) }),
    /instinct or bro/,
  )
})

test('a branch may carry only the four trailers the door writes', () => {
  const commit = (message) => ({ sha: 'c'.repeat(40), commit: { message } })
  assert.doesNotThrow(() =>
    assertOnlyDoorTrailers({
      commits: [
        commit(
          `a subject\n\nprose, with a colon: in it\n\nLanded-By: Agono0\nLanded-Side: instinct`,
        ),
      ],
    }),
  )
  assert.throws(
    () =>
      assertOnlyDoorTrailers({ commits: [commit('a subject\n\nSigned-off-by: someone <s@e>')] }),
    /Signed-off-by/,
  )
  // A colon in prose is not a trailer, and refusing it would refuse most real commit messages.
  assert.doesNotThrow(() =>
    assertOnlyDoorTrailers({ commits: [commit('a subject\n\nNote: this is prose')] }),
  )
})

test('a dead socket on the lock release is retried, so the lock ref does not stay behind', async () => {
  let deletes = 0
  const api = async (_token, path, init = {}) => {
    assert.equal(path.endsWith(`/git/refs/heads/landing-lock`), true)
    assert.equal(init.method, 'DELETE')
    deletes += 1
    // The first release dies on a socket the server had already closed, which is the shape that
    // killed the reads before this was fixed.
    if (deletes === 1) throw new TypeError('fetch failed')
    return {}
  }
  const log = []
  await releaseLandingLock({ api, token: 't', log: (line) => log.push(line) })
  // The release happened, on the second attempt, without anyone breaking a stale lock afterwards.
  assert.equal(deletes, 2)
  assert.match(log.join('\n'), /released landing-lock/)
})

test('a release that never connects names the DELETE, the URL and the cause', async () => {
  const api = async () => {
    const err = new TypeError('fetch failed')
    err.cause = { code: 'ECONNRESET' }
    throw err
  }
  const log = []
  await releaseLandingLock({ api, token: 't', log: (line) => log.push(line) })
  const line = log.join('\n')
  // The lock may stay behind, but the line says which call died and why, and it does not mask the
  // landing that just happened by throwing.
  assert.match(line, /could not release landing-lock/)
  assert.match(
    line,
    /DELETE \/repos\/\S+\/git\/refs\/heads\/landing-lock failed: fetch failed \(ECONNRESET\) after 3 attempts/,
  )
})

test('a merge result that touches a file the branch never did is refused, by name', () => {
  const { dir, run, commit } = tempRepo()
  try {
    writeFileSync(join(dir, 'panel.ts'), 'one\n')
    writeFileSync(join(dir, 'auth.ts'), 'export const a = 1\n')
    commit('base')
    run(['checkout', '-q', '-b', 'feature'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\n')
    commit('the branch changes the panel')
    // A tree that carries the branch's change and also an older copy of a file the branch never
    // touched: the shape a rebase or a merge strategy produces when it resolves something wrong.
    run(['checkout', '-q', '-b', 'bad-merge', 'main'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\n')
    writeFileSync(join(dir, 'auth.ts'), 'export const a = 0\n')
    commit('a merge that also reverted auth.ts')

    assert.throws(
      () =>
        assertOnlyClaimedFiles({
          repo: dir,
          mainSha: 'main',
          headSha: 'feature',
          commit: 'bad-merge',
        }),
      /the landing changes 1 file\(s\) the pull request does not: auth\.ts/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a file the landing regenerated itself is accepted, and still refused without it', () => {
  const { dir, run, commit } = tempRepo()
  try {
    writeFileSync(join(dir, 'panel.ts'), 'one\n')
    writeFileSync(join(dir, 'gate-map.json'), '{}\n')
    commit('base')
    run(['checkout', '-q', '-b', 'feature'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\n')
    commit('the branch changes the panel')
    // The landing's own regeneration writes a file the branch never touched: the shape that cost a
    // landing attempt on #8373, #8364 and #8380 before the door accepted its own output.
    run(['checkout', '-q', '-b', 'landing', 'main'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\n')
    writeFileSync(join(dir, 'gate-map.json'), '{"rows":1}\n')
    commit('a landing that regenerated the gate map')

    const claim = assertOnlyClaimedFiles({
      repo: dir,
      mainSha: 'main',
      headSha: 'feature',
      commit: 'landing',
      generated: ['gate-map.json'],
    })
    assert.deepEqual(claim.excused, ['gate-map.json'])
    assert.equal(claim.unclaimed.length, 0)
    // The pull request's own file is in the diff, so the landing carries its change and the door's
    // regeneration is the addition to it rather than the whole of it.
    assert.deepEqual(claim.claimedLanded, ['panel.ts'])
    assertLandingCarriesThePullRequest({ claim, number: 12 })

    // Without the regeneration's own report the same tree is still refused by name: the excuse is
    // the list the door wrote, not a property of the file.
    assert.throws(
      () =>
        assertOnlyClaimedFiles({
          repo: dir,
          mainSha: 'main',
          headSha: 'feature',
          commit: 'landing',
        }),
      /the landing changes 1 file\(s\) the pull request does not: gate-map\.json/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a landing whose whole diff is its own regeneration is refused, by name', () => {
  const { dir, run, commit } = tempRepo()
  try {
    writeFileSync(join(dir, 'panel.ts'), 'one\n')
    writeFileSync(join(dir, 'gate-map.json'), '{}\n')
    commit('base')
    run(['checkout', '-q', '-b', 'feature'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\n')
    commit('the branch changes the panel')
    // The merge kept none of the branch's change and the door's own regeneration is the only file in
    // the landing's diff. That tree passes the no-diff guard, so nothing else would have noticed a
    // landing that carries none of the pull request (#8402's landing, 2026-12-08).
    run(['checkout', '-q', '-b', 'landing', 'main'])
    writeFileSync(join(dir, 'gate-map.json'), '{"rows":1}\n')
    commit('a landing that regenerated the gate map and nothing else')

    const claim = assertOnlyClaimedFiles({
      repo: dir,
      mainSha: 'main',
      headSha: 'feature',
      commit: 'landing',
      generated: ['gate-map.json'],
    })
    assert.deepEqual(claim.claimedLanded, [])
    assert.deepEqual(claim.excused, ['gate-map.json'])
    assert.throws(
      () => assertLandingCarriesThePullRequest({ claim, number: 12 }),
      /refusing to land #12: the landing's whole diff is the door's own regeneration \(gate-map\.json\) and none of it is a file the pull request changes/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a merge result that only touches the branch own files passes', () => {
  const { dir, run, commit } = tempRepo()
  try {
    writeFileSync(join(dir, 'panel.ts'), 'one\n')
    commit('base')
    run(['checkout', '-q', '-b', 'feature'])
    writeFileSync(join(dir, 'panel.ts'), 'one\ntwo\n')
    commit('the branch changes the panel')

    const claim = assertOnlyClaimedFiles({
      repo: dir,
      mainSha: 'main',
      headSha: 'feature',
      commit: 'feature',
    })
    assert.equal(claim.claimed, 1)
    assert.equal(claim.landed, 1)
    assert.deepEqual(claim.unclaimed, [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
