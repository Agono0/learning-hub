/**
 * The partition runner is what every "typecheck is red/green on this box" claim rests on, so the
 * thing it must never do is let an outcome look like another one. The confusion this pins down is
 * the expensive one: a program that stops on a parse error checks nothing, yet it exits non-zero
 * with a single diagnostic and peaks lower than a program that was actually checked, so it reads
 * as the cheapest run in the table. A real tree lost a day to exactly that.
 *
 * The fixture is three files in three partitions, one per outcome that can be produced without a
 * box limit: clean, a semantic error, and a parse error. `killed` needs a program bigger than the
 * box, so it is not planted here; its classification is the same `case` arm and is covered by the
 * did-not-fit line in the script's own documentation.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const script = join(root, 'scripts', 'project-partition-tsc.sh')
const project = join(root, 'scripts', 'fixtures', 'partition-tsc')

const run = () =>
  spawnSync(
    'bash',
    [script, project, 'clean=clean\\.ts$', 'typed=typed\\.ts$', 'syntax=syntax\\.ts$'],
    { cwd: root, encoding: 'utf8' },
  )

test('the three outcomes are named apart, and none of them is reported as another', () => {
  const result = run()
  const out = result.stdout + result.stderr

  // A parse error and a type error both fail the run, so the exit alone cannot tell them apart.
  assert.equal(result.status, 1, out)

  assert.match(out, /partition=clean .*outcome=completed/, out)
  assert.match(out, /partition=typed .*outcome=diagnostic-failure own=1 other=0/, out)
  assert.match(out, /partition=syntax .*outcome=syntax-aborted/, out)

  // The aborted program must say it checked nothing, in words, rather than print error_lines=1 and
  // leave the reader to infer it.
  assert.match(
    out,
    /syntax-aborted: \d+ parse error\(s\) stopped this program before it checked anything/,
    out,
  )
  assert.doesNotMatch(
    out.split('--- syntax diagnostics ---')[1] ?? '',
    /error_lines=/,
    `the aborted partition reported error_lines, which is the reading that made it look checked:\n${out}`,
  )

  // And the union line counts them apart, so a summary can never add them up as one number.
  assert.match(
    out,
    /union: .*completed=1 .*diagnostic_failure=1 .*syntax_aborted=1 .*did_not_fit=0/,
    out,
  )
  assert.match(out, /union: 1 partition\(s\) stopped at a parse error/, out)
})

test('a clean partition reports completed, and a short union is its own exit, not a pass', () => {
  // One pattern against a three-file project covers one file, so the union is short by design and
  // exits 3. The point of this case is that "clean" and "covered everything" are different claims.
  const result = spawnSync('bash', [script, project, 'clean=clean\\.ts$'], {
    cwd: root,
    encoding: 'utf8',
  })
  const out = result.stdout + result.stderr
  assert.equal(result.status, 3, out)
  assert.match(out, /partition=clean .*outcome=completed/, out)
  assert.match(out, /union: .*completed=1 .*syntax_aborted=0 .*did_not_fit=0/, out)
  assert.match(out, /project files no partition covered:/, out)
})

test('a killed partition is named killed, with did-not-fit, and no file is counted as checked', () => {
  // A stand-in compiler that exits 137, so the killed arm is tested without starving the box. The
  // point is the reporting: a killed partition must not look like a clean one, and its files must
  // not land in files_checked.
  const result = spawnSync('bash', [script, project, 'clean=clean\\.ts$'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PARTITION_TSC_BIN: join(project, 'fake-tsc.sh') },
  })
  const out = result.stdout + result.stderr
  assert.equal(result.status, 4, out)
  assert.match(out, /partition=clean .*outcome=killed/, out)
  assert.match(
    out,
    /did-not-fit: killed before it checked anything \(\d+ files unread, peak \d+MB\)/,
    out,
  )
  assert.match(out, /union: .*completed=0 .*did_not_fit=1 .*files_checked=0 of/, out)
  assert.match(out, /union: 1 of 1 partition\(s\) were killed before they checked anything/, out)
})

test('the generated partition config is written outside the package, so a killed run leaves nothing to commit', () => {
  // #5019: the config used to be "$dir/tsconfig.gate-<name>-<epoch>.json", removed at the end of the
  // partition - so a run killed before that line left a committable file inside packages/db or
  // apps/web, and one was committed. The assertion is on the path the compiler is handed, not on a
  // cleanup afterwards, because the cleanup is exactly what does not run in the case that matters.
  const probeDir = mkdtempSync(join(tmpdir(), 'partition-tsc-probe-'))
  const probe = join(probeDir, 'probe-tsc.sh')
  const recorded = join(probeDir, 'recorded-cfg')
  writeFileSync(
    probe,
    `#!/bin/bash
# A stand-in compiler that records the partition config it is handed. It writes beside itself:
# the runner starts it with a narrowed environment, so a path passed in from the test would not
# arrive.
case " $* " in
  *" --showConfig "*) printf '{"files":["%s/clean.ts","%s/typed.ts"]}\\n' "$PWD" "$PWD"; exit 0 ;;
esac
prev=""
for a in "$@"; do
  if [ "$prev" = "-p" ]; then printf '%s\\n' "$a" > "$(dirname "$0")/recorded-cfg"; fi
  prev="$a"
done
exit 1
`,
    { mode: 0o755 },
  )

  const result = spawnSync('bash', [script, project, 'clean=clean\\.ts$'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PARTITION_TSC_BIN: probe },
  })
  const out = result.stdout + result.stderr
  const cfg = readFileSync(recorded, 'utf8').trim()
  assert.ok(cfg.endsWith('.json'), `the compiler was handed no partition config:\n${out}`)
  assert.ok(
    !cfg.startsWith(`${project}/`),
    `the partition config was written inside the package (${cfg}), so a run killed before the end of the partition leaves it to be committed`,
  )
})

test('a compiler that refuses --singleThreaded is asked first, and the flag is dropped', () => {
  // The flag was added because one native binary accepts it and every native label then got it by
  // analogy. A build that does not accept it answers `error TS5023` to every partition, compiles
  // nothing, and the run covers zero files while each cell prints a diagnostic. The probe has to
  // ask the binary rather than read the version string, and the proof is that the flag never
  // reaches a partition.
  const dir = mkdtempSync(join(tmpdir(), 'partition-tsc-probe-flag-'))
  const stub = join(dir, 'rejecting-tsc.sh')
  const sawFlag = join(dir, 'saw-flag')
  writeFileSync(
    stub,
    `#!/bin/bash
case " $* " in
  *" --showConfig "*) printf '{"compilerOptions":{},"files":["%s/clean.ts","%s/typed.ts","%s/syntax.ts"]}\\n' "$PWD" "$PWD" "$PWD"; exit 0 ;;
esac
case " $* " in
  *" -p "*)
    case " $* " in
      *" --singleThreaded "*) printf 'reached\\n' > "$(dirname "$0")/saw-flag"; printf "error TS5023: Unknown compiler option '--singleThreaded'.\\n"; exit 1 ;;
    esac
    exit 0 ;;
esac
case " $* " in
  *" --version "*) printf "error TS5023: Unknown compiler option '--singleThreaded'.\\n"; exit 1 ;;
esac
exit 0
`,
    { mode: 0o755 },
  )

  const result = spawnSync('bash', [script, project, 'clean=clean\\.ts$'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PARTITION_TSC_BIN: stub },
  })
  const out = result.stdout + result.stderr
  assert.match(out, /single_threaded=off\(unsupported\)/, out)
  assert.match(out, /partition=clean .*outcome=completed/, out)
  assert.ok(
    !existsSync(sawFlag),
    `--singleThreaded reached a partition even though the compiler rejects it, which is the whole defect:\n${out}`,
  )
})

test('a partition that only ever saw a configuration error is reported as not checked, not as red', () => {
  // TS5xxx is the compiler refusing an option or a config key. No file was opened, so the partition
  // is neither clean nor a type failure, and it must not be counted as either: `files_checked` has
  // to stay 0 and the run has to say so in words. This is the shape that made a whole project read
  // as checked while nothing was compiled.
  const dir = mkdtempSync(join(tmpdir(), 'partition-tsc-config-'))
  const stub = join(dir, 'config-tsc.sh')
  writeFileSync(
    stub,
    `#!/bin/bash
case " $* " in
  *" --showConfig "*) printf '{"compilerOptions":{},"files":["%s/clean.ts","%s/typed.ts","%s/syntax.ts"]}\\n' "$PWD" "$PWD" "$PWD"; exit 0 ;;
esac
printf "error TS5023: Unknown compiler option '--singleThreaded'.\\n"
exit 1
`,
    { mode: 0o755 },
  )

  const result = spawnSync('bash', [script, project, 'clean=clean\\.ts$'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PARTITION_TSC_BIN: stub },
  })
  const out = result.stdout + result.stderr
  assert.equal(result.status, 5, out)
  assert.match(out, /partition=clean .*outcome=config-aborted/, out)
  assert.match(
    out,
    /not-checked: the compiler refused its configuration \(\d+ TS5xxx diagnostic\(s\)\) and opened no file/,
    out,
  )
  assert.match(out, /union: .*config_aborted=1 .*files_checked=0 of 3/, out)
  assert.match(
    out,
    /never compiled anything because the compiler refused its own configuration/,
    out,
  )
})

test('a partition that failed only on files it did not list is named apart, and the file is printed', () => {
  // #6257: a `mine=` partition's exit code is about the whole program closure, so one broken file
  // anywhere in it turns the partition red and the name reads as the caller's failure. The path in
  // the diagnostic is the one-step way to tell, so the script counts it: `own=` against the files
  // the partition listed, `other=` against everything else. A partition whose diagnostics are all
  // `other` is named `elsewhere-failure`, and the file is printed, so a reader gets the file that
  // does not compile instead of an exit code that looks like their own change.
  const dir = mkdtempSync(join(tmpdir(), 'partition-tsc-elsewhere-'))
  const stub = join(dir, 'elsewhere-tsc.sh')
  writeFileSync(
    stub,
    `#!/bin/bash
# A stand-in compiler that reports one diagnostic, in a file the partition did not list: the
# closure, not the partition, is what failed.
case " $* " in
  *" --showConfig "*) printf '{"compilerOptions":{},"files":["%s/clean.ts","%s/typed.ts","%s/syntax.ts"]}\\n' "$PWD" "$PWD" "$PWD"; exit 0 ;;
esac
printf '%s/typed.ts(1,1): error TS2322: Type string is not assignable to type number.\\n' "$PWD"
exit 1
`,
    { mode: 0o755 },
  )

  const result = spawnSync('bash', [script, project, 'clean=clean\\.ts$'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PARTITION_TSC_BIN: stub },
  })
  const out = result.stdout + result.stderr
  // Still exit 1: the program was not checked, so the run is not green. What changes is the name.
  assert.equal(result.status, 1, out)
  assert.match(out, /partition=clean .*outcome=elsewhere-failure own=0 other=1/, out)
  assert.match(
    out,
    /not-yours: all 1 diagnostic\(s\) name files outside this partition's 1 file\(s\)/,
    out,
  )
  assert.match(out, /elsewhere \(files this partition did not list\):\n\S*typed\.ts/, out)
  assert.match(out, /union: .*elsewhere_failure=1/, out)
  assert.match(out, /union: 1 partition\(s\) failed only on files outside themselves/, out)
})
