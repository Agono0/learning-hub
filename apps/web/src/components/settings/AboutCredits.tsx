/**
 * Settings > About and credits (AMB-950 rule 6, 08.09 UI).
 *
 * Prints what `apps/web/public/credits.json` holds: every shipped image and
 * icon grouped by licence (licences that need the author named come first),
 * and the third-party packages whose licence asks something of us. Folders of
 * one source (the launcher icon sets) collapse into one credit.
 *
 * Presentational and server-renderable: the page hands it the manifest and the
 * translator, so the same component renders in the tests and in Chrome. Paths,
 * versions and licence ids keep their own direction (LTR) inside a
 * RTL page; author names follow their own script (`dir="auto"`).
 */
import React from 'react'
import {
  collapseByFolder,
  creditGroups,
  licenceInfo,
  type BundledAsset,
} from '@learning-hub/core/assets/bundled'
import type { NoticeRow } from '@learning-hub/core/assets/licences'
import { formatNumber } from '@learning-hub/core'
import './settings-lane-catalogs'

export interface CreditsData {
  assets: BundledAsset[]
  notices: NoticeRow[]
  noticesEntryCount: number
}

export interface AboutCreditsProps {
  data: CreditsData
  locale: string
  t: (key: string, params?: Record<string, string | number>) => string
  /**
   * The reader's `language.numerals` preference. Digits come from this, not from the locale's own
   * CLDR choice, so an Arabic page with Latin numerals prints Latin digits and an English page
   * with Arabic numerals prints Arabic-Indic ones. Absent means the locale decides.
   */
  numerals?: string
}

/** The two scopes the manifest generator emits, and the words the catalogs carry for them. */
const NOTICE_SCOPE_KEYS: Record<string, string> = {
  prod: 'about.notices.scope.prod',
  dev: 'about.notices.scope.dev',
}

/**
 * The scope word for a notice row. A scope the catalogs do not carry is the manifest's own token,
 * isolated so it cannot reorder the sentence around it - never a key path printed on screen.
 */
function scopeLabel(scope: string, t: AboutCreditsProps['t']): React.ReactNode {
  const key = NOTICE_SCOPE_KEYS[scope]
  return key ? t(key) : <bdi dir="ltr">{scope}</bdi>
}

function LicenceLink({
  licence,
  t,
}: {
  licence: string
  t: AboutCreditsProps['t']
}): React.ReactElement {
  const info = licenceInfo(licence)
  // Our own work is not a third-party licence with a name of its own, so that label is
  // translated. Real licence names stay as their authors wrote them.
  const name = licence === 'original' ? t('about.licence.original') : info.name
  if (info.url === null) {
    return (
      <span className="font-medium" dir="auto">
        {name}
      </span>
    )
  }
  return (
    <a
      href={info.url}
      rel="noreferrer noopener"
      target="_blank"
      className="font-medium text-ac-text underline"
      aria-label={`${t('about.licence.read')}: ${name}`}
    >
      <bdi>{name}</bdi>
    </a>
  )
}

export function AboutCredits({
  data,
  locale,
  t,
  numerals,
}: AboutCreditsProps): React.ReactElement {
  const groups = creditGroups(data.assets)
  const count = (n: number) => formatNumber(n, locale, undefined, numerals)

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-4 sm:p-6" data-testid="about-credits">
      <header className="space-y-2">
        <h1 className="text-xl font-semibold">{t('about.title')}</h1>
        <p className="text-sm text-tertiary">{t('about.intro')}</p>
      </header>

      <section aria-labelledby="about-assets-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="about-assets-heading" className="text-base font-semibold">
            {t('about.assets.title')}
          </h2>
          <p className="text-xs text-tertiary">
            {t('about.assets.count', { count: count(data.assets.length) })}
          </p>
        </div>
        {groups.length === 0 && <p className="text-sm text-tertiary">{t('about.assets.empty')}</p>}
        {groups.map((group) => (
          <div key={group.licence} className="panel space-y-3 p-4" data-licence={group.licence}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-sm">
                <span className="text-tertiary">{t('about.licence.label')}: </span>
                <LicenceLink licence={group.licence} t={t} />
              </h3>
              {group.attributionRequired && (
                <span className="rounded-full border border-amber-400 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300">
                  {t('about.assets.attribution')}
                </span>
              )}
            </div>
            <ul className="space-y-3">
              {collapseByFolder(group.rows).map((item) => (
                <li key={item.folder} className="min-w-0 space-y-1 text-sm">
                  <p className="font-mono text-xs">
                    <bdi dir="ltr" className="break-all">
                      {item.folder}
                    </bdi>
                  </p>
                  {item.count > 1 && (
                    <p className="text-xs text-tertiary">
                      {t('about.assets.folder', { count: count(item.count) })}
                    </p>
                  )}
                  {item.row.attribution && (
                    <p className="text-sm" dir="auto">
                      {item.row.attribution}
                    </p>
                  )}
                  <p className="text-xs text-tertiary">{t('about.assets.author')}</p>
                  <p className="text-xs" dir="auto">
                    {item.row.author}
                  </p>
                  <p className="text-xs text-tertiary">{t('about.assets.source')}</p>
                  <p className="text-xs" dir="auto">
                    {item.row.originCommit
                      ? t('about.assets.origin.commit', { commit: item.row.originCommit })
                      : item.row.source}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section aria-labelledby="about-notices-heading" className="space-y-4">
        <h2 id="about-notices-heading" className="text-base font-semibold">
          {t('about.notices.title')}
        </h2>
        <p className="text-sm text-tertiary">
          {t('about.notices.intro', { count: count(data.noticesEntryCount) })}
        </p>
        {data.notices.length === 0 && (
          <p className="text-sm text-tertiary">{t('about.notices.empty')}</p>
        )}
        <ul className="panel divide-y divide-neutral-200 dark:divide-neutral-800">
          {data.notices.map((row) => (
            <li key={`${row.name}@${row.version}`} className="min-w-0 space-y-1 p-3 text-sm">
              <p className="font-mono text-xs">
                <bdi dir="ltr" className="break-all">
                  {row.name}
                </bdi>
              </p>
              <p className="text-xs text-tertiary">
                <bdi dir="ltr">{t('about.notices.version', { version: row.version })}</bdi>
                {' · '}
                {scopeLabel(row.scope, t)}
              </p>
              <p className="text-xs">
                <bdi dir="ltr" className="break-words">
                  {row.licence}
                </bdi>
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
