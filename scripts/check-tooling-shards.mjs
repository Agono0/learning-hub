#!/usr/bin/env node
/**
 * `check:tooling` in shards, so one call can finish inside a 120s cap (issue #5012).
 *
 * `npm run check:tooling` is one `node --test` over ~64 files. On a one-CPU box that is about two
 * minutes of wall time, which is longer than a single tool call is allowed to run, so every lane
 * that has written "check:tooling passes" either ran a subset or was wrong about the scope. The
 * exit codes of a sequential split are ANDable - nothing in the runner depends on all the files
 * sharing one process - so the same files run in shards, in order, and the verdict is the
 * conjunction of the shards'.
 *
 *   node scripts/check-tooling-shards.mjs                 # every shard, one verdict line
 *   node scripts/check-tooling-shards.mjs --shards 4      # more shards, same files
 *   node scripts/check-tooling-shards.mjs --shard 2/4     # one shard, for a call that is capped
 *   node scripts/check-tooling-shards.mjs --list          # the files and the shard each is in
 *
 * The file list is read out of package.json rather than copied, so this cannot drift from the npm
 * script it shards. A file added there is in a shard on the next run; a file removed there is not.
 * Shards are contiguous slices of the same sorted list, so a shard number means the same files on
 * every machine.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

/** The `node --test` file list behind check:tooling, in package.json's order. */
export function toolingFiles(scripts) {
  const command = scripts['check:tooling'] ?? ''
  const match = /node\s+--test\s+(.+)$/.exec(command)
  if (!match) throw new Error('package.json check:tooling is not a `node --test <files>` command')
  return match[1].trim().split(/\s+/).filter(Boolean)
}

/** Contiguous slices of one list: `shardOf(files, 2, 4)` is shard 2 of 4. */
export function shardOf(files, index, count) {
  if (
    !Number.isInteger(index) ||
    !Number.isInteger(count) ||
    count < 1 ||
    index < 1 ||
    index > count
  ) {
    throw new Error(`shard ${index}/${count} is not a shard of ${count}`)
  }
  const size = Math.ceil(files.length / count)
  return files.slice((index - 1) * size, index * size)
}

function main(argv) {
  const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts
  const files = toolingFiles(scripts)
  const one = argv.indexOf('--shard')
  const countFlag = argv.indexOf('--shards')
  const shardArg = one === -1 ? null : argv[one + 1]
  const [, shardCount] = shardArg ? shardArg.split('/').map(Number) : []
  const count = countFlag !== -1 ? Number(argv[countFlag + 1]) : shardCount || 2
  if (argv.includes('--list')) {
    for (let index = 1; index <= count; index += 1) {
      for (const file of shardOf(files, index, count)) console.log(`${index}/${count}  ${file}`)
    }
    return 0
  }
  const indexes =
    one === -1 ? [...Array(count).keys()].map((i) => i + 1) : [Number(shardArg.split('/')[0])]
  let failed = 0
  const results = []
  for (const index of indexes) {
    const slice = shardOf(files, index, count)
    const run = spawnSync(process.execPath, ['--test', ...slice], { cwd: root, stdio: 'inherit' })
    const code = run.status ?? 2
    results.push(`shard ${index}/${count}: ${slice.length} file(s), exit ${code}`)
    if (code !== 0) failed += 1
  }
  console.log(`check:tooling: ${files.length} file(s) in ${count} shard(s) - ${results.join('; ')}`)
  console.log(
    failed === 0
      ? 'check:tooling: ok (every shard exited 0)'
      : `check:tooling: ${failed} of ${indexes.length} shard(s) red; the suite verdict is red`,
  )
  return failed === 0 ? 0 : 1
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`)
  process.exitCode = main(process.argv.slice(2))
