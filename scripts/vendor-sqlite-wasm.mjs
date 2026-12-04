#!/usr/bin/env node
/**
 * Copy the sqlite-wasm browser build into apps/web/public for the Tauri target.
 * Output is generated under the gitignored public/vendor directory.
 */
import { copyFileSync, mkdirSync, statSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const FILES = ['index.mjs', 'sqlite3.wasm', 'sqlite3-opfs-async-proxy.js']

export function copySqliteWasm(
  root,
  { requireFromApp = createRequire(join(root, 'apps/web/package.json')) } = {},
) {
  const packageJson = requireFromApp.resolve('@sqlite.org/sqlite-wasm/package.json')
  const dist = join(dirname(packageJson), 'dist')
  const out = join(root, 'apps/web/public/vendor/sqlite-wasm')
  const sources = FILES.map((file) => join(dist, file))
  for (const source of sources) {
    if (!existsSync(source) || !statSync(source).isFile())
      throw new Error(`sqlite-wasm vendor input is not a file: ${source}`)
  }
  mkdirSync(out, { recursive: true })
  for (const file of FILES) copyFileSync(join(dist, file), join(out, file))
  return { out, files: FILES.map((file) => join(out, file)) }
}

export function runCli() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  try {
    const { out, files } = copySqliteWasm(root)
    console.log(`[vendor-sqlite-wasm] copied ${files.length} files to ${out}`)
    return 0
  } catch (error) {
    console.error(
      `[vendor-sqlite-wasm] failed: ${error instanceof Error ? error.message : String(error)}`,
    )
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = runCli()
