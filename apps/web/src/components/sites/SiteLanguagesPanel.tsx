'use client'

/**
 * The site's languages (spec 14.121 MSL-001/MSL-002): which languages the site
 * publishes in, which one is primary, what each page's language is, the page it
 * pairs with in another language, and the pages still missing a counterpart.
 *
 * The sheet never guesses. A page's language starts as "not set" rather than
 * English, a counterpart is offered only among pages that really are in another
 * language (a counterpart in the same language is a duplicate, not a
 * translation), and the gap list is quiet on a site that publishes in one
 * language, because such a site never promised a translation.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { languageOwnName } from '@learning-hub/core/sites'
import type { Translator } from '@learning-hub/core/i18n/index'
import { Badge, Button, Callout, SelectField, TextField, Toggle } from '@/ui'
import { sitesApi, type SiteLanguageReportView } from '@/lib/sites-api'
import './sites-lane-catalogs'

export function SiteLanguagesPanel({ t, siteId }: { t: Translator['t']; siteId: string }) {
  const [report, setReport] = useState<SiteLanguageReportView | null>(null)
  const [error, setError] = useState(false)
  const [adding, setAdding] = useState('')

  const load = useCallback(() => {
    sitesApi.languages(siteId).then(setReport, () => setError(true))
  }, [siteId])
  useEffect(load, [load])

  // Every change answers with the whole report, so the sheet never keeps a
  // second copy of the truth: the gap list moves the moment a counterpart lands.
  const apply = (patch: Parameters<typeof sitesApi.setLanguages>[1]) => {
    sitesApi.setLanguages(siteId, patch).then(setReport, () => setError(true))
  }

  if (error) return <Callout tone="danger">{t('l7.common.error')}</Callout>
  if (!report) return <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>

  const name = (code: string) => languageOwnName(code)
  const multi = report.languages.length > 1
  const addCode = adding.trim().toLowerCase()

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium">{t('l7.sites.lang.title')}</h3>
      <p className="text-xs text-tertiary">{t('l7.sites.lang.hint')}</p>
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label={t('l7.sites.lang.add')}
          hint={t('l7.sites.lang.add.hint')}
          value={adding}
          onChange={(e) => setAdding(e.target.value)}
        />
        <Button
          disabled={addCode.length < 2 || report.languages.includes(addCode)}
          onClick={() => {
            apply({ languages: [...report.languages, addCode] })
            setAdding('')
          }}
        >
          {t('l7.sites.lang.add')}
        </Button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {report.languages.map((code) => (
          <li
            key={code}
            className="flex items-center gap-2 rounded border border-subtle px-2 py-1 text-xs"
          >
            <span>{name(code)}</span>
            {code === report.primaryLanguage && <Badge>{t('l7.sites.lang.primary')}</Badge>}
            {multi && code !== report.primaryLanguage && (
              <Button
                variant="ghost"
                onClick={() => apply({ languages: report.languages.filter((c) => c !== code) })}
              >
                {t('l7.sites.lang.remove')}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {multi ? (
        <SelectField
          label={t('l7.sites.lang.primary')}
          hint={t('l7.sites.lang.primary.hint')}
          value={report.primaryLanguage}
          onChange={(e) => apply({ primaryLanguage: e.target.value })}
        >
          {report.languages.map((code) => (
            <option key={code} value={code}>
              {name(code)}
            </option>
          ))}
        </SelectField>
      ) : (
        <p className="text-xs text-tertiary">{t('l7.sites.lang.single')}</p>
      )}
      {multi && (
        <section className="space-y-2">
          {report.pages.map((page) => {
            // Only a page that is really in another language can answer for this one.
            const others = report.pages.filter(
              (other) =>
                other.pageId !== page.pageId &&
                other.language !== '' &&
                other.language !== page.language,
            )
            return (
              <div key={page.pageId} className="space-y-1 rounded border border-subtle p-2">
                <p className="text-sm font-medium">{page.title || page.pageId}</p>
                <SelectField
                  label={t('l7.sites.lang.page.language')}
                  value={page.language}
                  onChange={(e) =>
                    apply({ page: { pageId: page.pageId, language: e.target.value } })
                  }
                >
                  <option value="">{t('l7.sites.lang.page.none')}</option>
                  {report.languages.map((code) => (
                    <option key={code} value={code}>
                      {name(code)}
                    </option>
                  ))}
                </SelectField>
                <SelectField
                  label={t('l7.sites.lang.page.counterpart')}
                  value={page.counterpartPageId ?? ''}
                  onChange={(e) =>
                    apply({
                      page: {
                        pageId: page.pageId,
                        counterpartPageId: e.target.value === '' ? null : e.target.value,
                      },
                    })
                  }
                >
                  <option value="">{t('l7.sites.lang.page.counterpart.none')}</option>
                  {others.map((other) => (
                    <option key={other.pageId} value={other.pageId}>
                      {other.title || other.pageId} ({name(other.language)})
                    </option>
                  ))}
                </SelectField>
                <Toggle
                  label={t('l7.sites.lang.page.noTranslation')}
                  description={t('l7.sites.lang.page.noTranslation.hint')}
                  checked={page.noTranslationNeeded}
                  onChange={(next) =>
                    apply({
                      page: { pageId: page.pageId, noTranslationNeeded: next },
                    })
                  }
                />
              </div>
            )
          })}
        </section>
      )}
      {multi && (
        <section className="space-y-1">
          <h4 className="text-sm font-medium">{t('l7.sites.lang.gaps.title')}</h4>
          {report.clear ? (
            <p className="text-xs text-tertiary">{t('l7.sites.lang.gaps.clear')}</p>
          ) : (
            <ul className="space-y-1">
              {report.gaps
                .filter((gap) => gap.pages.length > 0)
                .map((gap) => (
                  <li key={gap.language} className="text-xs text-secondary">
                    {gap.name}: {gap.titles.join(', ')} ·{' '}
                    {t('l7.sites.lang.gaps.count', { count: String(gap.pages.length) })}
                  </li>
                ))}
            </ul>
          )}
        </section>
      )}
    </section>
  )
}
