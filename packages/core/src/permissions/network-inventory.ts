/**
 * Every third-party domain the app can contact (PRM-057), as one typed constant that both
 * the settings screen and the completeness test read. Nothing here is a copy of a list kept
 * somewhere else: this is the list.
 *
 * A category can be blocked in settings. The block is enforced where the call is made, not
 * only in the screen: `networkFetch` in `@learning-hub/ai-adapters` asks {@link isBlocked}
 * before it sends anything, so a blocked category cannot slip through a background path.
 */
export const NETWORK_CATEGORIES = ['ai', 'previews', 'media', 'code-hosting'] as const

export type NetworkCategory = (typeof NETWORK_CATEGORIES)[number]

export interface NetworkRow {
  /** Host as it appears in a URL, lower case, no scheme. */
  domain: string
  category: NetworkCategory
  /** Message key for what the call is for. */
  purposeKey: string
  /** Message key for what makes the app call it. */
  triggerKey: string
  /** Fields the request carries, named, so the table can say what leaves the device. */
  fields: readonly string[]
  /** True when a feature cannot work at all without it. */
  required: boolean
}

/** The inventory. One row per domain; a category groups rows for the settings switch. */
export const NETWORK_INVENTORY: readonly NetworkRow[] = [
  {
    domain: 'api.openai.com',
    category: 'ai',
    purposeKey: 'privacy.network.openai.purpose',
    triggerKey: 'privacy.network.trigger.onRequest',
    fields: ['prompt text', 'model name', 'api key'],
    required: false,
  },
  {
    domain: 'api.anthropic.com',
    category: 'ai',
    purposeKey: 'privacy.network.anthropic.purpose',
    triggerKey: 'privacy.network.trigger.onRequest',
    fields: ['prompt text', 'model name', 'api key'],
    required: false,
  },
  {
    domain: 'generativelanguage.googleapis.com',
    category: 'ai',
    purposeKey: 'privacy.network.google.purpose',
    triggerKey: 'privacy.network.trigger.onRequest',
    fields: ['prompt text', 'model name', 'api key'],
    required: false,
  },
  {
    domain: 'api.github.com',
    category: 'code-hosting',
    purposeKey: 'privacy.network.github.purpose',
    triggerKey: 'privacy.network.trigger.onLink',
    fields: ['repository name', 'file path'],
    required: false,
  },
  {
    domain: 'raw.githubusercontent.com',
    category: 'code-hosting',
    purposeKey: 'privacy.network.githubRaw.purpose',
    triggerKey: 'privacy.network.trigger.onLink',
    fields: ['file path'],
    required: false,
  },
  {
    domain: 'www.youtube.com',
    category: 'media',
    purposeKey: 'privacy.network.youtube.purpose',
    triggerKey: 'privacy.network.trigger.onEmbed',
    fields: ['video id'],
    required: false,
  },
  {
    domain: 'www.youtube-nocookie.com',
    category: 'media',
    purposeKey: 'privacy.network.youtubeNoCookie.purpose',
    triggerKey: 'privacy.network.trigger.onEmbed',
    fields: ['video id'],
    required: false,
  },
]

/** The host part of a URL, lower case. A bare host is accepted as is. */
export function hostOf(url: string): string | null {
  try {
    const withScheme = /^[a-z]+:\/\//i.test(url) ? url : `https://${url}`
    return new URL(withScheme).host.toLowerCase()
  } catch {
    return null
  }
}

/** The inventory row for a URL, or null when the host is not listed. */
export function rowForUrl(url: string): NetworkRow | null {
  const host = hostOf(url)
  if (!host) return null
  return NETWORK_INVENTORY.find((row) => row.domain === host) ?? null
}

/** True when the URL's category is switched off in settings. An unlisted host is not blocked here. */
export function isBlocked(url: string, blocked: readonly NetworkCategory[]): boolean {
  const row = rowForUrl(url)
  if (!row) return false
  return blocked.includes(row.category)
}

/** A custom AI base URL is its own row, typed by the person (rule 5). */
export function customBaseUrlRow(baseUrl: string): NetworkRow | null {
  const host = hostOf(baseUrl)
  if (!host) return null
  if (NETWORK_INVENTORY.some((row) => row.domain === host)) return null
  return {
    domain: host,
    category: 'ai',
    purposeKey: 'privacy.network.custom.purpose',
    triggerKey: 'privacy.network.trigger.onRequest',
    fields: ['prompt text', 'model name', 'api key'],
    required: false,
  }
}

/** What a feature shows when its category is off (rule 4). */
export const NETWORK_BLOCKED_KEY = 'privacy.network.blocked'
