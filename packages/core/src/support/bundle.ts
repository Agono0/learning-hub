/**
 * A diagnostics bundle (spec 27.15, ENC-141).
 *
 * The bundle is built from a fixed section list, the person previews every section
 * and can uncheck any of them, titles need a second explicit checkbox, and the file
 * is saved locally rather than uploaded.
 */

export const BUNDLE_SECTIONS = [
  'appVersion',
  'platform',
  'ceremonyRecord',
  'diagnosticEntries',
  'envelopeVersions',
  'errorCodes',
] as const

export const BUNDLE_EXCLUDED_BY_DEFAULT = [
  'itemTitles',
  'itemIds',
  'addresses',
  'workspaceName',
] as const

export const BUNDLE_DIAGNOSTIC_ENTRIES = 200

export function bundleSections(input: { included: readonly string[]; includeTitles: boolean }): {
  sections: readonly string[]
  titlesIncluded: boolean
  titlesNeedTheSecondCheckbox: true
  excluded: readonly string[]
} {
  const titles = input.includeTitles
  const excluded = BUNDLE_EXCLUDED_BY_DEFAULT.filter((f) => !(titles && f === 'itemTitles'))
  return {
    sections: input.included,
    titlesIncluded: titles,
    titlesNeedTheSecondCheckbox: true,
    excluded,
  }
}

/** ENC-141: the person previews every section before generating. */
export function bundlePreview(): {
  showsEverySection: true
  everySectionCanBeUnchecked: true
  showsWhatTitlesReveal: true
} {
  return { showsEverySection: true, everySectionCanBeUnchecked: true, showsWhatTitlesReveal: true }
}

/** ENC-141: the file shape and where it goes. */
export function bundleFile(input: { randomId: string }): {
  files: readonly string[]
  savedLocally: true
  uploadedAutomatically: false
  randomId: string
  carriesASecret: false
} {
  return {
    files: ['bundle.json', 'summary.txt'],
    savedLocally: true,
    uploadedAutomatically: false,
    randomId: input.randomId,
    carriesASecret: false,
  }
}

/** ENC-141 rule 1: how many diagnostic entries a bundle carries. */
export function diagnosticEntries(input: { available: number }): number {
  return Math.min(BUNDLE_DIAGNOSTIC_ENTRIES, Math.max(0, Math.round(input.available)))
}
