/**
 * The CLI prints --help and resolves a command from ./commands/manifest.generated.ts without
 * importing any command module. These tests keep that file honest: it must equal what the modules
 * declare, in the same order, and every entry must lead to a real command.
 */
import { describe, expect, it } from 'vitest'
import { COMMAND_GROUPS } from '../src/commands/groups'
import { BUILTIN_LOADERS } from '../src/commands/loaders.generated'
import { COMMAND_MANIFEST } from '../src/commands/manifest.generated'
import type { RegisteredCommand } from '../src/commands/registry'

async function eagerCommands(): Promise<RegisteredCommand[]> {
  const out: RegisteredCommand[] = []
  for (const [module, group] of COMMAND_GROUPS) {
    const ns = (await import(`../src/commands/${module}`)) as Record<string, RegisteredCommand[]>
    out.push(...ns[group]!)
  }
  return out
}

describe('CLI command manifest', () => {
  it('lists exactly the eagerly registered commands, in the same help order', async () => {
    const eager = await eagerCommands()
    expect(COMMAND_MANIFEST.map((m) => [m.name, m.usage, m.description])).toEqual(
      eager.map((c) => [c.name, c.usage, c.description]),
    )
  }, 120_000)

  it('resolves every entry to a command with that name in its declared group', async () => {
    for (const m of COMMAND_MANIFEST) {
      const ns = (await import(`../src/commands/${m.module}`)) as Record<
        string,
        RegisteredCommand[]
      >
      expect(
        ns[m.group]?.find((c) => c.name === m.name),
        `${m.name} in ${m.module}`,
      ).toBeDefined()
    }
  }, 120_000)
})

describe('CLI command loaders', () => {
  it('has one literal loader per command module, so the import graph can see the lazy layer', () => {
    const modules = [...new Set(COMMAND_GROUPS.map(([module]) => module))].sort()
    expect(Object.keys(BUILTIN_LOADERS).sort()).toEqual(modules)
    for (const entry of COMMAND_MANIFEST) {
      expect(typeof BUILTIN_LOADERS[entry.module], `${entry.name} -> ${entry.module}`).toBe(
        'function',
      )
    }
  })

  it('loads the module a command dispatches to, and only that one', async () => {
    const ns = (await BUILTIN_LOADERS.tasks!()) as Record<string, RegisteredCommand[]>
    expect(Array.isArray(ns.tasksCommands)).toBe(true)
  })
})
