/**
 * Action runner (VTB-320). Executes the plans the core registry validated, on this device only:
 * navigating inside the app, opening an external link after a first-time confirmation per
 * address, and starting a review through the app's own review path. Nothing here sends data off
 * the device, and no plan can delete learner data because the registry has no such action.
 */
import type { ActionPlan } from '@learning-hub/core/template-runtime/actions'
import {
  needsLinkConfirmation,
  pruneTemplateLinkConfirmations,
  templateLinkConfirmationKey,
} from '@learning-hub/core/template-runtime/actions'

const CONFIRMED_LINKS_KEY = 'learning-hub.template-links.v1'

export function readConfirmedLinks(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = window.localStorage.getItem(CONFIRMED_LINKS_KEY)
    const list = raw ? (JSON.parse(raw) as unknown) : []
    return new Set(
      Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [],
    )
  } catch {
    return new Set()
  }
}

export function rememberConfirmedLink(templateId: string, url: string): void {
  try {
    const next = new Set(readConfirmedLinks())
    next.add(templateLinkConfirmationKey(templateId, url))
    window.localStorage.setItem(CONFIRMED_LINKS_KEY, JSON.stringify([...next]))
  } catch {
    // confirmation is per device; a storage failure just asks again
  }
}

/**
 * Forget the confirmations of one template for addresses it no longer uses, so an update that
 * changes an address asks again (VTB-360 rule 2). Other templates keep theirs.
 */
export function pruneConfirmedLinks(templateId: string, currentUrls: readonly string[]): void {
  try {
    const current = readConfirmedLinks()
    const next = pruneTemplateLinkConfirmations(templateId, currentUrls, current)
    if (next.size === current.size) return
    window.localStorage.setItem(CONFIRMED_LINKS_KEY, JSON.stringify([...next]))
  } catch {
    // a storage failure keeps the old entries; the learner is asked again for a new address
  }
}

export type ActionOutcome =
  | { kind: 'navigated'; pageId: string }
  | { kind: 'link-opened'; url: string }
  | { kind: 'needs-confirmation'; templateId: string; url: string }
  | { kind: 'review-started'; scope: string }
  | { kind: 'focus-started'; minutes: number }
  | { kind: 'variable-set'; id: string; value: unknown }
  | { kind: 'variable-toggled'; id: string }
  | { kind: 'done-marked'; itemId: string }
  | { kind: 'blueprint-opened'; ref: string }

export interface ActionContext {
  /** Move the learner to another page of the template. */
  navigate?: (pageId: string) => void
  /** Start a review session through the app's normal review path (VTB-320 rule 4). */
  startReview?: (scope: string) => void
  startFocus?: (minutes: number) => void
  setVariable?: (id: string, value: unknown) => void
  toggleVariable?: (id: string) => void
  markDone?: (itemId: string) => void
  openBlueprint?: (ref: string) => void
  /** Injected for tests; defaults to opening a new tab with noopener. */
  openWindow?: (url: string) => void
}

/** Run one validated plan. An external link the learner has not confirmed is not opened. */
export function runAction(plan: ActionPlan, ctx: ActionContext = {}): ActionOutcome {
  switch (plan.kind) {
    case 'navigate':
      ctx.navigate?.(plan.pageId)
      return { kind: 'navigated', pageId: plan.pageId }
    case 'open-link': {
      if (
        plan.needsConfirmation &&
        needsLinkConfirmation(plan.templateId, plan.url, readConfirmedLinks())
      )
        return { kind: 'needs-confirmation', templateId: plan.templateId, url: plan.url }
      const open = ctx.openWindow ?? ((url: string) => window.open(url, '_blank', 'noopener'))
      open(plan.url)
      return { kind: 'link-opened', url: plan.url }
    }
    case 'start-review':
      ctx.startReview?.(plan.scope)
      return { kind: 'review-started', scope: plan.scope }
    case 'start-focus':
      ctx.startFocus?.(plan.minutes)
      return { kind: 'focus-started', minutes: plan.minutes }
    case 'set-variable':
      ctx.setVariable?.(plan.id, plan.value)
      return { kind: 'variable-set', id: plan.id, value: plan.value }
    case 'toggle-variable':
      ctx.toggleVariable?.(plan.id)
      return { kind: 'variable-toggled', id: plan.id }
    case 'mark-done':
      ctx.markDone?.(plan.itemId)
      return { kind: 'done-marked', itemId: plan.itemId }
    case 'open-blueprint':
      ctx.openBlueprint?.(plan.ref)
      return { kind: 'blueprint-opened', ref: plan.ref }
  }
}
