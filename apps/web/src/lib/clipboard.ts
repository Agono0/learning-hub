/**
 * Copy, share and import through the best available web API (spec 25, PLAT-087).
 *
 * The decision table is `@learning-hub/core/platform-back` (`planClipboardWrite`, `planShare`), and
 * the payload rules for rich text, sensitive kinds and denied writes come from
 * `@learning-hub/core/platform-input`. This file only talks to the browser, with every dependency
 * injectable so the behavior is testable outside a DOM.
 */
import {
  planClipboardWrite,
  planShare,
  type CopyCapabilities,
  type CopyPlan,
} from '@learning-hub/core/platform-back'
import { planCopy } from '@learning-hub/core/platform-input'

export type CopyKind = 'ordinary' | 'pairing-code' | 'recovery-code'

export interface ClipboardDeps {
  capabilities: CopyCapabilities
  writeText?: (text: string) => Promise<void>
  writeRich?: (text: string, html: string) => Promise<void>
  share?: (text: string) => Promise<void>
  /** Timer used to clear a secret; defaults to setTimeout. */
  setTimer?: (fn: () => void, ms: number) => unknown
  now?: () => number
}

export interface CopyOutcome {
  wrote: 'rich' | 'plain' | 'none'
  /** The fallback the UI must offer when nothing was written (PLAT-087 rule 1). */
  fallback: 'selection-prompt' | 'manual-paste' | null
  /** When the secret will be cleared, if a clear was scheduled. */
  clearsInMs: number | null
}

/** Reads what this browser can do, without guessing: an absent API is reported absent. */
export function readCapabilities(scope?: {
  navigator?: { clipboard?: { writeText?: unknown }; share?: unknown }
}): CopyCapabilities {
  const nav = scope?.navigator ?? (typeof navigator === 'undefined' ? undefined : navigator)
  const clipboard = nav?.clipboard
  return {
    asyncClipboard: typeof clipboard?.writeText === 'function',
    richClipboard: typeof clipboard?.writeText === 'function',
    webShare: typeof nav?.share === 'function',
  }
}

/** The plan for one copy, without touching the browser. */
export function planFor(kind: CopyKind, capabilities: CopyCapabilities): CopyPlan {
  return planClipboardWrite(kind, capabilities)
}

/**
 * Writes text and, for a secret, schedules the clear the platform allows (PLAT-087 rule 1). When
 * no write API exists the caller gets the fallback to show instead of a silent failure.
 */
export async function copyText(
  text: string,
  kind: CopyKind,
  deps: ClipboardDeps,
): Promise<CopyOutcome> {
  const plan = planFor(kind, deps.capabilities)
  if (plan.fallback || !deps.writeText) {
    return { wrote: 'none', fallback: plan.fallback ?? 'selection-prompt', clearsInMs: null }
  }
  const payload = planCopy(text, plan.payload === 'rich', undefined)
  try {
    if (plan.payload === 'rich' && deps.writeRich) await deps.writeRich(text, payload.text)
    else await deps.writeText(text)
  } catch {
    // A denied write is a supported state, not an error (PLAT-087 rule 1).
    return { wrote: 'none', fallback: 'manual-paste', clearsInMs: null }
  }
  if (plan.clearAfterMs && deps.setTimer && deps.writeText) {
    const write = deps.writeText
    deps.setTimer(() => void write(''), plan.clearAfterMs)
  }
  return { wrote: plan.payload, fallback: null, clearsInMs: plan.clearAfterMs }
}

/** Share sheet where present, copy otherwise, and a copy fallback when share is refused. */
export async function shareOrCopy(
  text: string,
  deps: ClipboardDeps,
): Promise<'shared' | 'copied' | 'unavailable'> {
  const plan = planShare(deps.capabilities)
  if (plan.strategy === 'share-sheet' && deps.share) {
    try {
      await deps.share(text)
      return 'shared'
    } catch {
      // The user dismissed the sheet or the browser refused; copy instead (rule 3).
    }
  }
  const outcome = await copyText(text, 'ordinary', deps)
  return outcome.wrote === 'none' ? 'unavailable' : 'copied'
}

/** What `writeClipboardText` talks to. Injectable so the outcomes are testable without a DOM. */
export interface ClipboardScope {
  navigator?: { clipboard?: { writeText?: (text: string) => Promise<void> } }
  /** Legacy copy used when the async API is absent (plain-http origins) or refuses. */
  legacyCopy?: (text: string) => boolean
}

function legacyCopyViaSelection(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  try {
    area.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
  }
}

/**
 * Copies plain text and says whether it landed. Resolves `true` only after the write settled, and
 * `false` when there is no clipboard (`navigator.clipboard` is undefined on an insecure origin such
 * as a LAN http address) or the browser refused it. It never throws, so a caller shows "Copied"
 * only on `true` and a failure notice on `false`.
 */
export async function writeClipboardText(text: string, scope?: ClipboardScope): Promise<boolean> {
  const nav = scope?.navigator ?? (typeof navigator === 'undefined' ? undefined : navigator)
  const write = nav?.clipboard?.writeText
  if (typeof write === 'function') {
    try {
      await write.call(nav?.clipboard, text)
      return true
    } catch {
      // Denied or no permission in this webview: try the selection copy before giving up.
    }
  }
  try {
    return (scope?.legacyCopy ?? legacyCopyViaSelection)(text)
  } catch {
    return false
  }
}
