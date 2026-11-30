/**
 * The device channel key that signs template releases (VTB-400.3). Generated once per device
 * and kept in localStorage, like the studio's other device-local stores. Returns null where
 * there is no storage (server render, blocked storage); releases made there stay unsigned.
 */
import { generateChannelKey } from '@learning-hub/core/template-package'

export const TEMPLATE_CHANNEL_KEY = 'learning-hub.template-channel-key.v1'

export function getTemplateChannelKey(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const existing = window.localStorage.getItem(TEMPLATE_CHANNEL_KEY)
    if (existing) return existing
    const created = generateChannelKey()
    window.localStorage.setItem(TEMPLATE_CHANNEL_KEY, created)
    return created
  } catch {
    return null
  }
}
