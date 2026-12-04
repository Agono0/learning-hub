/**
 * Server listen configuration, as rules rather than as a side effect.
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * The implementation of record is `apps/server/src/config.ts` (spec PLAT-1771).
 * That file reads `process.env` and warns to the console, so it cannot be
 * tested without a process. These are the same precedence rules as pure
 * functions: the caller supplies argv and env, and gets back the resolved
 * listen configuration plus the warnings the implementation would have logged.
 *
 * Rules, from the spec:
 * - port: `LEARNING_HUB_PORT`, default 3300, integer 1..65535; anything else
 *   warns and falls back to the default.
 * - host: `--host` flag, then `LEARNING_HUB_HOST`, then `127.0.0.1`. The
 *   localhost default is load-bearing: the server has no login, so widening it
 *   is an explicit act.
 */

export const DEFAULT_SERVER_PORT = 3300
export const DEFAULT_SERVER_HOST = '127.0.0.1'

/** Hosts that keep the server on the machine it runs on. */
export const LOOPBACK_HOSTS: readonly string[] = ['127.0.0.1', 'localhost', '::1']

export type PortSource = 'env' | 'default'
export type HostSource = 'flag' | 'env' | 'default'

export interface ListenConfig {
  port: number
  host: string
  portSource: PortSource
  hostSource: HostSource
  /** What the implementation would have logged to the console, in order. */
  warnings: string[]
}

/** `--host=<value>` or `--host <value>` from args after the script name. */
export function parseHostFlag(argv: readonly string[]): string | undefined {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (arg.startsWith('--host=')) return arg.slice('--host='.length)
    if (arg === '--host') return argv[i + 1]
  }
  return undefined
}

/** A port is usable only as an integer in 1..65535; the env is a boundary. */
export function isValidPort(value: string | undefined): boolean {
  if (value === undefined || value.trim() === '') return false
  if (!/^[0-9]+$/.test(value.trim())) return false
  const port = Number(value.trim())
  return Number.isInteger(port) && port >= 1 && port <= 65535
}

/** True when a host keeps the listener on this machine. */
export function isLoopbackHost(host: string): boolean {
  return LOOPBACK_HOSTS.includes(host.trim())
}

/**
 * Resolve the listen configuration the way `loadConfig` does.
 *
 * An empty or malformed value warns and falls back rather than throwing: the
 * server must still start, on the safe default.
 */
export function resolveListenConfig(
  argv: readonly string[] = [],
  env: Record<string, string | undefined> = {},
): ListenConfig {
  const warnings: string[] = []

  const rawPort = env.LEARNING_HUB_PORT
  let port = DEFAULT_SERVER_PORT
  let portSource: PortSource = 'default'
  if (rawPort !== undefined && rawPort !== '') {
    if (isValidPort(rawPort)) {
      port = Number(rawPort.trim())
      portSource = 'env'
    } else {
      warnings.push(
        `[server] invalid LEARNING_HUB_PORT "${rawPort}" (port must be 1..65535) — using ${DEFAULT_SERVER_PORT}`,
      )
    }
  }

  const flag = parseHostFlag(argv)
  const envHost = env.LEARNING_HUB_HOST
  const flagHost = flag !== undefined && flag !== '' ? flag : undefined
  const rawHost = flagHost ?? envHost
  const hostSource: HostSource =
    flagHost !== undefined ? 'flag' : rawHost !== undefined && rawHost !== '' ? 'env' : 'default'

  // An empty value is the implementation's silent fallback, not a warning:
  // `resolveOr` returns the default for `''` before it ever validates.
  let host = DEFAULT_SERVER_HOST
  if (rawHost !== undefined && rawHost.trim() !== '') {
    host = rawHost.trim()
  }

  return { port, host, portSource, hostSource, warnings }
}
