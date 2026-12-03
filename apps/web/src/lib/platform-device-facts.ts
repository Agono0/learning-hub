/**
 * @file platform-device-facts.ts
 * @description What this device is, and what the platform layer decided about it (spec 25, T4).
 *
 * Pure: the browser reports the signals, and this file answers with the rules the platform modules
 * already own, so the settings panel states a decision instead of restating a rule. Nothing here
 * reads the device and nothing is stored or sent; the panel collects the signals and hands them in.
 */
import {
  CACHE_FREE_SPACE_CAP_RATIO,
  DEVICE_CLASS_SIGNALS,
  PREFETCH_STOP_FREE_BYTES,
  RAM_FLOOR_GB,
  cacheCeilingBytes,
  largeFileLoading,
  prefetchAllowed,
  shedAtLevel,
} from '@learning-hub/core/platform-low-resource'
import {
  COLLAPSE_PRIORITY,
  TOUCH_TARGET_MIN_PT,
  pointerModeTargets,
} from '@learning-hub/core/platform-large-screen'
import {
  MAX_TEXT_SCALE_PERCENT,
  fontStack,
  layoutSurvivesTextScale,
} from '@learning-hub/core/platform-fonts'
import { PERMISSION_IDS, canPrompt } from '@learning-hub/core/platform-permissions'
import { passkeySurface, webviewPolyfillAllowed } from '@learning-hub/core/platform-passkeys'
import { previewDecision } from '@learning-hub/core/platform-media'

/** The signals a browser will tell us about, and nothing it will not. */
export interface DeviceSignals {
  /** `navigator.deviceMemory` in GB, or null where the browser withholds it. */
  memoryGb: number | null
  /** `navigator.hardwareConcurrency`, or null where it is withheld. */
  cores: number | null
  /** Free bytes from `navigator.storage.estimate()`, or null when it is unavailable. */
  freeBytes: number | null
  /** Viewport width in CSS pixels. */
  viewportPx: number
  /** Whether the primary pointer is fine (a mouse or trackpad). */
  pointerFine: boolean
  /** Text scale the person is using, as a percentage of default. */
  textScalePercent: number
  /** Platform family, as `passkeySurface` distinguishes them. */
  platform: 'ios' | 'macos' | 'android' | 'desktop' | 'web'
  /** Whether the platform can preview the item's image format. */
  imageFormatSupported: boolean
}

/** One line of the answer: what was decided, and which rule decided it. */
export interface DeviceFact {
  key: string
  label: string
  value: string
  rule: string
}

const NARROW_VIEWPORT_PX = 768

function gigabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

/** True when the device is at or under the RAM floor the platform targets (PLAT-506 rule 1). */
export function isLowResource(signals: DeviceSignals): boolean {
  return signals.memoryGb !== null && signals.memoryGb < RAM_FLOOR_GB
}

/**
 * The answer, in the order a person reads it: what the device is, what the platform does about it,
 * and what it will ask permission for.
 */
export function deviceFacts(signals: DeviceSignals): DeviceFact[] {
  const low = isLowResource(signals)
  const facts: DeviceFact[] = [
    {
      key: 'class',
      label: 'Device class',
      value: low
        ? `low-resource, under the ${RAM_FLOOR_GB} GB floor`
        : signals.memoryGb === null
          ? `standard (memory withheld; measured from ${DEVICE_CLASS_SIGNALS.join(', ')})`
          : `standard, ${signals.memoryGb} GB reported`,
      rule: 'PLAT-506 rule 1, PLAT-776 rule 1',
    },
    {
      key: 'large-files',
      label: 'Large files',
      value:
        largeFileLoading(low) === 'stream'
          ? 'streamed, never loaded whole'
          : 'loaded whole, then released',
      rule: 'PLAT-506 rule 3',
    },
    {
      key: 'shed',
      label: 'Under memory pressure',
      value: `shed ${shedAtLevel(low ? 2 : 1).join(', then ')}`,
      rule: 'PLAT-771 rule 1',
    },
    {
      key: 'collapse',
      label: 'When the window narrows',
      value: `collapses ${COLLAPSE_PRIORITY.join(', then ')}`,
      rule: 'PLAT-612 rule 3',
    },
    {
      key: 'targets',
      label: 'Touch targets',
      value:
        pointerModeTargets(signals.pointerFine) === 'pointer-fine'
          ? 'pointer-sized, touch still at least ' + TOUCH_TARGET_MIN_PT + 'pt'
          : `touch-first, at least ${TOUCH_TARGET_MIN_PT}pt`,
      rule: 'PLAT-615 rule 2',
    },
    {
      key: 'text-scale',
      label: 'Text scale',
      value: layoutSurvivesTextScale(signals.textScalePercent)
        ? `${signals.textScalePercent}% of default, layout holds`
        : `${signals.textScalePercent}% is past the ${MAX_TEXT_SCALE_PERCENT}% the layout is built for; content scrolls`,
      rule: 'PLAT-291 rule 2',
    },
    {
      key: 'fonts',
      label: 'Fonts',
      value: `${fontStack('ui')} for text, ${fontStack('code')} for codes`,
      rule: 'PLAT-290 rule 1',
    },
    {
      key: 'preview',
      label: 'Image preview',
      value:
        previewDecision(signals.imageFormatSupported) === 'preview'
          ? 'previewed in place'
          : 'shown as a placeholder, with download and open-elsewhere',
      rule: 'PLAT-360 rule 2',
    },
    {
      key: 'passkeys',
      label: 'Passkeys',
      value: `${passkeySurface(signals.platform)}, ${
        webviewPolyfillAllowed() ? 'polyfilled' : 'no polyfill'
      }`,
      rule: 'PLAT-390 rule 2',
    },
    {
      key: 'prompts',
      label: 'Permissions asked in context',
      value: `${PERMISSION_IDS.filter(canPrompt).length} of ${
        PERMISSION_IDS.length
      } can be asked; the rest are opened in system settings`,
      rule: 'PLAT-927',
    },
  ]

  if (signals.freeBytes !== null) {
    facts.splice(3, 0, {
      key: 'cache',
      label: 'Cache ceiling',
      value: `${gigabytes(cacheCeilingBytes(signals.freeBytes))} of ${gigabytes(
        signals.freeBytes,
      )} free (${Math.round(CACHE_FREE_SPACE_CAP_RATIO * 100)}%)`,
      rule: 'PLAT-772 rule 2',
    })
    facts.splice(4, 0, {
      key: 'prefetch',
      label: 'Prefetching',
      value: prefetchAllowed(signals.freeBytes)
        ? 'allowed'
        : `stopped below ${gigabytes(PREFETCH_STOP_FREE_BYTES)} free`,
      rule: 'PLAT-511 rule 3',
    })
  }

  if (signals.cores !== null) {
    facts.splice(1, 0, {
      key: 'cores',
      label: 'Processor cores',
      value: String(signals.cores),
      rule: 'PLAT-776 rule 1',
    })
  }

  return facts
}

/** The same answer as one block of text, for pasting into a report. */
export function deviceSummary(signals: DeviceSignals): string {
  const lines = deviceFacts(signals).map((fact) => `${fact.label}: ${fact.value} (${fact.rule})`)
  return ['This device, as the platform layer reads it:', ...lines].join('\n')
}

/** Whether the window is narrow enough that secondary panels collapse first (PLAT-612 rule 3). */
export function isNarrow(viewportPx: number): boolean {
  return viewportPx < NARROW_VIEWPORT_PX
}
