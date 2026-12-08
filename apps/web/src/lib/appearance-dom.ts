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
} from '@learning-hub/core/settings/appearance'

/** The parts of an element the applier touches. `document.documentElement` satisfies it. */
export interface RootLike {
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
  style: { setProperty(name: string, value: string): void; removeProperty(name: string): unknown }
}

/** Raw stored values for the appearance settings the applier writes. */
export interface StoredAppearance {
  fontScale: unknown
  /**
   * Arabic face choice (THM-004); device-scoped and never synced. Optional so a
   * caller that only deals in the five SET-021 settings still type-checks; the
   * applier always passes it, and a missing value resolves to the default.
   */
  arabicFace?: unknown
  editorWidth: unknown
  reducedMotion: unknown
  reducedTransparency: unknown
  increasedContrast: unknown
  /**
   * Reading typography and the text floor (`settings/typography.ts`). Core's `AppearanceInput`
   * declares them and `resolveRootState` reads them; this mirror was written before they were
   * passed at the call site, so the applier's own object literal failed to type-check. Optional
   * because a missing value resolves to the default, exactly as core treats it.
   */
  readingLeading?: unknown
  readingMeasure?: unknown
  readingAlign?: unknown
  letterSpacing?: unknown
  paragraphSpacing?: unknown
  hyphenation?: unknown
  minTextFloorPx?: unknown
  imageDimming?: unknown
  /**
   * Live captions and screen-reader hints (L3 a11y settings). Core's `AppearanceInput` declares
   * both and the registry writes `data-lh-captions` / `data-lh-sr-hints` from them; this mirror was
   * written before the applier read them, so the applier's own object literal failed to type-check.
   * Optional for the same reason as the reading-typography fields: a missing value resolves to the
   * default.
   */
  captions?: unknown
  srHints?: unknown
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
