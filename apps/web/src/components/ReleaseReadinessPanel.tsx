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
 * the `release-readiness` lane catalog through the app translator, so a number the panel shows is
 * written in the reader's numerals and isolated in an Arabic sentence instead of being pasted into
 * the markup.
 */
import { useMemo, useState } from 'react'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import type { Translator } from '@learning-hub/core/i18n'
import './lane-catalogs/release-readiness'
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
import {
  STORE_ITEM_IDS,
  type ReleaseReadinessKey,
} from '@learning-hub/core/i18n/catalogs/lanes/release-readiness'

/** A checklist item's own words, or core's English when the item has no key here yet. */
function storeWords(
  t: (key: ReleaseReadinessKey) => string,
  item: { id: string; requirement: string },
) {
  const known = (STORE_ITEM_IDS as readonly string[]).includes(item.id)
  return {
    title: known ? t(`release.store.${item.id}.title` as ReleaseReadinessKey) : item.id,
    requirement: known
      ? t(`release.store.${item.id}.requirement` as ReleaseReadinessKey)
      : item.requirement,
  }
}

const FIELD = 'rounded border px-2 py-1'

/** The translator comes from the route, which loads this surface's two lanes once for both. */
export function ReleaseReadinessPanel({ translator }: { translator: Translator }) {
  const t = (key: ReleaseReadinessKey, params?: Record<string, string | number>) =>
    translator.t(key, params)
  const dir = translator.dir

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
    <Panel title={t('release.title')} dir={dir}>
      <p className="text-sm text-tertiary">{t('release.intro')}</p>

      <div className="space-y-2 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('release.channel')}</span>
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
          {t('release.channelAllows')}:{' '}
          {allowed.map((c) => t(`release.capability.${c}` as ReleaseReadinessKey)).join(', ')}
        </p>
        {denied.length > 0 ? (
          <p className="text-tertiary">
            {t('release.channelDenies')}:{' '}
            {denied.map((c) => t(`release.capability.${c}` as ReleaseReadinessKey)).join(', ')}
          </p>
        ) : null}
        <p className="text-xs text-tertiary">
          {maySelfUpdate(channel) ? t('release.selfUpdateOn') : t('release.selfUpdateOff')}
        </p>
      </div>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('release.readiness.platform')}</span>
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
          <span className="text-tertiary">{t('release.installed')}</span>
          <input
            className={FIELD}
            dir="ltr"
            value={installed}
            onChange={(event) => setInstalled(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('release.latest')}</span>
          <input
            className={FIELD}
            dir="ltr"
            value={latest}
            onChange={(event) => setLatest(event.target.value)}
          />
        </label>
      </div>
      {support.error ? (
        <Callout tone="warning">{t('release.invalidVersion')}</Callout>
      ) : support.verdict ? (
        <Callout tone={support.verdict.state === 'unsupported' ? 'warning' : 'info'}>
          {t(`release.${support.verdict.messageKey}` as ReleaseReadinessKey)}
          {support.verdict.targetVersion ? (
            <>
              {' '}
              {t('release.moveTo')} <bdi dir="ltr">{support.verdict.targetVersion}</bdi>.
            </>
          ) : null}{' '}
          {latest.trim()
            ? support.newer
              ? t('release.newerOffered')
              : t('release.upToDate')
            : null}
        </Callout>
      ) : null}

      <div className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('release.rolloutHeading')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('release.installId')}</span>
            <input
              className={FIELD}
              dir="ltr"
              value={installId}
              onChange={(event) => setInstallId(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('release.stages')}</span>
            <input
              className={FIELD}
              dir="ltr"
              value={stageText}
              onChange={(event) => setStageText(event.target.value)}
            />
          </label>
        </div>
        <p className="text-xs text-tertiary">{t('release.stagesHint', { max: 100 })}</p>
        {planProblems.length > 0 ? (
          <Callout tone="warning">{planProblems.join(' ')}</Callout>
        ) : (
          <>
            <p>{t('release.planOk')}</p>
            <p>
              {t('release.bucket', { bucket: rolloutBucket(installId, 'release.rollout') })}{' '}
              {isInRollout(installId, 'release.rollout', firstStage)
                ? t('release.inRollout')
                : t('release.outOfRollout')}
            </p>
          </>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('release.notesHeading')}
        </h3>
        <textarea
          className={`${FIELD} w-full`}
          rows={5}
          dir="ltr"
          placeholder={t('release.notesHint')}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        {notesCheck ? (
          notesCheck.ok ? (
            <Callout tone="success">{t('release.notesOk')}</Callout>
          ) : (
            <Callout tone="warning">
              {t('release.notesMissing')}: {notesCheck.missingSections.join(', ')}
            </Callout>
          )
        ) : (
          <p className="text-xs text-tertiary">{t('release.notesHint')}</p>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('release.storeHeading')}
        </h3>
        {STORE_CHECKLIST.map((item) => (
          <label key={item.id} className="flex flex-col gap-1">
            <span>
              {storeWords(t, item).requirement}{' '}
              <span className="text-xs text-tertiary">
                ({item.blocking ? t('release.blocking') : t('release.advisory')})
              </span>
            </span>
            <input
              className={FIELD}
              dir="ltr"
              placeholder={t('release.storeEvidence')}
              value={evidence[item.id] ?? ''}
              onChange={(event) =>
                setEvidence((current) => ({ ...current, [item.id]: event.target.value }))
              }
            />
          </label>
        ))}
        {submission.ready ? (
          <Callout tone="success">{t('release.storeReady')}</Callout>
        ) : (
          <Callout tone="warning">
            {t('release.storeBlocked')}:{' '}
            {submission.missing
              .map((item) => storeWords(t, item).title)
              .join(dir === 'rtl' ? '، ' : ', ')}
          </Callout>
        )}
        {submission.warnings.length > 0 ? (
          <p className="text-xs text-tertiary">
            {t('release.storeWarnings')}:{' '}
            {submission.warnings
              .map((item) => storeWords(t, item).title)
              .join(dir === 'rtl' ? '، ' : ', ')}
          </p>
        ) : null}
      </div>
    </Panel>
  )
}
