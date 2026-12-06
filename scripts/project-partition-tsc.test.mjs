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
  assert.match(out, /partition=typed .*outcome=diagnostic-failure/, out)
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
