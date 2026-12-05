/**
 * Learning HUB CLI — thin adapter over packages/core + packages/db. Agent C.
 *
 *   learning-hub capture "idea text"   # quick-capture into idea inbox
 *   learning-hub today                 # due cards, quests, quote
 *   learning-hub stats                 # retention, streak, XP, focus
 *   learning-hub review [limit]        # terminal review session
 *   learning-hub focus 25              # start a focus session
 *   learning-hub quote                 # random quote
 *
 * This file is ONLY the argv parser, the plugin merge, and dispatch. Every
 * command lives in ./commands/*.ts domain modules, each exporting a
 * RegisteredCommand[] group; the concatenation below preserves the
 * historical help-panel order 1:1. Plugins loaded from `plugins/` contribute
 * additional `cliCommands` entries at dispatch time, so
 * `learning-hub <plugin-command>` works without touching this file.
 */
import { FlagError } from './flags'
import { exit } from 'node:process'
import {
  getPluginContributions,
  loadPlugins,
  setPluginSourceStorage,
} from '@learning-hub/core/plugin-loader'
import { createNodeSourceStorage } from '@learning-hub/core/node/plugin-source'

// The filesystem plugin scan is a Node capability: register it here, where the host is Node.
setPluginSourceStorage(createNodeSourceStorage())
import { helpLine, type RegisteredCommand } from './commands/registry'
import { panel } from './commands/ui'
import { COMMAND_MANIFEST } from './commands/manifest.generated'
import { BUILTIN_LOADERS } from './commands/loaders.generated'

const rawArgs = process.argv.slice(2)
const scriptArgs =
  rawArgs[0] &&
  (rawArgs[0].endsWith('.ts') || rawArgs[0].endsWith('.js') || rawArgs[0].includes('index.'))
    ? rawArgs.slice(1)
    : rawArgs
const [cmd, ...args] = scriptArgs

// ─── Command registry ───────────────────────────────────────────────────────
//
// Built-ins are DATA until one is dispatched: ./commands/manifest.generated.ts carries every
// built-in's name, usage and description in help-panel order (generated from the module list in
// ./commands/groups.ts, checked by a test), so --help and command lookup never import a command
// module. Dispatch imports only the module that implements the requested command. Plugin
// contributions are merged after the built-ins exactly as before.

const builtinHelp: RegisteredCommand[] = COMMAND_MANIFEST.map((m) => ({
  name: m.name,
  description: m.description,
  ...(m.usage === undefined ? {} : { usage: m.usage }),
  run: () => {},
}))

/** Import the one module behind a built-in and return its real command. */
async function loadBuiltin(name: string): Promise<RegisteredCommand | undefined> {
  const entry = COMMAND_MANIFEST.find((m) => m.name === name)
  if (!entry) return undefined
  const load = BUILTIN_LOADERS[entry.module]
  if (!load) return undefined
  const mod = (await load()) as Record<string, RegisteredCommand[]>
  return mod[entry.group]?.find((c) => c.name === name)
}

async function main() {
  // stdout is reserved for command output (--json is parsed by callers): plugin loggers use
  // console.info/debug, so send those to stderr like the loaded-plugins line below.
  console.info = console.error
  console.debug = console.error
  // Plugins first: their commands join the registry before dispatch.
  const plugins = await loadPlugins(['plugins'])
  const { cliCommands: pluginCommands } = getPluginContributions()
  if (plugins.length > 0) {
    console.error(
      `Loaded ${plugins.length} plugin(s): ${plugins.map((p) => `${p.plugin.name}@${p.plugin.version}`).join(', ')}`,
    )
  }
  const selected =
    (cmd === undefined ? undefined : await loadBuiltin(cmd)) ??
    pluginCommands.find((c) => c.name === cmd)
  if (selected) {
    await selected.run(args)
    return
  }
  console.log(
    panel(
      'learning-hub',
      [...builtinHelp, ...pluginCommands].map((p) => helpLine(p)),
    ),
  )
}

main()
  .catch((err) => {
    // A bad flag value is a usage error: one line, exit 2, no stack trace.
    if (err instanceof FlagError) {
      console.error(`error: ${err.message}`)
      exit(2)
    }
    // Expected domain errors (bad input, missing row) are one line, not a stack trace.
    if (
      err instanceof Error &&
      (err.name === 'ValidationError' || err.name === 'CardNotFoundError')
    ) {
      console.error(`error: ${err.message}`)
      exit(1)
    }
    console.error(err)
    exit(1)
  })
  .then(() => {
    // keep long-running commands (focus) alive; exit otherwise
    if (cmd !== 'focus' || args[0] === 'load') exit(process.exitCode ?? 0)
  })
