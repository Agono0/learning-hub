'use client'

/**
 * Release readiness: put a build in front of the release rules and read the answer.
 *
 * Five checks, each one owned by a rule module in core:
 *   channel          what a build from this channel may do (release/channel)
 *   min-version      whether the installed version is still supported (release/min-version, version)
 *   rollout          whether an install is inside a staged rollout (release/rollout)
 *   notes            whether release notes name what is not done (release/notes)
 *   store checklist  whether a store submission has its evidence (release/store-checklist)
 *
 * Nothing is stored and nothing is sent: the case is whatever the person types. The words come from
 * `release-readiness-copy.ts`, in English and Arabic, chosen by the stored `language.locale`.
 */
import { useMemo, useState } from 'react'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useStoredSetting } from '@/lib/settings-store'
import {
  CHANNEL_MATRIX,
  MIN_SUPPORTED,
  RELEASE_CHANNELS,
  STORE_CHECKLIST,
  channelDenials,
  checkReleaseNotes,
  checkVersionSupport,
  evaluateStoreSubmission,
  isInRollout,
  isNewer,
  maySelfUpdate,
  rolloutBucket,
  validateRolloutPlan,
  type ReleaseChannel,
} from '@learning-hub/core/release/index'
import { RELEASE_COPY, STORE_ITEM_IDS, type ReleaseCopyKey } from './release-readiness-copy'

/** A checklist item's own words, or core's English when the item has no key here yet. */
function storeWords(lang: 'en' | 'ar', item: { id: string; requirement: string }) {
  const known = (STORE_ITEM_IDS as readonly string[]).includes(item.id)
  return {
    title: known ? RELEASE_COPY[lang][`store.${item.id}.title` as ReleaseCopyKey] : item.id,
    requirement: known
      ? RELEASE_COPY[lang][`store.${item.id}.requirement` as ReleaseCopyKey]
      : item.requirement,
  }
}

const FIELD = 'rounded border px-2 py-1'

export function ReleaseReadinessPanel() {
  const stored = useStoredSetting<string>('language.locale')
  const lang: 'en' | 'ar' = stored === 'ar' ? 'ar' : 'en'
  const t = (key: ReleaseCopyKey) => RELEASE_COPY[lang][key]

  const [channel, setChannel] = useState<ReleaseChannel>('prod')
  const [platform, setPlatform] = useState(MIN_SUPPORTED[0]?.platform ?? 'web')
  const [installed, setInstalled] = useState('0.1.0')
  const [latest, setLatest] = useState('')
  const [installId, setInstallId] = useState('install-1')
  const [stageText, setStageText] = useState('10, 50, 100')
  const [notes, setNotes] = useState('')
  const [evidence, setEvidence] = useState<Record<string, string>>({})

  const allowed = CHANNEL_MATRIX[channel]
  const denied = useMemo(() => channelDenials(channel), [channel])

  const support = useMemo(() => {
    try {
      const verdict = checkVersionSupport(platform, installed, latest.trim() || undefined)
      const newer = latest.trim() ? isNewer(latest.trim(), installed) : false
      return { verdict, newer, error: false }
    } catch {
      return { verdict: null, newer: false, error: true }
    }
  }, [platform, installed, latest])

  const stages = useMemo(
    () =>
      stageText
        .split(',')
        .map((part) => Number(part.trim()))
        .filter((value) => Number.isFinite(value))
        .map((percent) => ({ percent, hours: 24 })),
    [stageText],
  )
  const planProblems = useMemo(
    () => validateRolloutPlan({ key: 'release.rollout', stages, haltBelowCrashFreeRatio: 0.98 }),
    [stages],
  )
  const firstStage = stages[0]?.percent ?? 0

  const notesCheck = useMemo(() => (notes.trim() ? checkReleaseNotes(notes) : null), [notes])
  const submission = useMemo(() => evaluateStoreSubmission(evidence), [evidence])

  return (
    <Panel title={t('title')} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <p className="text-sm text-tertiary">{t('intro')}</p>

      <div className="space-y-2 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('channel')}</span>
          <select
            className={FIELD}
            value={channel}
            onChange={(event) => setChannel(event.target.value as ReleaseChannel)}
          >
            {RELEASE_CHANNELS.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>
        <p>
          {t('channelAllows')}: {allowed.map((c) => t(`capability.${c}`)).join(', ')}
        </p>
        {denied.length > 0 ? (
          <p className="text-tertiary">
            {t('channelDenies')}: {denied.map((c) => t(`capability.${c}`)).join(', ')}
          </p>
        ) : null}
        <p className="text-xs text-tertiary">
          {maySelfUpdate(channel) ? t('selfUpdateOn') : t('selfUpdateOff')}
        </p>
      </div>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('readiness.platform')}</span>
          <select
            className={FIELD}
            value={platform}
            onChange={(event) => setPlatform(event.target.value)}
          >
            {MIN_SUPPORTED.map((rule) => (
              <option key={rule.platform} value={rule.platform}>
                {rule.platform}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('installed')}</span>
          <input
            className={FIELD}
            dir="ltr"
            value={installed}
            onChange={(event) => setInstalled(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('latest')}</span>
          <input
            className={FIELD}
            dir="ltr"
            value={latest}
            onChange={(event) => setLatest(event.target.value)}
          />
        </label>
      </div>
      {support.error ? (
        <Callout tone="warning">{t('invalidVersion')}</Callout>
      ) : support.verdict ? (
        <Callout tone={support.verdict.state === 'unsupported' ? 'warning' : 'info'}>
          {t(support.verdict.messageKey as ReleaseCopyKey)}
          {support.verdict.targetVersion ? (
            <>
              {' '}
              {t('moveTo')} <bdi dir="ltr">{support.verdict.targetVersion}</bdi>.
            </>
          ) : null}{' '}
          {latest.trim() ? (support.newer ? t('newerOffered') : t('upToDate')) : null}
        </Callout>
      ) : null}

      <div className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('rolloutHeading')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('installId')}</span>
            <input
              className={FIELD}
              dir="ltr"
              value={installId}
              onChange={(event) => setInstallId(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('stages')}</span>
            <input
              className={FIELD}
              dir="ltr"
              value={stageText}
              onChange={(event) => setStageText(event.target.value)}
            />
          </label>
        </div>
        <p className="text-xs text-tertiary">{t('stagesHint')}</p>
        {planProblems.length > 0 ? (
          <Callout tone="warning">{planProblems.join(' ')}</Callout>
        ) : (
          <>
            <p>{t('planOk')}</p>
            <p>
              {t('bucket')} <bdi dir="ltr">{rolloutBucket(installId, 'release.rollout')}</bdi>.{' '}
              {isInRollout(installId, 'release.rollout', firstStage)
                ? t('inRollout')
                : t('outOfRollout')}
            </p>
          </>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('notesHeading')}
        </h3>
        <textarea
          className={`${FIELD} w-full`}
          rows={5}
          dir="ltr"
          placeholder={t('notesHint')}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        {notesCheck ? (
          notesCheck.ok ? (
            <Callout tone="success">{t('notesOk')}</Callout>
          ) : (
            <Callout tone="warning">
              {t('notesMissing')}: {notesCheck.missingSections.join(', ')}
            </Callout>
          )
        ) : (
          <p className="text-xs text-tertiary">{t('notesHint')}</p>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('storeHeading')}
        </h3>
        {STORE_CHECKLIST.map((item) => (
          <label key={item.id} className="flex flex-col gap-1">
            <span>
              {storeWords(lang, item).requirement}{' '}
              <span className="text-xs text-tertiary">
                ({item.blocking ? t('blocking') : t('advisory')})
              </span>
            </span>
            <input
              className={FIELD}
              dir="ltr"
              placeholder={t('storeEvidence')}
              value={evidence[item.id] ?? ''}
              onChange={(event) =>
                setEvidence((current) => ({ ...current, [item.id]: event.target.value }))
              }
            />
          </label>
        ))}
        {submission.ready ? (
          <Callout tone="success">{t('storeReady')}</Callout>
        ) : (
          <Callout tone="warning">
            {t('storeBlocked')}:{' '}
            {submission.missing
              .map((item) => storeWords(lang, item).title)
              .join(lang === 'ar' ? '، ' : ', ')}
          </Callout>
        )}
        {submission.warnings.length > 0 ? (
          <p className="text-xs text-tertiary">
            {t('storeWarnings')}:{' '}
            {submission.warnings
              .map((item) => storeWords(lang, item).title)
              .join(lang === 'ar' ? '، ' : ', ')}
          </p>
        ) : null}
      </div>
    </Panel>
  )
}
