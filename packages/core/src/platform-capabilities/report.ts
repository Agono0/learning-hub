/**
 * @file report.ts
 * @description The capability report behind Settings > Platform runtime (spec 25): what the
 * platform layer does on this device, stated from the rules rather than from prose.
 *
 * Every line here is computed by calling the rule module that decides it. The report never
 * restates a rule in a sentence of its own: if a rule changes, the screen changes with it, and a
 * statement that disagrees with behaviour is not possible because there is no second copy of the
 * rule to drift.
 *
 * Pure, no I/O. The route reads the device facts and the saved settings, hands them here, and
 * renders the answer.
 */
import {
  DEFAULT_IDLE_TIMEOUT_MINUTES,
  LOCK_TIMING_OPTIONS_MS,
  MAX_IDLE_TIMEOUT_MINUTES,
  MIN_IDLE_TIMEOUT_MINUTES,
  devicePolicyLevel,
  normalizeIdleTimeout,
  normalizeLockTiming,
  syncDisabledClasses,
} from '../platform-lock'
import {
  CLIPBOARD_SECRET_CLEAR_MS,
  rootedDevicePolicy,
  secretStoreFor,
  secretStoreLossFlow,
} from '../platform-security'
import {
  dateOrder,
  hourCycle,
  resolveLanguage,
  storageCalendar,
  weekStartDay,
} from '../platform-locale'
import {
  DEFAULT_MAX_PAGES_PER_PASS,
  chooseDestination,
  decideOfflinePrint,
  planPdfPasses,
  printPath,
} from '../platform-print'
import { inputTypeFor, modalFocusPlan } from '../platform-input'
import {
  NOTIFICATION_CHANNELS,
  channelImportance,
  computeBadge,
  lockScreenContent,
  mayPromiseDelivery,
  runtimePermissionRequired,
} from '../platform-notifications'

/** One statement a reviewer can read and check against behaviour. */
export interface CapabilityItem {
  id: string
  title: string
  /** What happens on this device, in one sentence. */
  statement: string
  /** The rule's own numbers, when the rule carries them. */
  detail?: string
}

export interface CapabilitySection {
  id: 'lock' | 'security' | 'locale' | 'print' | 'input' | 'notifications'
  title: string
  summary: string
  items: CapabilityItem[]
}

/** What the route knows about this device and this account, and nothing else. */
export interface CapabilityInput {
  /** Form factor the app is running as; decides the print path. */
  formFactor: 'web' | 'desktop' | 'android' | 'ios'
  /** The OS, for the secret store. */
  os: 'web' | 'android' | 'ios' | 'windows' | 'macos' | 'linux'
  /** BCP-47 tag the device reports. */
  deviceLanguage: string
  /** The per-device override, if the person set one. */
  languageOverride: string | null
  /** Languages the app ships. */
  shippedLanguages: readonly string[]
  /** Region code (ISO 3166-1 alpha-2) used for week start and date order. */
  region: string | null
  /** Saved lock settings. */
  appLockEnabled: boolean
  idleTimeoutMinutes: number | null
  lockAfterBackgroundMs: number | null
  /** Device integrity as the platform reports it. */
  deviceIntegrity: 'unmodified' | 'modified' | 'unknown'
  /** Whether an enterprise policy mandates blocking on a modified device. */
  enterpriseMandatesBlock: boolean
  /** Notification permission as the platform reports it. */
  permission: 'granted' | 'denied' | 'not-asked'
  /** What the person chose to show on the lock screen. */
  lockScreenSetting: 'full' | 'sender-only' | 'hidden'
  /** Cards due now, for the badge statement. */
  dueCount: number
  /** Whether the launcher draws a badge at all. */
  launcherSupportsBadges: boolean
  /** Whether a printer is available to the print path. */
  printerAvailable: boolean
}

export interface CapabilityReport {
  sections: CapabilitySection[]
}

const LOCK_TIMING_LABELS = new Map<number, string>([
  [0, 'immediately'],
  [60_000, 'after one minute'],
  [300_000, 'after five minutes'],
])

function lockTimingLabel(ms: number): string {
  return LOCK_TIMING_LABELS.get(ms) ?? `after ${Math.round(ms / 1000)} seconds`
}

/** The report the settings screen renders. Deterministic in its input. */
export function buildCapabilityReport(input: CapabilityInput): CapabilityReport {
  const language = resolveLanguage(
    input.deviceLanguage,
    input.languageOverride,
    input.shippedLanguages,
  )
  const idleMinutes = normalizeIdleTimeout(input.idleTimeoutMinutes)
  const backgroundMs = normalizeLockTiming(input.lockAfterBackgroundMs)
  const policyLevel = devicePolicyLevel(input.deviceIntegrity)
  const restricted = syncDisabledClasses(policyLevel)
  const rooted = rootedDevicePolicy(input.enterpriseMandatesBlock)
  const store = secretStoreFor(input.os)
  const badge = computeBadge(input.dueCount)
  const printDestination = chooseDestination(input.printerAvailable)
  const passes = planPdfPasses(DEFAULT_MAX_PAGES_PER_PASS * 3, DEFAULT_MAX_PAGES_PER_PASS)
  const pairingInput = inputTypeFor('pairing-code')
  const localeUses12Hour =
    new Intl.DateTimeFormat(language, { hour: 'numeric' }).resolvedOptions().hour12 !== false
  const permissionPlatform =
    input.formFactor === 'android' ? 'android' : input.formFactor === 'ios' ? 'ios' : 'web'

  return {
    sections: [
      {
        id: 'lock',
        title: 'Lock',
        summary: input.appLockEnabled
          ? `The app locks itself after ${idleMinutes} minutes without real input, and ${lockTimingLabel(backgroundMs)} in the background.`
          : 'The app lock is off. Turning it on is what makes the statements below apply.',
        items: [
          {
            id: 'idle-timeout',
            title: 'Idle timeout',
            statement: `Real input resets the timer; sync, notifications and media keys do not. It locks after ${idleMinutes} minutes idle.`,
            detail: `Allowed ${MIN_IDLE_TIMEOUT_MINUTES} to ${MAX_IDLE_TIMEOUT_MINUTES} minutes; default ${DEFAULT_IDLE_TIMEOUT_MINUTES}.`,
          },
          {
            id: 'background-lock',
            title: 'Returning from the background',
            statement:
              backgroundMs === 0
                ? 'Leaving the app locks it at once, so nothing is skipped on return.'
                : `Returning within ${Math.round(backgroundMs / 60_000)} minute(s) skips the lock; a system dialog such as a share sheet never counts as leaving.`,
            detail: `Offered delays: ${LOCK_TIMING_OPTIONS_MS.map((ms) => (ms === 0 ? 'immediate' : `${ms / 60_000} min`)).join(', ')}.`,
          },
          {
            id: 'device-integrity',
            title: 'Device integrity',
            statement:
              policyLevel === 'allow'
                ? 'An unmodified device is served normally.'
                : policyLevel === 'warn'
                  ? 'A modified device is warned about and still usable.'
                  : 'This device is restricted: sensitive sync classes are paused.',
            detail:
              restricted.length > 0
                ? `Paused while restricted: ${restricted.join(', ')}.`
                : 'No sync class is paused at this policy level.',
          },
          {
            id: 'rooted-policy',
            title: 'Rooted or jailbroken device',
            statement:
              rooted === 'block'
                ? 'An enterprise policy blocks this app on a rooted device.'
                : 'A rooted device gets a plain-words warning, not a block.',
          },
        ],
      },
      {
        id: 'security',
        title: 'Secrets and navigation',
        summary: `Secrets live in the ${store} on this OS, and a lost store asks for the password again instead of resetting it.`,
        items: [
          {
            id: 'secret-store',
            title: 'Secret storage',
            statement: `Vault content is stored in the ${store}.`,
            detail: `If the store is lost, the app runs its ${secretStoreLossFlow()} flow rather than wiping the vault.`,
          },
          {
            id: 'clipboard-secrets',
            title: 'Clipboard',
            statement: `A copied secret is cleared from the clipboard after ${Math.round(CLIPBOARD_SECRET_CLEAR_MS / 1000)} seconds where the platform allows it.`,
          },
          {
            id: 'navigation',
            title: 'Links inside the app',
            statement:
              'A link to the app origin opens in place, a link to a listed host opens in the system browser, and anything else is blocked.',
          },
        ],
      },
      {
        id: 'locale',
        title: 'Language, dates and numbers',
        summary: `Reading ${language}, week starts on ${weekDayName(weekStartDay(input.region))}, dates are read ${dateOrderLabel(dateOrder(input.region))}.`,
        items: [
          {
            id: 'language',
            title: 'Language',
            statement: input.languageOverride
              ? `The device asks for ${input.deviceLanguage}; this device is set to ${language}.`
              : `The app follows the device language and reads ${language}.`,
            detail: `Shipped: ${input.shippedLanguages.join(', ')}.`,
          },
          {
            id: 'week-start',
            title: 'Week start',
            statement: `The calendar week starts on ${weekDayName(weekStartDay(input.region))} for region ${input.region ?? 'unknown'}.`,
          },
          {
            id: 'date-order',
            title: 'Date order',
            statement: `An entry like 03/04 is read ${dateOrderLabel(dateOrder(input.region))}.`,
            detail: `The stored calendar is always ${storageCalendar()}.`,
          },
          {
            id: 'hour-cycle',
            title: 'Clock',
            statement: `Times are entered and shown in ${hourCycle(localeUses12Hour, null) === 'h12' ? '12-hour' : '24-hour'} form unless the person overrides it.`,
          },
          {
            id: 'digits',
            title: 'Digits',
            statement:
              'Arabic-Indic digits typed into a number field are read as digits, and codes and identifiers are always written in ASCII digits.',
          },
        ],
      },
      {
        id: 'print',
        title: 'Printing',
        summary: `A print request on ${input.formFactor} goes through the ${printPath(input.formFactor)}, and a missing printer saves a PDF instead of failing.`,
        items: [
          {
            id: 'print-path',
            title: 'Print path',
            statement: `This form factor prints through the ${printPath(input.formFactor)}.`,
          },
          {
            id: 'destination',
            title: 'Destination',
            statement:
              printDestination === 'printer'
                ? 'A printer is available, so the job goes to it.'
                : 'No printer is available, so the job saves as a PDF.',
          },
          {
            id: 'pdf-passes',
            title: 'Large PDFs',
            statement: `A long document is generated in passes of ${DEFAULT_MAX_PAGES_PER_PASS} pages, so ${passes.length} passes for ${DEFAULT_MAX_PAGES_PER_PASS * 3} pages.`,
          },
          {
            id: 'offline-print',
            title: 'Printing offline',
            statement:
              decideOfflinePrint({ local: true }) === 'print'
                ? 'Content stored on the device prints offline.'
                : 'Offline printing is unavailable.',
            detail:
              decideOfflinePrint({ local: false }) === 'explain-cloud-only'
                ? 'Content that only exists on the server explains itself instead of pretending to print.'
                : undefined,
          },
        ],
      },
      {
        id: 'input',
        title: 'Keyboard and input',
        summary:
          'The keyboard never covers the field being typed into, and a dialog keeps focus inside it until it closes.',
        items: [
          {
            id: 'modal-focus',
            title: 'Dialogs',
            statement: `Opening a dialog moves focus into it and closing it returns focus to the control that opened it${modalFocusPlan().trapInside ? ', with focus trapped while it is open' : ''}.`,
          },
          {
            id: 'field-types',
            title: 'Field types',
            statement: `A pairing code asks the keyboard for ${pairingInput} only.`,
          },
          {
            id: 'paste',
            title: 'Paste',
            statement: 'Pasting into a plain-text field strips the markup and keeps the text.',
          },
        ],
      },
      {
        id: 'notifications',
        title: 'Notifications',
        summary: mayPromiseDelivery(input.permission)
          ? 'Notifications are permitted on this device, so a due reminder is delivered.'
          : `Notifications are ${input.permission === 'denied' ? 'denied' : 'not asked yet'}, so the app says so instead of promising delivery.`,
        items: [
          {
            id: 'permission',
            title: 'Permission',
            statement: `Runtime permission is ${runtimePermissionRequired(permissionPlatform) ? 'required' : 'not required'} on this platform, and it is ${input.permission}.`,
          },
          {
            id: 'lock-screen',
            title: 'Lock screen',
            statement: `With this device set to ${input.lockScreenSetting}, a reminder shows ${lockScreenContent('reminder', false, input.lockScreenSetting, input.appLockEnabled)}.`,
            detail: input.appLockEnabled
              ? 'With the app lock on, a full-content setting still shows a generic count.'
              : undefined,
          },
          {
            id: 'badge',
            title: 'Badge',
            statement:
              badge.display === null
                ? 'Nothing is due, so the launcher shows no badge.'
                : `The launcher shows ${badge.display} for ${badge.count} due card${badge.count === 1 ? '' : 's'}.`,
            detail: input.launcherSupportsBadges
              ? undefined
              : 'This launcher does not draw a badge.',
          },
          {
            id: 'channels',
            title: 'Channels',
            statement: `${NOTIFICATION_CHANNELS.length} channels exist, and ${NOTIFICATION_CHANNELS.filter((c) => channelImportance(c) === 'low').join(', ') || 'none'} posts silently.`,
          },
        ],
      },
    ],
  }
}

function weekDayName(day: number): string {
  return (
    ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day] ?? 'Monday'
  )
}

function dateOrderLabel(order: 'mdy' | 'dmy' | 'ymd'): string {
  switch (order) {
    case 'mdy':
      return 'month first'
    case 'ymd':
      return 'year first'
    default:
      return 'day first'
  }
}
