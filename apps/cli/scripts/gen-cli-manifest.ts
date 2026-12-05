/**
 * Regenerates src/commands/manifest.generated.ts: the static help metadata (name, usage,
 * description) of every built-in command plus the module and group that implements it, so the CLI
 * can print --help, resolve a command and load only that command's module without importing the
 * other forty. Run: node ../../node_modules/tsx/dist/cli.mjs scripts/gen-cli-manifest.ts
 * tests/command-manifest.test.ts fails when the committed file no longer matches the modules.
 */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildLoadersSource, buildManifestSource } from './manifest-source'

const manifestTarget = fileURLToPath(
  new URL('../src/commands/manifest.generated.ts', import.meta.url),
)
writeFileSync(manifestTarget, await buildManifestSource())
console.log(`wrote ${manifestTarget}`)

const loadersTarget = fileURLToPath(
  new URL('../src/commands/loaders.generated.ts', import.meta.url),
)
writeFileSync(loadersTarget, buildLoadersSource())
console.log(`wrote ${loadersTarget}`)
