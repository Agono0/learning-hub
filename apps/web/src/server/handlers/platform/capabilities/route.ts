/**
 * /api/platform/capabilities (spec 25): the platform layer's own answers, for Settings > Platform
 * runtime and Settings > Platform intake.
 *
 * GET   the capability report for this device: form factor and OS from the user agent, language and
 *       region from Accept-Language, the settings the browser reports (notification permission,
 *       badge support, printer availability), and the due count from the database. Every statement
 *       in the report is produced by the rule module that decides it, so the screen cannot drift
 *       from behaviour.
 * POST  one what-if preview: a typed time, an ambiguous date, pasted text that may carry a secret,
 *       a link to open, a print job, a notification, a badge, a paste, a drop, a copy, the lock
 *       rules, a deep link, an incoming share or an outgoing share. Nothing here writes anything.
 *
 * Every method needs an owner principal: no credential is 401, a session of anyone but the owner is
 * 403. The previews are pure and stateless; only the link actions share a rate limiter, which is the
 * same one the intake route uses for arriving links.
 */
import { z } from 'zod'
import { getDueCardCount } from '@learning-hub/db/repos/stats'
import {
  buildCapabilityReport,
  previewBadge,
  previewCopy,
  previewCsp,
  previewDateEntry,
  previewDelivery,
  previewDrop,
  previewLock,
  previewLockScreen,
  previewManualDate,
  previewNavigation,
  previewPaste,
  previewPrint,
  previewRedaction,
  previewRelativeLabel,
  previewTimeEntry,
  type CapabilityInput,
} from '@learning-hub/core/platform-capabilities'
import {
  createIntakeGate,
  inspectDeepLink,
  inspectOutgoingShare,
  inspectSharedPayload,
  listLinkActions,
} from '@learning-hub/core/platform-links'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

const noStore = { 'cache-control': 'no-store' }

/** The intake route's own limiter, so a burst of link previews is refused the same way links are. */
const linkGate = createIntakeGate()

type FormFactor = CapabilityInput['formFactor']
type Os = CapabilityInput['os']

function deviceFromUserAgent(userAgent: string): { formFactor: FormFactor; os: Os } {
  const ua = userAgent.toLowerCase()
  const android = ua.includes('android')
  const ios = /iphone|ipad|ipod/.test(ua)
  const mobile = android || ios || ua.includes('mobile')
  const os: Os = android
    ? 'android'
    : ios
      ? 'ios'
      : ua.includes('windows')
        ? 'windows'
        : ua.includes('mac os')
          ? 'macos'
          : ua.includes('linux')
            ? 'linux'
            : 'web'
  // A browser on a desktop OS is the web form factor; the installed desktop shell reports itself
  // with the app's own product token, which the shell sets (see platform/shell).
  const desktopShell = ua.includes('learninghubdesktop')
  const formFactor: FormFactor = desktopShell
    ? 'desktop'
    : mobile
      ? android
        ? 'android'
        : 'ios'
      : 'web'
  return { formFactor, os }
}

/** Accept-Language gives the device's preference order and, sometimes, a region. */
function localeFromHeader(header: string | null): { language: string; region: string | null } {
  const first = (header ?? '').split(',')[0]?.trim() ?? ''
  const tag = first.split(';')[0]?.trim() ?? ''
  if (!tag) return { language: 'en', region: null }
  const parts = tag.split('-')
  const region = parts.length > 1 ? (parts[1] ?? '').toUpperCase() : null
  return { language: tag, region: region && region.length === 2 ? region : null }
}

const SHIPPED_LANGUAGES = ['en', 'ar'] as const

function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'settings.workspace' })
  const url = new URL(req.url)
  // The links panel's mount read: which actions it can offer. It carries no payload, so it is a GET
  // and the screen never posts a read (#5186).
  if (url.searchParams.get('action') === 'link-actions') {
    return json({ actions: listLinkActions() })
  }
  const device = deviceFromUserAgent(req.headers.get('user-agent') ?? '')
  const locale = localeFromHeader(req.headers.get('accept-language'))

  const permission = oneOf(
    url.searchParams.get('permission'),
    ['granted', 'denied', 'not-asked'] as const,
    'not-asked',
  )
  const lockScreenSetting = oneOf(
    url.searchParams.get('lockScreen'),
    ['full', 'sender-only', 'hidden'] as const,
    'sender-only',
  )
  // Whose due count (#7089). The probe answers for the seat reading it, the way the dashboard's own
  // number already does; it counted every workspace on the install, so a report could promise a
  // member reminders for cards they will never be shown.
  const dueCount = await getDueCardCount({ now: new Date(), scope: writeScope(principal) })

  const input: CapabilityInput = {
    formFactor: device.formFactor,
    os: device.os,
    deviceLanguage: locale.language,
    languageOverride: url.searchParams.get('language'),
    shippedLanguages: SHIPPED_LANGUAGES,
    region: url.searchParams.get('region') ?? locale.region,
    appLockEnabled: url.searchParams.get('appLock') === 'on',
    idleTimeoutMinutes: numberParam(url.searchParams.get('idleMinutes')),
    lockAfterBackgroundMs: numberParam(url.searchParams.get('backgroundMs')),
    deviceIntegrity: oneOf(
      url.searchParams.get('integrity'),
      ['unmodified', 'modified', 'unknown'] as const,
      'unknown',
    ),
    enterpriseMandatesBlock: url.searchParams.get('enterpriseBlock') === 'on',
    permission,
    lockScreenSetting,
    dueCount,
    launcherSupportsBadges: url.searchParams.get('badges') !== '0',
    printerAvailable: url.searchParams.get('printer') === '1',
  }

  return Response.json(
    { ok: true, report: buildCapabilityReport(input), input },
    { headers: noStore },
  )
})

function numberParam(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

/**
 * The largest preview body this route accepts, in bytes. The body is read and parsed in full before
 * this is measured, so the limit bounds the work done after parsing rather than the bytes the route
 * buffers; an oversized body is refused with 413 once it has already been read.
 */
const MAX_BODY_BYTES = 64 * 1024

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.workspace' })
  // The body is an arbitrary JSON object whose fields the switch below reads by action, so the
  // schema only says "any JSON value": the per-action checks are the validation, and the object
  // shape is what every one of them needs first.
  let body: Record<string, unknown>
  try {
    const parsed: unknown = await readJson(req, z.unknown())
    if (!isRecord(parsed)) {
      return Response.json(
        { ok: false, error: 'a JSON object body is required' },
        { status: 400, headers: noStore },
      )
    }
    body = parsed
  } catch {
    // An empty or unreadable body is input this route cannot use: a refusal, not a fault.
    return Response.json(
      { ok: false, error: 'a JSON object body is required' },
      { status: 400, headers: noStore },
    )
  }
  const encoded = JSON.stringify(body)
  // Bytes, not UTF-16 units: a non-ASCII body would otherwise pass at up to twice the stated size.
  if (new TextEncoder().encode(encoded).byteLength > MAX_BODY_BYTES) {
    return Response.json(
      { ok: false, error: `the preview input is larger than ${MAX_BODY_BYTES} bytes` },
      { status: 413, headers: noStore },
    )
  }
  const action = typeof body.action === 'string' ? body.action : ''
  const text = (key: string, max = 4096): string =>
    typeof body[key] === 'string' ? (body[key] as string).slice(0, max) : ''
  const num = (key: string, fallback = 0): number => {
    const value = body[key]
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback
  }

  switch (action) {
    case 'time':
      return json({
        time: previewTimeEntry({
          text: text('text', 32),
          localeUses12Hour: body.localeUses12Hour === true,
          override: body.override === 'h12' || body.override === 'h23' ? body.override : null,
        }),
      })
    case 'date':
      return json({
        date: previewDateEntry({
          first: num('first'),
          second: num('second'),
          region: text('region', 8) || null,
        }),
      })
    case 'manual-date':
      return json({
        date: previewManualDate({ year: num('year'), month: num('month'), day: num('day') }),
      })
    case 'relative':
      return json({
        label: previewRelativeLabel({ instantMs: num('instantMs'), nowMs: Date.now() }),
      })
    case 'redact':
      return json({ redaction: previewRedaction({ text: text('text', 8192) }) })
    case 'navigation':
      return json({
        navigation: previewNavigation({
          url: text('url', 2048),
          appOrigin: text('appOrigin', 512) || new URL(req.url).origin,
          whitelist: Array.isArray(body.whitelist)
            ? (body.whitelist as unknown[])
                .filter((v): v is string => typeof v === 'string')
                .slice(0, 32)
            : [],
        }),
      })
    case 'csp':
      return json({
        csp: previewCsp({
          policy: isRecord(body.policy) ? (body.policy as Record<string, readonly string[]>) : {},
        }),
      })
    case 'print':
      return json({
        print: previewPrint({
          formFactor: oneOf(
            typeof body.formFactor === 'string' ? body.formFactor : null,
            ['web', 'desktop', 'android', 'ios'] as const,
            'web',
          ),
          pageCount: num('pageCount'),
          printerAvailable: body.printerAvailable === true,
          localContent: body.localContent !== false,
          maxPagesPerPass: num('maxPagesPerPass', 50),
        }),
      })
    case 'delivery':
      return json({
        delivery: previewDelivery({
          cls: oneOf(
            typeof body.cls === 'string' ? body.cls : null,
            ['reminder', 'sync', 'sharing', 'account', 'security', 'pairing'] as const,
            'reminder',
          ),
          postsInLastHour: num('postsInLastHour'),
          lastSyncPostAt: typeof body.lastSyncPostAt === 'number' ? body.lastSyncPostAt : null,
          now: Date.now(),
          sameClassInWindow: num('sameClassInWindow'),
        }),
      })
    case 'badge':
      return json({
        badge: previewBadge({
          dueCount: num('dueCount'),
          launcherSupportsBadges: body.launcherSupportsBadges !== false,
        }),
      })
    case 'paste':
      return json({ paste: previewPaste({ markup: text('markup', 16384) }) })
    case 'drop':
      return json({
        drop: previewDrop({
          surface: oneOf(
            typeof body.surface === 'string' ? body.surface : null,
            ['desktop-window', 'web-drop-zone', 'web-elsewhere'] as const,
            'web-drop-zone',
          ),
          type: text('type', 128),
          sizeBytes: num('sizeBytes'),
          acceptedTypes: Array.isArray(body.acceptedTypes)
            ? (body.acceptedTypes as unknown[]).filter((v): v is string => typeof v === 'string')
            : [],
          limitBytes: num('limitBytes', 0),
          dragKind: body.dragKind === 'file' ? 'file' : 'text',
        }),
      })
    case 'copy':
      return json({
        copy: previewCopy({
          text: text('text', 4096),
          targetAcceptsRich: body.targetAcceptsRich === true,
          html: text('html', 4096) || undefined,
          kind: oneOf(
            typeof body.kind === 'string' ? body.kind : null,
            ['recovery-code', 'pairing-code', 'ordinary'] as const,
            'ordinary',
          ),
        }),
      })
    case 'lock':
      return json({
        lock: previewLock({
          idleTimeoutMinutes: num('idleTimeoutMinutes'),
          idleForMs: num('idleForMs'),
          failures: num('failures'),
          lastFailureAt: typeof body.lastFailureAt === 'number' ? body.lastFailureAt : null,
          now: Date.now(),
          backgroundDelayMs: num('backgroundDelayMs'),
          backgroundedForMs: num('backgroundedForMs'),
          inSystemDialog: body.inSystemDialog === true,
          deviceIntegrity: oneOf(
            typeof body.deviceIntegrity === 'string' ? body.deviceIntegrity : null,
            ['unmodified', 'modified', 'unknown'] as const,
            'unknown',
          ),
          enterpriseMandatesBlock: body.enterpriseMandatesBlock === true,
        }),
      })
    case 'lock-screen':
      return json({
        lockScreen: previewLockScreen({
          cls: oneOf(
            typeof body.cls === 'string' ? body.cls : null,
            ['sync', 'reminder', 'sharing', 'account', 'security', 'pairing'] as const,
            'reminder',
          ),
          sensitive: body.sensitive === true,
          setting: oneOf(
            typeof body.setting === 'string' ? body.setting : null,
            ['full', 'sender-only', 'hidden'] as const,
            'sender-only',
          ),
          appLockEnabled: body.appLockEnabled === true,
        }),
      })
    case 'link-actions':
      return json({ actions: listLinkActions() })
    case 'link-inspect': {
      const source = clientKey(req)
      if (!linkGate.allow(Date.now(), source)) {
        return Response.json(
          {
            ok: false,
            error: 'too many link checks; try again in a second',
            dropped: linkGate.dropped(),
          },
          { status: 429, headers: noStore },
        )
      }
      return json({
        link: inspectDeepLink(text('link', 8192)),
        limitPerSecond: linkGate.limitPerSecond,
      })
    }
    case 'share-incoming':
      return json({
        share: inspectSharedPayload({
          kind: oneOf(
            typeof body.kind === 'string' ? body.kind : null,
            ['text', 'url', 'image', 'file'] as const,
            'text',
          ),
          mime: text('mime', 128) || undefined,
          sizeBytes: num('sizeBytes'),
          sample: body.sample,
          includeMetadata: body.includeMetadata === true,
        }),
      })
    case 'share-outgoing':
      return json({
        share: inspectOutgoingShare({
          sizeBytes: num('sizeBytes'),
          clipboard: body.clipboard === true,
          targetLimitBytes:
            typeof body.targetLimitBytes === 'number' ? body.targetLimitBytes : null,
        }),
      })
    default:
      return Response.json(
        { ok: false, error: 'unknown action', actions: KNOWN_ACTIONS },
        { status: 400, headers: noStore },
      )
  }
})

const KNOWN_ACTIONS = [
  'time',
  'date',
  'manual-date',
  'relative',
  'redact',
  'navigation',
  'csp',
  'print',
  'delivery',
  'badge',
  'paste',
  'drop',
  'copy',
  'lock',
  'lock-screen',
  'link-actions',
  'link-inspect',
  'share-incoming',
  'share-outgoing',
] as const

function json(payload: Record<string, unknown>): Response {
  return Response.json({ ok: true, ...payload }, { headers: noStore })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** The client this preview came from, for the link limiter only; never stored or logged. */
function clientKey(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
}
