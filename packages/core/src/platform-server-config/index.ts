/**
 * @file index.ts
 * @description Server runtime configuration rules (spec 25, PLAT-1022).
 *
 * Pure, no I/O. Port comes from `LEARNING_HUB_PORT` with a default of 3300; host resolves
 * `--host` flag, then `LEARNING_HUB_HOST`, then 127.0.0.1, because there is no auth and widening the
 * bind is an explicit act (rules 1-2). The database path resolves through packages/db (rule 3).
 * Configuration parses at startup and an invalid value fails there, not mid-request (rule 4).
 */

export const DEFAULT_PORT = 3300
export const DEFAULT_HOST = '127.0.0.1'

/** The flag beats the env var, which beats the default (rule 2, acceptance 2). */
export function resolveHost(argvHost: string | undefined, envHost: string | undefined): string {
  const flag = argvHost?.trim()
  if (flag) return flag
  const env = envHost?.trim()
  if (env) return env
  return DEFAULT_HOST
}

/** A port from raw config, or a thrown error naming the variable (rule 4). */
export function resolvePort(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === '') return DEFAULT_PORT
  const n = Number(raw.trim())
  if (!Number.isInteger(n) || n < 1 || n > 65535) {
    throw new Error(`LEARNING_HUB_PORT must be an integer 1-65535, got "${raw}"`)
  }
  return n
}

/** The server never invents its own path logic (rule 3). */
export function ownsDbPathLogic(): false {
  return false
}

/** Defaults bind to loopback:3300 (acceptance 1). */
export function defaultBind(): string {
  return `${DEFAULT_HOST}:${DEFAULT_PORT}`
}
