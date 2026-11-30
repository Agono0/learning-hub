/**
 * DOM half of the appearance applier, kept free of React so it can be tested
 * with a plain stand-in for `<html>`.
 */
import {
  ROOT_ATTRIBUTES,
  ROOT_PROPERTIES,
  diffRootState,
  resolveRootState,
  type OsPreferences,
  type RootState,
} from '@learning-hub/core'

/** The parts of an element the applier touches. `document.documentElement` satisfies it. */
export interface RootLike {
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
  style: { setProperty(name: string, value: string): void; removeProperty(name: string): unknown }
}

/** Raw stored values for the five appearance settings. */
export interface StoredAppearance {
  fontScale: unknown
  editorWidth: unknown
  reducedMotion: unknown
  reducedTransparency: unknown
  increasedContrast: unknown
}

/** Resolve and write only what changed. Returns the state to pass in next time. */
export function applyAppearance(
  root: RootLike,
  prev: RootState | null,
  stored: StoredAppearance,
  os: OsPreferences,
): RootState {
  const next = resolveRootState(stored, os)
  const diff = diffRootState(prev, next)
  for (const [k, v] of Object.entries(diff.attributes)) root.setAttribute(k, v)
  for (const [k, v] of Object.entries(diff.properties)) root.style.setProperty(k, v)
  return next
}

/** Remove everything the applier wrote. */
export function clearAppearance(root: RootLike): void {
  for (const a of ROOT_ATTRIBUTES) root.removeAttribute(a)
  for (const p of ROOT_PROPERTIES) root.style.removeProperty(p)
}
