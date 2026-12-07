'use client'

/**
 * Umami analytics, from one module (spec 27.17, ENC-164 rule 4).
 *
 * The app posts to Umami's own collection endpoint instead of loading the tracker script, so that:
 *
 *   - the consent setting can stop a request before it exists, not after a script has loaded;
 *   - there is no third-party script in the page, and no cookie (the request is `credentials: omit`);
 *   - the payload is built by `@learning-hub/core/telemetry`, where the PII rule is enforced on
 *     every field, rather than by whatever a call site hands a global.
 *
 * Five things make it inert, and each of them alone is enough: no `NEXT_PUBLIC_UMAMI_HOST` or
 * `NEXT_PUBLIC_UMAMI_WEBSITE_ID`, the person's switch off, `privacy.analytics.mode` set to `off`,
 * the browser's Do Not Track or Global Privacy Control signal, and a test process. Off means no
 * request leaves the device.
 *
 * Two keys carry that consent, and until this change only the wrong one was consulted.
 * `privacy.analytics.mode` is the device key the spec names (27.17, ENC-164 rule 4); it defaulted
 * to `on` and no screen rendered a control for it. `privacy.telemetry` is the switch a person
 * actually sees, under settings > privacy, and it defaulted to `off`; nothing read it. So the app
 * told every person the counts were off while sending them, and the one control they could reach
 * did nothing. Both are now required: the switch has to be on, and the device key must not say
 * `off`. That is strictly narrower than what was sent before, so no device starts sending
 * something it was not already sending, and the switch a person touched is the one that governs.
 */
import {
  buildEvent,
  buildPageview,
  buildPerformance,
  umamiEndpoint,
  type UmamiContext,
  type UmamiEventName,
  type UmamiValue,
  type WebVitals,
} from '@learning-hub/core/telemetry'
import { getDeviceIdentity } from '@/lib/device'
import { readStoredSetting } from '@/lib/settings-store'

/** What `privacy.analytics.mode` may say. Anything unrecognised is the safe reading: off. */
export type AnalyticsMode = 'on' | 'off'

export function analyticsMode(): AnalyticsMode {
  try {
    const value = readStoredSetting<string>('privacy.analytics.mode')
    return value === 'on' ? 'on' : 'off'
  } catch {
    return 'off'
  }
}

/**
 * The switch on settings > privacy, which is the consent a person can actually give. A missing or
 * unreadable value is off: the safe reading, the same way `analyticsMode` treats anything it does
 * not recognise.
 */
export function analyticsConsent(): boolean {
  try {
    return readStoredSetting<boolean>('privacy.telemetry') === true
  } catch {
    return false
  }
}

/** The browser's own opt-out, which needs no settings screen to be respected. */
export function browserOptOut(): boolean {
  if (typeof navigator === 'undefined') return false
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true
}

function config(): { host: string; websiteId: string } | null {
  if (typeof window === 'undefined') return null
  if (process.env.NODE_ENV === 'test' || process.env.VITEST) return null
  const host = process.env.NEXT_PUBLIC_UMAMI_HOST
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID
  if (!host || !websiteId) return null
  return { host, websiteId }
}

/** Whether a pageview, an event or a vital would actually be sent right now. */
export function analyticsEnabled(): boolean {
  if (!config()) return false
  // The switch first: it is the only consent a person can see and change, so it can veto on its own.
  if (!analyticsConsent()) return false
  if (analyticsMode() !== 'on') return false
  if (browserOptOut()) return false
  return true
}

/**
 * The per-visitor id: the app's public id for a signed-in person, the device's random id otherwise.
 * Never an email, a name or anything derived from one.
 */
function distinctId(): string | undefined {
  try {
    const id = getDeviceIdentity().deviceId
    return id || undefined
  } catch {
    return undefined
  }
}

function context(): UmamiContext | null {
  const settings = config()
  if (!settings) return null
  const screen =
    typeof window !== 'undefined' && window.screen
      ? `${window.screen.width}x${window.screen.height}`
      : undefined
  return {
    host: settings.host,
    websiteId: settings.websiteId,
    hostname: window.location.hostname,
    language: typeof navigator === 'undefined' ? undefined : navigator.language,
    screen,
    referrer: document.referrer || undefined,
    distinctId: distinctId(),
  }
}

async function post(payload: { type: string; payload: Record<string, unknown> }): Promise<boolean> {
  const settings = config()
  if (!settings) return false
  try {
    const response = await fetch(umamiEndpoint(settings.host), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'omit',
      keepalive: true,
    })
    return response.ok
  } catch {
    return false
  }
}

/** One pageview. The path arrives without its query string and with ids replaced. */
export async function trackPageview(path: string, title?: string): Promise<boolean> {
  if (!analyticsEnabled()) return false
  const ctx = context()
  if (!ctx) return false
  return post(buildPageview(ctx, path, title))
}

/** One custom event from the catalog in `@learning-hub/core/telemetry`. */
export async function trackEvent(
  name: UmamiEventName,
  path: string,
  data: Record<string, UmamiValue | null | undefined> = {},
): Promise<boolean> {
  if (!analyticsEnabled()) return false
  const ctx = context()
  if (!ctx) return false
  const payload = buildEvent(ctx, name, path, data)
  if (!payload) return false
  return post(payload)
}

/** Web vitals for one page load. INP is absent on purpose: see the plan, section 4. */
export async function trackWebVitals(path: string, vitals: WebVitals): Promise<boolean> {
  if (!analyticsEnabled()) return false
  const ctx = context()
  if (!ctx) return false
  const payload = buildPerformance(ctx, path, vitals)
  if (!payload) return false
  return post(payload)
}
