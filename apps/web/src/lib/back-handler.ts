/**
 * Back handling for the web build and the Android shell (spec 25, PLAT-008).
 *
 * The order itself lives in `@learning-hub/core/platform-back` so the shell and the web build can
 * never disagree. This module only reads the current context and routes the action, and it stays
 * out of the way when nothing owns the press: the web build keeps browser back (PLAT-008 rule 5).
 */
import {
  backAction,
  backNeedsConfirm,
  type BackAction,
  type BackContext,
} from '@learning-hub/core/platform-back'

export interface BackDecision {
  action: BackAction
  /** True when the action must ask before anything is lost (rules 3 and 4). */
  confirm: boolean
}

/** What a back press means right now. Pure: callers pass the context they can observe. */
export function resolveBack(context: BackContext): BackDecision {
  const action = backAction(context)
  return { action, confirm: backNeedsConfirm(action) }
}

/** The subset of `window` this module needs, so a test can pass a plain object. */
export interface BackEventTarget {
  addEventListener(type: 'popstate', listener: () => void): void
  removeEventListener(type: 'popstate', listener: () => void): void
}

export interface BackHandlerOptions {
  read: () => BackContext
  /** Return true when the action was handled here; false lets the browser pop normally. */
  onAction: (decision: BackDecision) => boolean
  target?: BackEventTarget
}

/**
 * Listens for the platform's back event and routes it through the documented order. Returns an
 * uninstall function. With no target (server render) it installs nothing.
 */
export function installBackHandler(options: BackHandlerOptions): () => void {
  const target = options.target
  if (!target) return () => {}
  const listener = (): void => {
    options.onAction(resolveBack(options.read()))
  }
  target.addEventListener('popstate', listener)
  return () => target.removeEventListener('popstate', listener)
}
