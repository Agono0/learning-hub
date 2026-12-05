/** Named spacing and surface pairs, never user-provided CSS (DSG-9200/9300). */
export const BLOCK_SPACING = ['compact', 'comfortable', 'spacious'] as const
export type BlockSpacing = (typeof BLOCK_SPACING)[number]
export const BLOCK_SURFACES = ['page', 'raised', 'quiet'] as const
export type BlockSurface = (typeof BLOCK_SURFACES)[number]
export interface BlockAppearance {
  padding: BlockSpacing
  surface: BlockSurface
}
export function blockAppearance(raw: Record<string, unknown> = {}): BlockAppearance {
  return {
    padding: BLOCK_SPACING.includes(raw.padding as BlockSpacing)
      ? (raw.padding as BlockSpacing)
      : 'comfortable',
    surface: BLOCK_SURFACES.includes(raw.surface as BlockSurface)
      ? (raw.surface as BlockSurface)
      : 'page',
  }
}
export const BLOCK_PADDING_CLASSES: Record<BlockSpacing, string> = {
  compact: 'p-2 sm:p-3',
  comfortable: 'p-3 sm:p-4',
  spacious: 'p-4 sm:p-6',
}
export const PAGE_GAP_CLASSES: Record<BlockSpacing, string> = {
  compact: 'gap-2',
  comfortable: 'gap-4',
  spacious: 'gap-6',
}
/** Paint and text travel together; no separate text colour can be stored. */
export const BLOCK_SURFACE_PAIRS = {
  light: {
    page: {
      background: '--n-50',
      body: '--text-body',
      muted: '--text-secondary',
      heading: '--text-strong',
    },
    raised: {
      background: 'white',
      body: '--text-body',
      muted: '--text-secondary',
      heading: '--text-strong',
    },
    quiet: {
      background: '--n-100',
      body: '--text-body',
      muted: '--text-secondary',
      heading: '--text-strong',
    },
  },
  dark: {
    page: {
      background: '--hub-bg',
      body: '--text-body',
      muted: '--text-secondary',
      heading: '--text-strong',
    },
    raised: {
      background: '--hub-panel',
      body: '--text-body',
      muted: '--text-secondary',
      heading: '--text-strong',
    },
    quiet: {
      background: '--hub-panel-2',
      body: '--text-body',
      muted: '--text-secondary',
      heading: '--text-strong',
    },
  },
} as const
