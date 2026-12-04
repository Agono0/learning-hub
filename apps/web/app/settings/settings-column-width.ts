/**
 * Settings pages share one left edge and one outer gutter (the app shell's). Two widths exist, and
 * the wide one is for the four routes that are a table or a two-column runtime view, where the
 * reading width would cut columns off. Every other page is a reading page.
 */
export const WIDE_SETTINGS_ROUTES: readonly string[] = [
  '/settings/billing',
  '/settings/developer',
  '/settings/platform-intake',
  '/settings/platform-runtime',
]

export function settingsColumnClass(pathname: string | null): string {
  const path = (pathname ?? '').replace(/\/+$/, '')
  const wide = WIDE_SETTINGS_ROUTES.includes(path)
  return wide ? 'w-full max-w-5xl pb-6' : 'w-full max-w-3xl pb-6'
}
