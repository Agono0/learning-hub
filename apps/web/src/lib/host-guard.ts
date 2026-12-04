/**
 * Host / Origin guard for the Node web server (`LEARNING_HUB_TARGET=web`).
 *
 * The rules live in one place, @learning-hub/core/platform-host-guard, so a stricter rule can never
 * be missed by the copy the server actually runs. This file only re-exports them under the names the
 * server shell uses and reads the settings from the environment. `proxy.ts` is the thin shell.
 */
import type { GuardConfig } from '@learning-hub/core/platform-host-guard'

export {
  SECRET_ROUTE_PREFIXES,
  canonicalPath,
  checkRequest,
  isSecretRoute,
  parseHostValue as parseHost,
  type GuardConfig,
  type GuardRequest,
  type GuardVerdict,
  type ParsedHost,
} from '@learning-hub/core/platform-host-guard'

function list(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Read the guard settings from the environment. TAURI_DEV_HOST (native dev on a LAN IP) is honored. */
export function readGuardConfig(env: Record<string, string | undefined>): GuardConfig {
  return {
    allowedHosts: [...list(env.LEARNING_HUB_ALLOWED_HOSTS), ...list(env.TAURI_DEV_HOST)],
    allowedOrigins: list(env.LEARNING_HUB_ALLOWED_ORIGINS),
    extensionIds: list(env.LEARNING_HUB_EXTENSION_IDS),
  }
}
