'use client'

/**
 * Quality checks: the accessibility and localisation rules from core, run on things the person can
 * see. The page check reads the live document into the nodes `checkPage` expects. The contrast
 * check takes two colours. The coverage check loads the real English and Arabic catalogs and
 * reports what is missing. The test-string check reviews the seven Arabic fixtures.
 */
import { useMemo, useState } from 'react'
import { tKnown } from '@/lib/t-known'
import { QUALITY_RULE_KEYS } from './diagnostic-copy-keys'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useStoredSetting } from '@/lib/settings-store'
import { CATALOGS, ensureAllLanes, ensureCatalog } from '@learning-hub/core/i18n'
import {
  ARABIC_FIXTURES,
  CONTRAST_TARGET,
  FIXTURE_KINDS,
  contrastRatio,
  coverageReport,
  reviewFixtures,
  runA11y,
  type CoverageReport,
  type PageNode,
} from '@learning-hub/core/quality-suites'
import {
  COVERAGE_LIST_LIMIT,
  QUALITY_COPY,
  coverageMissingLabel,
  type QualityCopyKey,
} from './quality-checks-copy'

const FIELD = 'rounded border px-2 py-1'

/** A selector good enough to find the element again: tag, id or the first class. */
function selectorOf(el: Element): string {
  const tag = el.tagName.toLowerCase()
  if (el.id) return `${tag}#${el.id}`
  const cls = (el.getAttribute('class') ?? '').split(/\s+/).find(Boolean)
  return cls ? `${tag}.${cls}` : tag
}

function labelOf(el: Element): string {
  const aria = el.getAttribute('aria-label') ?? el.getAttribute('title')
  if (aria) return aria
  const labelledBy = el.getAttribute('aria-labelledby')
  if (labelledBy) {
    const text = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ')
    if (text.trim()) return text
  }
  if (el.id) {
    const forLabel = document.querySelector(`label[for="${CSS.escape(el.id)}"]`)
    if (forLabel?.textContent?.trim()) return forLabel.textContent
  }
  return el.closest('label')?.textContent ?? ''
}

function readPageNodes(): PageNode[] {
  const out: PageNode[] = []
  document
    .querySelectorAll('img, input, select, textarea, button, h1, h2, h3, h4, h5, h6, [tabindex]')
    .forEach((el) => {
      const tag = el.tagName.toLowerCase()
      if (tag === 'input' && ['hidden', 'submit', 'button'].includes(el.getAttribute('type') ?? ''))
        return
      const tabindexAttr = el.getAttribute('tabindex')
      out.push({
        selector: selectorOf(el),
        tag,
        alt: el.getAttribute('alt'),
        label: labelOf(el),
        name: (el.textContent ?? '').trim() || labelOf(el),
        tabindex: tabindexAttr === null ? null : Number(tabindexAttr),
        decorative:
          el.getAttribute('aria-hidden') === 'true' || el.getAttribute('role') === 'presentation',
      })
    })
  return out
}

export function QualityChecksPanel() {
  const stored = useStoredSetting<string>('language.locale')
  const lang: 'en' | 'ar' = stored === 'ar' ? 'ar' : 'en'
  const t = (key: QualityCopyKey) => QUALITY_COPY[lang][key]

  const [violations, setViolations] = useState<ReturnType<typeof runA11y>['violations'] | null>(
    null,
  )
  const [fg, setFg] = useState('#1a1a1a')
  const [bg, setBg] = useState('#ffffff')
  const [coverage, setCoverage] = useState<CoverageReport | 'busy' | 'failed' | null>(null)

  const ratio = useMemo(() => {
    try {
      return contrastRatio(fg, bg)
    } catch {
      return null
    }
  }, [fg, bg])
  const fixtureProblems = useMemo(() => reviewFixtures(ARABIC_FIXTURES), [])

  const runPage = () => {
    const report = runA11y([{ name: 'this page', nodes: readPageNodes() }])
    setViolations(report.violations)
  }
  const runCoverage = async () => {
    setCoverage('busy')
    try {
      await ensureAllLanes()
      await ensureCatalog('ar')
      setCoverage(coverageReport('ar', CATALOGS.en ?? {}, CATALOGS.ar ?? {}))
    } catch {
      setCoverage('failed')
    }
  }

  return (
    <Panel title={t('title')} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <p className="text-sm text-tertiary">{t('intro')}</p>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('pageHeading')}
        </h3>
        <Button variant="secondary" onClick={runPage}>
          {t('pageRun')}
        </Button>
        {violations === null ? null : violations.length === 0 ? (
          <Callout tone="success">{t('pageNone')}</Callout>
        ) : (
          <Callout tone="warning">
            {t('pageFound')}: {violations.length}
            <ul className="mt-1 list-disc ps-5">
              {violations.slice(0, 20).map((v, index) => (
                <li key={`${v.rule}-${v.selector}-${index}`}>
                  {tKnown(t, QUALITY_RULE_KEYS, v.rule, 'pageFound')}{' '}
                  <bdi dir="ltr">{v.selector}</bdi>
                </li>
              ))}
            </ul>
          </Callout>
        )}
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('contrastHeading')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('foreground')}</span>
            <input className={FIELD} dir="ltr" value={fg} onChange={(e) => setFg(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('background')}</span>
            <input className={FIELD} dir="ltr" value={bg} onChange={(e) => setBg(e.target.value)} />
          </label>
        </div>
        {ratio === null ? (
          <Callout tone="warning">{t('contrastBad')}</Callout>
        ) : (
          <Callout tone={ratio >= CONTRAST_TARGET ? 'success' : 'warning'}>
            {t('contrastIs')} <bdi dir="ltr">{ratio.toFixed(2)}:1</bdi>,{' '}
            {ratio >= CONTRAST_TARGET ? t('contrastPass') : t('contrastFail')}{' '}
            <bdi dir="ltr">{CONTRAST_TARGET}:1</bdi>.
          </Callout>
        )}
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('coverageHeading')}
        </h3>
        <Button variant="secondary" onClick={() => void runCoverage()}>
          {t('coverageRun')}
        </Button>
        {coverage === 'busy' ? <p className="text-tertiary">{t('coverageBusy')}</p> : null}
        {coverage === 'failed' ? <Callout tone="warning">{t('coverageFail')}</Callout> : null}
        {coverage && typeof coverage === 'object' ? (
          <div className="space-y-1">
            <p>
              <bdi dir="ltr">
                {coverage.percent}% ({coverage.translated}/{coverage.total})
              </bdi>{' '}
              {t('coverageResult')}
            </p>
            {coverage.missing.length > 0 ? (
              <p className="text-xs text-tertiary">
                {coverageMissingLabel(lang)}:{' '}
                <bdi dir="ltr">{coverage.missing.slice(0, COVERAGE_LIST_LIMIT).join(', ')}</bdi>
              </p>
            ) : null}
            {coverage.placeholderMismatches.length > 0 ? (
              <p className="text-xs text-tertiary">
                {t('coverageMismatch')}:{' '}
                <bdi dir="ltr">
                  {coverage.placeholderMismatches.slice(0, COVERAGE_LIST_LIMIT).join(', ')}
                </bdi>
              </p>
            ) : null}
            {coverage.orphans.length > 0 ? (
              <p className="text-xs text-tertiary">
                {t('coverageOrphans')}: {coverage.orphans.length}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('fixturesHeading')}
        </h3>
        {fixtureProblems.length === 0 ? (
          <Callout tone="success">{t('fixturesOk')}</Callout>
        ) : (
          <Callout tone="warning">
            {t('fixturesProblems')}: {fixtureProblems.join(' ')}
          </Callout>
        )}
        <ul className="space-y-1 text-xs text-tertiary">
          {FIXTURE_KINDS.map((kind) => (
            <li key={kind}>
              <bdi dir="ltr">{kind}</bdi>: {ARABIC_FIXTURES[kind]}
            </li>
          ))}
        </ul>
      </section>
    </Panel>
  )
}
