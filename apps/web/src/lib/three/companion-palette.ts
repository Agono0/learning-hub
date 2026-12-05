/**
 * Fur colours for a companion, read from the catalog's `previewProps` so the
 * scene and the preview paint each animal the way the shop describes it
 * (spec 07/397). Before this, every companion fell back to the same brown coat.
 */
import { DEFAULT_MARKET_CATALOG } from '@learning-hub/core/world'

export interface CompanionPalette {
  bodyColor: string
  bellyColor: string
  emissive?: string
}

export const FALLBACK_COMPANION_PALETTE: CompanionPalette = {
  bodyColor: '#8d6e63',
  bellyColor: '#efebe9',
}

const HEX = /^#[0-9a-fA-F]{6}$/

function hex(value: unknown): string | undefined {
  return typeof value === 'string' && HEX.test(value) ? value : undefined
}

export function companionPalette(companionId: string): CompanionPalette {
  const item = DEFAULT_MARKET_CATALOG.find(
    (i) => i.id === companionId && i.category === 'companion',
  )
  const props = (item?.previewProps ?? {}) as Record<string, unknown>
  const body = hex(props.bodyColor)
  const belly = hex(props.bellyColor)
  const emissive = hex(props.emissive)
  return {
    bodyColor: body ?? FALLBACK_COMPANION_PALETTE.bodyColor,
    bellyColor: belly ?? FALLBACK_COMPANION_PALETTE.bellyColor,
    ...(emissive ? { emissive } : {}),
  }
}
