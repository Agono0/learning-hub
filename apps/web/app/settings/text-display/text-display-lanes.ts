/**
 * Lane manifest for the text-display surface (spec 23 original ideas). The
 * surface-lanes gate reads this list: every catalog key the surface paints
 * must come from these lanes, the eager lanes, or the legacy catalog.
 */
export const TEXT_DISPLAY_LANES = ['l23-original-ideas'] as const
