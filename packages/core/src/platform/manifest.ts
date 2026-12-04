/**
 * Learning HUB — install and manifest rules (PWS-002).
 *
 * The manifest that ships is `apps/web/public/manifest.webmanifest`. This
 * module owns the members that make install and launch accessible and the
 * checks that keep the shipped file honest: a language and direction, two
 * launcher shortcuts that stay inside the app's scope, maskable icons, and no
 * store links.
 *
 * Owner note: the file itself is static and is not generated here; the checks
 * run against its parsed content in a test.
 */

export const MANIFEST_PATH = '/manifest.webmanifest'

/** The two launcher shortcuts PWS-002 asks for. */
export const MANIFEST_SHORTCUTS = [
  { name: 'New capture', url: '/capture/share' },
  { name: 'Continue reading', url: '/reading/continue' },
] as const

export const REQUIRED_SIZES = ['192x192', '512x512'] as const

export interface ManifestIcon {
  src: string
  sizes: string
  type?: string
  purpose?: string
}

export interface WebAppManifest {
  name: string
  short_name: string
  start_url: string
  scope: string
  display: string
  background_color: string
  theme_color: string
  lang?: string
  dir?: 'ltr' | 'rtl' | 'auto'
  icons: ManifestIcon[]
  shortcuts?: { name: string; url: string }[]
  related_applications?: unknown[]
}

export interface ManifestFinding {
  code: string
}

/** Adds the members PWS-002 introduces, leaving everything else as it is. */
export function withAccessibleInstall(base: WebAppManifest): WebAppManifest {
  return {
    ...base,
    lang: base.lang ?? 'en',
    dir: base.dir ?? 'ltr',
    shortcuts: base.shortcuts ?? MANIFEST_SHORTCUTS.map((s) => ({ ...s })),
  }
}

export function checkManifest(manifest: WebAppManifest): ManifestFinding[] {
  const findings: ManifestFinding[] = []
  const required: (keyof WebAppManifest)[] = [
    'name',
    'short_name',
    'start_url',
    'scope',
    'display',
    'background_color',
    'theme_color',
  ]
  for (const field of required) {
    const value = manifest[field]
    if (typeof value !== 'string' || value.trim() === '') {
      findings.push({ code: `manifest_missing:${field}` })
    }
  }
  if (!manifest.lang) findings.push({ code: 'manifest_missing:lang' })
  if (!manifest.dir) findings.push({ code: 'manifest_missing:dir' })
  if (!Array.isArray(manifest.icons) || manifest.icons.length === 0) {
    findings.push({ code: 'manifest_missing:icons' })
  } else {
    for (const size of REQUIRED_SIZES) {
      if (!manifest.icons.some((icon) => icon.sizes === size)) {
        findings.push({ code: `manifest_icon_missing:${size}` })
      }
    }
    if (!manifest.icons.some((icon) => (icon.purpose ?? '').includes('maskable'))) {
      findings.push({ code: 'manifest_icon_not_maskable' })
    }
  }
  const shortcuts = manifest.shortcuts ?? []
  if (shortcuts.length < 2) findings.push({ code: 'manifest_shortcuts_count' })
  for (const shortcut of shortcuts) {
    if (!shortcut.url.startsWith(manifest.scope)) {
      findings.push({ code: `manifest_shortcut_scope:${shortcut.name}` })
    }
  }
  if (Array.isArray(manifest.related_applications) && manifest.related_applications.length > 0) {
    findings.push({ code: 'manifest_related_applications' })
  }
  return findings
}

/**
 * The status bar text colour against `theme_color`, for a light and a dark
 * system theme. PWS-002 rule 5 asks for 4.5 to 1 in both.
 */
export function themeContrast(
  themeColor: string,
  lightText: string,
  darkText: string,
  ratio: (a: string, b: string) => number,
): { light: number; dark: number } {
  return { light: ratio(lightText, themeColor), dark: ratio(darkText, themeColor) }
}
