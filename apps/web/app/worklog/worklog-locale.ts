'use client'

/**
 * The worklog page's translator.
 *
 * The route carries its own lane (`s3-worklog`, spec S3-18) rather than the whole English catalog:
 * `ensureLanes` fills that lane in after mount, and the translator reads a live view of the shared
 * catalog, so a lane that lands after this translator was built still resolves instead of staying a
 * key. The own layer in the view is empty because every word this page paints lives in the lane.
 */
import { useEffect } from 'react'
import type { Translator } from '@learning-hub/core/i18n'
import { ensureLanes, layerCatalogs } from '@learning-hub/core/i18n'
import { useStoredSetting } from '@/lib/settings-store'
import { announceLanesLoaded, useAppTranslator } from '@/lib/use-app-translator'
import { APP_WORKLOG_LANES } from './worklog-lanes'

/** One view per module, so the translator memo sees the same object on every render. */
const WORKLOG_CATALOGS = layerCatalogs({ en: {} })

export function useWorklogTranslator(): Translator {
  const locale = useStoredSetting<string>('language.locale')
  useEffect(() => {
    void ensureLanes(APP_WORKLOG_LANES)
      .then(announceLanesLoaded)
      .catch(() => {
        // A lane that will not load leaves its keys showing as keys, which is the catalog's
        // documented fallback, so there is nothing to recover and nothing to retry here.
      })
  }, [])
  return useAppTranslator(locale, WORKLOG_CATALOGS)
}
