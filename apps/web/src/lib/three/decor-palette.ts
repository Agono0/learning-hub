/**
 * The colour keys a decor catalog row may carry in `previewProps`, and the lookup
 * the scene and the preview pass to `createLowPolyDecor` (spec 07/403). Before
 * this both callers sent no palette, so the builder's hard coded colours were
 * the only colours a structure could ever show.
 */
import { DEFAULT_MARKET_CATALOG } from '@learning-hub/core/world'

/** Keys `createLowPolyDecor` reads through `colorOf`. */
export const DECOR_PALETTE_KEYS = ['color', 'glow', 'accentColor'] as const

export function decorPalette(itemId: string): Record<string, string> {
  const item = DEFAULT_MARKET_CATALOG.find((i) => i.id === itemId && i.category === 'decor')
  const props = (item?.previewProps ?? {}) as Record<string, unknown>
  const out: Record<string, string> = {}
  for (const key of DECOR_PALETTE_KEYS) {
    const v = props[key]
    if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) out[key] = v
  }
  return out
}
