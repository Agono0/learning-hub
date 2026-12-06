/**
 * Device-local command usage (frecency) plus `runCommand`, the one function
 * the palette and the hotkey hook call so every run is counted the same way.
 */
import { parseUsage, recordUse, type UsageMap } from '@learning-hub/core/commands/frecency'
import { type CommandInvocation } from '@learning-hub/core/commands/registry'
import type { RunResult } from '@learning-hub/core/commands/registry'
import { commandBus } from './command-bus'

export const USAGE_KEY = 'lh:command-usage'

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function storage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/** Read usage (empty when storage is missing or corrupt). */
export function loadUsage(s: StorageLike | null = storage()): UsageMap {
  if (!s) return {}
  try {
    return parseUsage(s.getItem(USAGE_KEY))
  } catch {
    return {}
  }
}

/** Persist one more use; silent on storage errors. Returns the new map. */
export function bumpUsage(id: string, now: number, s: StorageLike | null = storage()): UsageMap {
  const next = recordUse(loadUsage(s), id, now)
  try {
    s?.setItem(USAGE_KEY, JSON.stringify(next))
  } catch {
    // frecency is a convenience; losing it is fine
  }
  return next
}

/** Run a command and count it when it actually ran. */
export async function runCommand(
  id: string,
  invocation: CommandInvocation,
  now: () => number = Date.now,
): Promise<RunResult> {
  const result = await commandBus.run(id, invocation)
  if (result === 'ran') bumpUsage(id, now())
  return result
}
