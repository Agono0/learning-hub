/**
 * The quick capture box as one decision (spec 17.02, QCP-001 to QCP-012).
 *
 * The box on `/inbox` asks four separate modules what to do and then has to show one coherent
 * thing: what the paste is, which way the field reads, whether a limit holds it, and whether the
 * entry point it was opened from may take it at all. Doing that in the component would put the
 * order of those questions in JSX, where a later screen would answer them in a different order.
 * So the order lives here:
 *
 * 1. the entry point first, because a lock screen sheet refuses a photo before any other question
 *    matters (QCP-007 rule 1);
 * 2. then the detection and the person's override (QCP-002 rule 3);
 * 3. then the direction, which follows the text and never the keyboard (QCP-006 rule 1);
 * 4. then the limits, which hold the text rather than discard it (QCP-010 rule 4).
 *
 * Pure: nothing here reads storage, a clock or the network. The caller passes the counters and
 * the clock, and gets a view it can render and a body it can save.
 */
import {
  detectCaptureType,
  overrideKind,
  fileRefusalMessage,
  type CaptureKind,
  type Detection,
} from './detect'
import {
  fieldDirection,
  overriddenDirection,
  runsOf,
  isolateUrls,
  storedText,
  type Direction,
  type MixedRun,
} from './bidi'
import { captureLimit, type CaptureCounters, type CaptureLimitDecision } from './limits'
import { captureMode, lockScreenRefusal, type CaptureEntry, type CaptureMode } from './lock-capture'

export interface QuickCaptureInput {
  /** What is in the field right now, exactly as typed or pasted. */
  text: string
  /** The interface direction, used only when the text has no strong character. */
  interfaceDirection: Direction
  /** A per note direction override, or null to follow the text (QCP-006 rule 5). */
  directionOverride: Direction | null
  /** The kind the person picked, or null to keep the detection (QCP-002 rule 3). */
  kindOverride: CaptureKind | null
  /** True when an image is attached or pasted. */
  hasImage: boolean
  /** The attached file's size, or null when nothing is attached. */
  fileBytes: number | null
  /** True when a recording is already running. A recording never starts by itself (QCP-002 rule 5). */
  recordingStarted: boolean
  counters: CaptureCounters
  /** Where the box was opened from. */
  entry: CaptureEntry
  /** Whether this device has a lock screen action at all (QCP-007 rule 5). */
  lockScreenSupported: boolean
}

export interface QuickCaptureView {
  mode: CaptureMode
  detection: Detection
  kind: CaptureKind
  kindOverridden: boolean
  direction: Direction
  directionOverridden: boolean
  /** The text to show, with a URL inside a sentence isolated so it cannot reorder it (QCP-006 rule 4). */
  displayText: string
  /** One entry per direction run, for the mixed-direction strip (QCP-006 rule 2). */
  runs: readonly MixedRun[]
  /** True when the paste mixes directions and the strip is worth showing. */
  mixed: boolean
  limit: CaptureLimitDecision
  /** What the refusal says, when the attached file is over the limit (QCP-002 rule 4). */
  refusal: { template: string; limitBytes: number } | null
  /** A kind this entry point cannot take, with the line that says why (QCP-007 rule 1). */
  entryRefusal: { template: string } | null
  /** The body to store: logical order, unchanged, so a paragraph is saved once (QCP-006 rule 3). */
  body: string
  /** The URL to attach, when the item is a link. */
  sourceUrl: string | null
  /** True when Capture may run. A held text is never thrown away, it just cannot be saved yet. */
  canSave: boolean
}

const URL_ONLY = /^(?:https?:\/\/|www\.)\S+$/i

/** QCP-001 to QCP-012 in one pass; see the file header for why the order is fixed. */
export function quickCaptureView(input: QuickCaptureInput): QuickCaptureView {
  const mode = captureMode(input.entry, input.lockScreenSupported)
  const detection = detectCaptureType({
    text: input.text,
    hasImage: input.hasImage,
    fileBytes: input.fileBytes,
    recordingStarted: input.recordingStarted,
  })
  const picked = input.kindOverride ?? detection.kind
  const overridden = overrideKind(detection, picked)

  const detectedDirection = fieldDirection(input.text, input.interfaceDirection)
  const direction = overriddenDirection(detectedDirection, input.directionOverride)

  // The entry point refuses a kind it cannot take before any limit is considered: a lock screen
  // sheet that cannot hold a photo should say so, not say the photo is too large.
  const entryRefusal: { allowed: boolean; template: string | null } = mode.allowedKinds.includes(
    overridden.kind,
  )
    ? { allowed: true, template: null }
    : lockScreenRefusal(overridden.kind)
  const refusal =
    detection.refusal === null || entryRefusal.allowed === false
      ? null
      : fileRefusalMessage(detection.refusal.limitBytes)
  const limit = captureLimit(input.counters, overridden.kind)
  const body = storedText(input.text)
  const runs = runsOf(input.text)

  return {
    mode,
    detection,
    kind: overridden.kind,
    kindOverridden: overridden.overridden,
    direction: direction.direction,
    directionOverridden: direction.overridden,
    displayText: isolateUrls(input.text),
    runs,
    mixed: runs.filter((run) => run.direction !== null).length > 1,
    limit,
    refusal,
    entryRefusal:
      entryRefusal.allowed === false && entryRefusal.template !== null
        ? { template: entryRefusal.template }
        : null,
    body,
    sourceUrl:
      overridden.kind === 'link' && URL_ONLY.test(input.text.trim()) ? input.text.trim() : null,
    canSave:
      body.trim() !== '' &&
      limit.kind !== 'wait' &&
      // Under the storage floor only text is accepted, so a photo or a file has nothing to save.
      !(limit.kind === 'allowed' && limit.textOnly && overridden.kind !== 'text') &&
      refusal === null &&
      entryRefusal.allowed !== false &&
      mode.visible,
  }
}

/**
 * The body the capture route takes (QCP-002 rules 1 and 2): a link carries its URL, anything else
 * carries only text, and a URL that sits inside a sentence stays text.
 */
export function quickCapturePayload(view: QuickCaptureView): { text: string; sourceUrl?: string } {
  return view.sourceUrl === null
    ? { text: view.body }
    : { text: view.body, sourceUrl: view.sourceUrl }
}
