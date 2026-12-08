/**
 * The decisions behind `scripts/verify-changed.mjs`, kept out of the process work so they can be
 * tested without a compiler, a test runner or a 2 GB box.
 *
 * Everything here is pure: given the files a branch changed, it says which workspace each belongs
 * to, which partition to hand `scripts/project-partition-tsc.sh`, which test files cover them, and
 * what a line of that script's output means. The CLI only spawns things and prints.
 *
 * The rules that matter, and where each comes from:
 *
 * - A dotfile is not a gate input. `packages/core/tests/.translator-shape.ts` is on main and fails
 *   on purpose; the partition script never sees it because it builds from the project's resolved
 *   list, but a changed-file gate that names files explicitly does compile it and exits 1 on the
 *   line the file intends. That exit is the file's assertion, not the branch's state.
 * - A partition is a directory when the directory is small, one file when it is not. The partition
 *   script's own measurements say a 854-file directory partition of `apps/web` still peaks at
 *   1794 MB and dies, while a component-sized closure of about 2500 files fits at about 1600 MB.
 *   So grouping is a cost heuristic, not a correctness claim: the peak RSS column is what tells the
 *   truth about any given partition.
 * - A kill is `did-not-fit`, never red and never green. 137 is the kernel, 134 is V8's heap, 135 is
 *   SIGBUS (the web vitest suite dies that way on this box). A box limit is not a code failure, and
 *   a false green is the exact failure this tool exists to prevent.
 * - The partition script exits 1 on a partial run by design: its union line reports the project
 *   files no partition covered, and a changed-file run never covers the project. So the exit code
 *   alone must never be read as the verdict; the per-partition `exit=` lines are the verdict.
 */

/** Files a gate can say something about. Everything else is skipped with a reason. */
export const GATE_EXTENSION = /\.(?:[cm]?[jt]sx?)$/

/** A test file, by the convention the repo uses in every workspace. */
export const TEST_FILE = /\.test\.(?:[cm]?[jt]sx?)$/

/** Signal exits that mean the box, not the code. */
export const KILLED_BY_BOX = new Map([
  [137, 'kernel kill (SIGKILL): the run did not fit in the memory this box has'],
  [134, 'V8 heap OOM (SIGABRT): the program did not fit the heap it was given'],
  [135, 'SIGBUS: the process died on a bus error, which is how a starved allocation surfaces here'],
])

/** `timeout(1)` uses 124 when it kills the child. A run that never finished is not a pass either. */
export const TIMED_OUT = 124

/**
 * Is this changed file something the gate should look at?
 *
 * Deleted files are dropped by the caller (they are in the diff but not in the tree). A dotfile in
 * any path segment is dropped here, for the reason in the header.
 */
export function isGateInput(file) {
  if (!file || typeof file !== 'string') return false
  if (!GATE_EXTENSION.test(file)) return false
  const segments = file.split('/')
  if (segments.some((segment) => segment.startsWith('.'))) return false
  if (segments.includes('node_modules')) return false
  return true
}

/** Why a changed file was left out, in words the table can print. */
export function skipReason(file) {
  if (file.split('/').some((segment) => segment.startsWith('.'))) return 'dotfile'
  if (file.split('/').includes('node_modules')) return 'installed dependency'
  if (!GATE_EXTENSION.test(file)) return 'not a TypeScript or JavaScript file'
  return ''
}

/**
 * The workspace a file belongs to: the nearest ancestor directory that carries a `package.json`.
 *
 * `workspaces` is what `readWorkspaces()` in `scripts/ci-changes.mjs` returns. A file outside every
 * workspace (a root script, a config) belongs to no partition, and the caller runs the root's own
 * `tsc` for it or says it was not covered.
 */
export function workspaceFor(file, workspaces) {
  let best = null
  for (const workspace of workspaces) {
    const prefix = `${workspace.dir}/`
    if (file === workspace.dir || file.startsWith(prefix)) {
      if (!best || workspace.dir.length > best.dir.length) best = workspace
    }
  }
  return best
}

/** Escape a path so `grep -E` in the partition script matches it literally. */
export function escapeForGrep(path) {
  return path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** The directory a partition groups on: the file's own directory, or the workspace root. */
export function partitionDirFor(file, workspace) {
  const slash = file.lastIndexOf('/')
  const dir = slash === -1 ? '' : file.slice(0, slash)
  if (!dir || dir === workspace.dir) return workspace.dir
  return dir
}

/** A partition name that is stable across runs and readable in a table. */
/**
 * The partition script takes `name=pattern`. The name becomes part of a file path, so it may not
 * carry a slash or a colon: `core:src/capture` made the script write to a directory that does not
 * exist, compile nothing, and print a partition line with no `exit=` in it.
 *
 * `runId` makes the name, and so the script's log file, unique to one run: two runs of one partition
 * at the same time would otherwise write the same /tmp log and read each other's errors.
 */
export function partitionSpec(partition, runId = '') {
  const name = partition.name.replace(/[^A-Za-z0-9._-]+/g, '_') + (runId ? `-${runId}` : '')
  return `${name}=${partition.pattern}`
}

/** The `include` globs a vitest config names, read as text. Empty when it names none. */
export function vitestIncludes(configText) {
  const match = /\binclude\s*:\s*\[([^\]]*)\]/.exec(configText ?? '')
  if (!match) return []
  return [...match[1].matchAll(/['"`]([^'"`]+)['"`]/g)].map((m) => m[1])
}

/** Does a path, relative to the workspace, match one of the runner's include globs? */
export function matchesInclude(relativePath, globs) {
  return globs.some((glob) => {
    const source = glob
      .replace(/[.+^${}()|\\]/g, '\\$&')
      .replace(/\*\*\//g, '\u0000')
      .replace(/\*/g, '[^/]*')
      .replace(/\u0000/g, '(?:.*/)?')
    return new RegExp(`^${source}$`).test(relativePath)
  })
}

/**
 * The compiler's own error lines out of a partition log. The script prints only the last 15 lines
 * of that log as diagnostics, and with --listFiles those are file names, so a type error was found
 * and then hidden. Empty when the log has none.
 */
export function errorLinesFrom(text, max = 20) {
  return String(text ?? '')
    .split('\n')
    .filter((line) => /\berror TS\d+:/.test(line))
    .slice(0, max)
}

export function partitionName(workspace, dir) {
  const short = workspace.name.replace('@learning-hub/', '')
  const inside = dir === workspace.dir ? '.' : dir.slice(workspace.dir.length + 1)
  return `${short}:${inside}`
}

/**
 * Group changed files into partitions.
 *
 * `countFilesUnder(dir)` counts the source files a directory holds on disk. It is passed in because
 * counting needs the filesystem and this module does not. When a directory holds more files than
 * `maxGroupFiles`, every file in it becomes its own partition: that is the case the partition
 * script measured dying, and one file per partition is what fits.
 */
export function planPartitions(
  gatedFiles,
  workspaces,
  { maxGroupFiles = 24, countFilesUnder = () => 0 } = {},
) {
  const byDir = new Map()
  const unowned = []
  for (const file of gatedFiles) {
    const workspace = workspaceFor(file, workspaces)
    if (!workspace) {
      unowned.push(file)
      continue
    }
    const dir = partitionDirFor(file, workspace)
    const key = `${workspace.dir}\u0000${dir}`
    if (!byDir.has(key)) byDir.set(key, { workspace, dir, files: [] })
    byDir.get(key).files.push(file)
  }

  const partitions = []
  for (const group of byDir.values()) {
    const tooBig = group.files.length > 1 && countFilesUnder(group.dir) > maxGroupFiles
    if (!tooBig) {
      partitions.push({
        name: partitionName(group.workspace, group.dir),
        workspace: group.workspace,
        dir: group.dir,
        files: [...group.files].sort(),
        pattern: escapeForGrep(`${group.dir}/`),
        grouped: group.files.length > 1,
      })
      continue
    }
    for (const file of [...group.files].sort()) {
      partitions.push({
        name:
          partitionName(group.workspace, group.dir) + '/' + file.slice(file.lastIndexOf('/') + 1),
        workspace: group.workspace,
        dir: group.dir,
        files: [file],
        pattern: escapeForGrep(file),
        grouped: false,
      })
    }
  }
  partitions.sort((a, b) => a.name.localeCompare(b.name))
  return { partitions, unowned }
}

/**
 * Resolve an import specifier to a repository-relative path, or `null`.
 *
 * Three forms appear in this repo and each is a plain string operation:
 *   `./x`, `../x`            relative to the importing file
 *   `@learning-hub/<pkg>/x`  the package's directory plus the subpath
 *   `@/x`                    the web app's `src`, from `apps/web/tsconfig.json` `paths`
 *
 * Resolution stops at the file: the caller compares against the files a branch changed, and every
 * changed file is a real path. No extension probing beyond `.ts`, `.tsx`, `/index.ts` and
 * `/index.tsx`, which is what the repo's configs allow.
 */
export function resolveSpecifier(spec, fromFile, { workspaces = [], aliases = {} } = {}) {
  if (!spec || typeof spec !== 'string') return null
  const candidates = []
  if (spec.startsWith('.')) {
    const base = fromFile.slice(0, fromFile.lastIndexOf('/'))
    candidates.push(joinPath(base, spec))
  } else {
    const aliasTarget = Object.entries(aliases).find(([prefix]) => {
      const withSlash = prefix.endsWith('/') ? prefix : `${prefix}/`
      return spec === prefix.replace(/\/$/, '') || spec.startsWith(withSlash)
    })
    if (aliasTarget) {
      const [prefix, target] = aliasTarget
      const rest = spec.slice(prefix.length).replace(/^\//, '')
      candidates.push(joinPath(target, rest))
    }
    const workspace = workspaces.find(
      (candidate) => spec === candidate.name || spec.startsWith(`${candidate.name}/`),
    )
    if (workspace) {
      const rest = spec === workspace.name ? '' : spec.slice(workspace.name.length + 1)
      candidates.push(joinPath(workspace.dir, rest))
    }
  }
  for (const candidate of candidates) {
    if (!candidate) continue
    // A specifier that already names a file keeps its extension; one that names a module gets the
    // extensions this repo's configs allow, in the order a bundler would try them. Returning the
    // extensionless form first would never equal a changed file, which always has an extension.
    if (/\.[A-Za-z0-9]+$/.test(spec)) return candidate
    for (const suffix of ['.ts', '.tsx', '/index.ts', '/index.tsx']) {
      const path = `${candidate}${suffix}`
      if (!path.includes('/../')) return path
    }
  }
  return candidates[0] ?? null
}

/** Join two path fragments and collapse `./` and `../`, without touching the filesystem. */
export function joinPath(base, rest) {
  const parts = `${base}/${rest}`.split('/')
  const out = []
  for (const part of parts) {
    if (part === '' || part === '.') continue
    if (part === '..') {
      out.pop()
      continue
    }
    out.push(part)
  }
  return out.join('/')
}

/** Every specifier a file imports, by the four forms the repo uses. */
export function importedSpecifiers(text) {
  const found = new Set()
  const patterns = [
    /\bfrom\s+['"]([^'"]+)['"]/g,
    /\bimport\s+['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ]
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      if (match[1]) found.add(match[1])
    }
  }
  return [...found]
}

/**
 * The test files that cover a changed file.
 *
 * Two ways a test covers a module, and both are used because either alone misses real cases:
 *   - it imports the module (resolved through the same three specifier forms the source uses)
 *   - its name carries the module's name, which is how the repo names a component's render test
 *     (`spec-registry-view.test.tsx` covers `spec-registry-view.tsx`) and how a fixture test is
 *     named after the module it exercises
 *
 * `testIndex` is `[{ file, imports }]`, built once by the caller. A changed test file covers itself.
 */
/**
 * Stems too common to identify a module. A test named `index-…` says nothing about which `index.ts`
 * it exercises, and matching on it would run a workspace's whole suite for a one-line change.
 */
export const GENERIC_STEMS = new Set([
  'index',
  'types',
  'utils',
  'util',
  'constants',
  'config',
  'main',
  'mod',
  'helpers',
  'common',
  'page',
  'layout',
  'route',
  'routes',
  'view',
  'panel',
  'api',
  'app',
  'service',
  'repo',
  'store',
  'actions',
  'loader',
  'hooks',
  'schema',
])

export function testsForFile(file, testIndex, context = {}) {
  const stem = file.slice(file.lastIndexOf('/') + 1).replace(GATE_EXTENSION, '')
  const fileWorkspace = workspaceFor(file, context.workspaces ?? [])
  const sameWorkspace = (test) =>
    !fileWorkspace || !test.workspace || test.workspace === fileWorkspace.name
  const covering = []
  for (const test of testIndex) {
    if (test.file === file) {
      covering.push(test.file)
      continue
    }
    // A name match has to be the whole stem or a hyphenated extension of it. `includes` matched
    // every test with `page` anywhere in its name for a changed `page.tsx`, which is a workspace's
    // whole suite for a one-line change; the hyphen rule keeps `transport.ts` ->
    // `transport-retry.test.ts` and drops `page.tsx` -> `pages-backup-plan.test.ts`.
    const testStem = test.file.slice(test.file.lastIndexOf('/') + 1).replace(TEST_FILE, '')
    if (
      stem.length >= 4 &&
      !GENERIC_STEMS.has(stem) &&
      sameWorkspace(test) &&
      (testStem === stem || testStem.startsWith(`${stem}-`) || testStem.endsWith(`-${stem}`))
    ) {
      covering.push(test.file)
      continue
    }
    for (const spec of test.imports) {
      if (resolveSpecifier(spec, test.file, context) === file) {
        covering.push(test.file)
        break
      }
    }
  }
  return [...new Set(covering)].sort()
}

/**
 * One `partition=` line from `scripts/project-partition-tsc.sh`.
 *
 * Shapes it prints, all of them recorded from real runs on a 1993 MiB box:
 *   partition=core/src files=1489 program=2911 tsc_exit=137 wall=16.0s peakRSS=1689MB (kernel kill: ...)
 *   partition=web:src/components files=1 program=2911 tsc_exit=0 wall=12.3s peakRSS=1493MB
 *   partition=x files=0 MATCHED-NOTHING pattern=...
 *
 * `tsc_exit` is the compiler's own code for that one partition. It is not the run's verdict: the
 * script exits 3 when the partitions did not cover the project, and its `verdict:` line is the one
 * to quote for "what did this check". `exit=` is still read, because logs from before the rename
 * are in the record and a parser that stopped reading them would lose runs rather than misread them.
 */
export function parsePartitionLine(line) {
  const trimmed = line.trim()
  if (!trimmed.startsWith('partition=')) return null
  if (trimmed.includes('MATCHED-NOTHING')) {
    const name = trimmed.slice('partition='.length).split(' ')[0]
    return {
      name,
      matchedNothing: true,
      exit: null,
      files: 0,
      program: 0,
      wall: 0,
      peakRssMb: 0,
      note: 'matched nothing',
    }
  }
  const field = (key) => {
    const match = trimmed.match(new RegExp(`${key}=([^\\s]+)`))
    return match ? match[1] : ''
  }
  const number = (key) => {
    const value = field(key).replace(/[^0-9.]/g, '')
    return value ? Number(value) : 0
  }
  const noteMatch = trimmed.match(/\(([^)]*)\)\s*$/)
  return {
    name: field('partition'),
    matchedNothing: false,
    files: number('files'),
    program: number('program'),
    exit:
      field('tsc_exit') !== '' ? number('tsc_exit') : field('exit') === '' ? null : number('exit'),
    wall: number('wall'),
    peakRssMb: number('peakRSS'),
    note: noteMatch ? noteMatch[1] : '',
  }
}

/** The `union:` line, which says what the run did and did not cover. */
export function parseUnionLine(line) {
  const trimmed = (line ?? '').trim()
  if (!trimmed.startsWith('union:')) return null
  const field = (key) => {
    const match = trimmed.match(new RegExp(`${key}=([^\\s]+)`))
    return match ? match[1] : ''
  }
  const number = (key) => {
    const value = field(key).replace(/[^0-9]/g, '')
    return value ? Number(value) : 0
  }
  // A value with spaces in it: `compiler=native(Version 7.0.2)`. Splitting on whitespace cut it at
  // the space and printed "compiler native(Version", so the gate named half a compiler. Take
  // everything up to the next `key=` field instead.
  const text = (key) => {
    const match = trimmed.match(new RegExp(`${key}=(.+?)(?=\\s+[a-z_]+=|$)`))
    return match ? match[1] : ''
  }
  return {
    partitionsSum: number('partitions_sum'),
    distinct: number('distinct'),
    project: number('project'),
    missing: number('missing'),
    duplicates: number('duplicate_files'),
    maxPeakMb: number('max_peak'),
    compiler: text('compiler'),
    heap: field('heap'),
    boxRam: field('box_ram'),
  }
}

/** Everything the partition script printed, in the order it printed it. */
export function parseTscReport(stdout) {
  const partitions = []
  let union = null
  const diagnostics = new Map()
  let current = null
  for (const line of String(stdout).split('\n')) {
    const partition = parsePartitionLine(line)
    if (partition) {
      partitions.push(partition)
      current = partition.name
      continue
    }
    if (line.includes('--- ') && line.includes(' diagnostics')) {
      const match = line.match(/---\s+(\S+)\s+diagnostics/)
      current = match ? match[1] : current
      if (current && !diagnostics.has(current)) diagnostics.set(current, [])
      continue
    }
    const unionLine = parseUnionLine(line)
    if (unionLine) {
      union = unionLine
      continue
    }
    if (current && diagnostics.has(current)) diagnostics.get(current).push(line)
  }
  for (const partition of partitions) {
    partition.diagnostics = diagnostics.get(partition.name) ?? []
  }
  return { partitions, union }
}

/**
 * The verdict for one partition run.
 *
 * `did-not-fit` and `timed-out` are separate from `fail` because they are not statements about the
 * branch: the first says the box could not hold the run, the second says the run never finished.
 * Neither may ever be printed or coloured as a pass.
 */
export function verdictFor(exit) {
  if (exit === 0) return 'pass'
  if (KILLED_BY_BOX.has(exit)) return 'did-not-fit'
  if (exit === TIMED_OUT) return 'timed-out'
  return 'fail'
}

/** The sentence that goes with a verdict, in the words the table prints. */
export function verdictNote(exit, parsedNote = '') {
  if (exit === 0) return ''
  if (KILLED_BY_BOX.has(exit)) return KILLED_BY_BOX.get(exit)
  if (exit === TIMED_OUT) return 'timed out before it finished'
  return parsedNote || `exited ${exit}`
}

/** Does a set of rows contain a verdict that must not read as green? */
export const UNVERIFIED_VERDICTS = ['did-not-fit', 'timed-out', 'not-run']

export function summarise(rows) {
  const failed = rows.filter((row) => row.verdict === 'fail')
  const unverified = rows.filter((row) => UNVERIFIED_VERDICTS.includes(row.verdict))
  const verdict = failed.length ? 'fail' : unverified.length ? 'did-not-fit' : 'pass'
  return {
    verdict,
    passed: rows.filter((row) => row.verdict === 'pass').length,
    failed: failed.length,
    unverified: unverified.length,
    rows: rows.length,
    // A did-not-fit is never a pass: the command exits 2 so a script that only checks for zero
    // cannot read it as one, and the report carries `verified: false` for the panel.
    exitCode: verdict === 'fail' ? 1 : verdict === 'did-not-fit' ? 2 : 0,
    verified: verdict === 'pass',
  }
}

/** Pad or cut a cell so the table stays readable when a path is longer than its column. */
export function cell(value, width, { from = 'start' } = {}) {
  const text = String(value ?? '')
  if (text.length > width) {
    return from === 'end' ? `…${text.slice(-(width - 1))}` : `${text.slice(0, width - 1)}…`
  }
  return text.padEnd(width)
}

/**
 * The one table the command prints: file, partition, exit, peak RSS, verdict.
 *
 * Paths are cut from the left, because the tail of a path says which file it is and the head says
 * which workspace, and the workspace has its own column.
 */
export function formatTable(rows, { width = 120 } = {}) {
  if (!rows.length) return 'nothing to verify: no changed file is a gate input\n'
  const columns = [
    {
      key: 'file',
      header: 'file',
      width: Math.max(24, Math.min(56, Math.floor(width * 0.42))),
      from: 'end',
    },
    { key: 'package', header: 'package', width: 18 },
    {
      key: 'partition',
      header: 'partition',
      width: Math.max(16, Math.min(34, Math.floor(width * 0.26))),
      from: 'end',
    },
    { key: 'exit', header: 'exit', width: 5, align: 'end' },
    { key: 'peak', header: 'peak', width: 9, align: 'end' },
    { key: 'verdict', header: 'verdict', width: 12 },
  ]
  const line = (cells) =>
    cells
      .map(({ value, width: w, align }) =>
        align === 'end' ? String(value ?? '').padStart(w) : cell(value, w, { from: 'start' }),
      )
      .join('  ')
  const out = []
  out.push(line(columns.map((column) => ({ value: column.header, width: column.width }))))
  out.push(
    line(columns.map((column) => ({ value: '-'.repeat(column.width), width: column.width }))),
  )
  for (const row of rows) {
    out.push(
      line([
        { value: cell(row.file, columns[0].width, { from: 'end' }), width: columns[0].width },
        { value: cell(row.package, columns[1].width), width: columns[1].width },
        { value: cell(row.partition, columns[2].width, { from: 'end' }), width: columns[2].width },
        { value: row.exit === null ? '-' : row.exit, width: columns[3].width, align: 'end' },
        {
          value: row.peakRssMb ? `${row.peakRssMb}MB` : '-',
          width: columns[4].width,
          align: 'end',
        },
        { value: row.verdict, width: columns[5].width },
      ]),
    )
  }
  return `${out.join('\n')}\n`
}

/** The report the panel renders. `verified` is the field a screen must read before saying green. */
export function buildReport({ base, head, changed, rows, skipped, union, tests, generatedAt }) {
  const summary = summarise([...rows, ...(tests?.rows ?? [])])
  return {
    schema: 'verify-changed/1',
    generatedAt,
    base,
    head,
    changed,
    skipped,
    rows,
    tests: tests ?? { rows: [], skipped: [], notRun: [] },
    union,
    summary,
    limits: [
      'Partitions are separate programs, so a duplicate identifier or global declaration merging across two partitions is invisible here.',
      'A did-not-fit row is not a pass: the run did not finish, so nothing about those files is known.',
      'A partial run never covers the project: the union line reports the files no partition covered, by design.',
    ],
  }
}
