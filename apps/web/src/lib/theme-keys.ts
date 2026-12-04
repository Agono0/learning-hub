/**
 * The storage key the theme preference lives under, alone in its own module.
 *
 * `ThemeSync` owns applying a theme and carries the query client and the core barrel with it, so a
 * surface that only needs to know whether a theme was chosen on this device imports this instead.
 * The key is also written by the init script in `app/layout.tsx`; both read the same string.
 */
export const THEME_STORAGE_KEY = 'lh-theme'
