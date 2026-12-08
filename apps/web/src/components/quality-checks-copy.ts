/**
 * Words for the quality checks panel, owned by the `quality-checks` lane.
 *
 * They used to be a local `en`/`ar` pair here, which no lane could lint and which the translations
 * page could only list as unchecked copy. The strings now live in
 * `@learning-hub/core/i18n/catalogs/lanes/quality-checks` (English) and its `.ar` sibling; this
 * module is the view the panel reads, and it keeps the key names the panel uses.
 */
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/quality-checks'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/quality-checks.ar'

const PREFIX = 'qualityChecks.'

/** The lane's keys with the lane prefix off, which is the shape the panel reads. */
function short(map: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(map).map(([key, value]) => [
      key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key,
      value,
    ]),
  )
}

export type QualityCopyKey =
  | 'title'
  | 'intro'
  | 'pageHeading'
  | 'pageRun'
  | 'pageNone'
  | 'pageFound'
  | 'rule_img_alt'
  | 'rule_form_label'
  | 'rule_button_name'
  | 'rule_heading_order'
  | 'rule_tabindex_positive'
  | 'contrastHeading'
  | 'foreground'
  | 'background'
  | 'contrastIs'
  | 'contrastPass'
  | 'contrastFail'
  | 'contrastBad'
  | 'coverageHeading'
  | 'coverageRun'
  | 'coverageBusy'
  | 'coverageResult'
  | 'coverageMissing'
  | 'coverageMismatch'
  | 'coverageOrphans'
  | 'coverageFail'
  | 'fixturesHeading'
  | 'fixturesOk'
  | 'fixturesProblems'

export const QUALITY_COPY: Record<'en' | 'ar', Record<QualityCopyKey, string>> = {
  en: short(laneEn) as Record<QualityCopyKey, string>,
  ar: short(laneAr) as Record<QualityCopyKey, string>,
}

/** How many keys the coverage lists print before they stop. The panel slices with this. */
export const COVERAGE_LIST_LIMIT = 15

/** The missing-keys label, with the limit read from the one place that applies it. */
export function coverageMissingLabel(lang: 'en' | 'ar'): string {
  return QUALITY_COPY[lang].coverageMissing.replace('{n}', String(COVERAGE_LIST_LIMIT))
}
