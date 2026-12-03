/**
 * Server configuration precedence and its consequences (spec PLAT-1771).
 *
 * The implementation of record reads the port from LEARNING_HUB_PORT (default
 * 3300) and the host from `--host`, then LEARNING_HUB_HOST, then 127.0.0.1. That
 * is three sources and a default, and the interesting part is not the order but
 * what the order means: the server has no login, so the loopback default is the
 * only thing standing between a page in a browser and the user's data. Widening
 * the bind to 0.0.0.0 is an explicit act, and it should be a visible one.
 *
 * This module answers three questions the config file answers implicitly: which
 * source won, whether the result is exposed beyond the loopback interface, and
 * what a user should be told when it is. It parses rather than trusts: a port
 * that is not a port is a validation error with the value in it, not a silent
 * fallback to the default.
 */

export type HostSource = 'flag' | 'env' | 'default'
export type PortSource = 'env' | 'default'

export const DEFAULT_PORT = 3300
export const DEFAULT_HOST = '127.0.0.1'

export interface RawServerInput {
  /** The `--host` value, if the process was given one. */
  hostFlag?: string | undefined
  /** LEARNING_HUB_HOST, if set. */
  hostEnv?: string | undefined
  /** LEARNING_HUB_PORT, if set. */
  portEnv?: string | undefined
}

export interface ResolvedServerConfig {
  port: number
  host: string
  portSource: PortSource
  hostSource: HostSource
  /** True when the bind is not a loopback address, which the spec calls widening. */
  exposed: boolean
  /** Human-readable warnings for the caller to log. Never fatal. */
  warnings: string[]
}

export class ServerConfigError extends Error {
  constructor(
    message: string,
    readonly field: 'port' | 'host',
    readonly value: string,
  ) {
    super(message)
    this.name = 'ServerConfigError'
  }
}

/** Parse a port the way the spec means it: a decimal integer in 1..65535. */
export function parsePort(raw: string | undefined): { port: number; source: PortSource } {
  if (raw === undefined || raw.trim() === '') return { port: DEFAULT_PORT, source: 'default' }
  const trimmed = raw.trim()
  if (!/^[0-9]+$/.test(trimmed)) {
    throw new ServerConfigError(`LEARNING_HUB_PORT is not a number: ${trimmed}`, 'port', trimmed)
  }
  const port = Number(trimmed)
  if (port < 1 || port > 65535) {
    throw new ServerConfigError(
      `LEARNING_HUB_PORT is outside 1..65535: ${trimmed}`,
      'port',
      trimmed,
    )
  }
  return { port, source: 'env' }
}

/**
 * Resolve the host with the spec's precedence: flag, then env, then loopback.
 *
 * An empty flag or empty env var is treated as absent, because a shell that
 * expands an unset variable hands the process an empty string rather than no
 * argument, and binding to "" is not what the user asked for.
 */
export function resolveHost(input: RawServerInput): { host: string; source: HostSource } {
  const flag = input.hostFlag?.trim()
  if (flag) return { host: flag, source: 'flag' }
  const env = input.hostEnv?.trim()
  if (env) return { host: env, source: 'env' }
  return { host: DEFAULT_HOST, source: 'default' }
}

const LOOPBACK_HOSTS = ['127.0.0.1', 'localhost', '::1', '[::1]']

export function isLoopback(host: string): boolean {
  return LOOPBACK_HOSTS.includes(host.trim().toLowerCase())
}

/**
 * Resolve the whole config, with the warnings that go with it.
 *
 * The widening warning is not decoration: the spec's no-auth stance is the
 * reason the default is loopback, and a server bound to every interface with no
 * login is a fact the user should read at startup rather than discover later.
 */
export function resolveServerConfig(input: RawServerInput = {}): ResolvedServerConfig {
  const { port, source: portSource } = parsePort(input.portEnv)
  const { host, source: hostSource } = resolveHost(input)
  const exposed = !isLoopback(host)
  const warnings: string[] = []

  if (exposed) {
    warnings.push(
      `Listening on ${host} with no authentication: anything that can reach this port can read and change your data.`,
    )
  }
  if (portSource === 'default') {
    warnings.push(`LEARNING_HUB_PORT is unset, so the server will use ${DEFAULT_PORT}.`)
  }

  return { port, host, portSource, hostSource, exposed, warnings }
}

/** The address a user can paste into a browser for a resolved config. */
export function baseUrl(config: Pick<ResolvedServerConfig, 'host' | 'port'>): string {
  const host =
    config.host.includes(':') && !config.host.startsWith('[') ? `[${config.host}]` : config.host
  return `http://${host}:${config.port}`
}
