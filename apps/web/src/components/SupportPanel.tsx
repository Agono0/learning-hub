'use client'

/**
 * Settings > Help and support (spec 27.15 and 27.47, rules in `@learning-hub/core/support/*` and
 * `@learning-hub/core/vault/{log-export,crash-report}`).
 *
 * The page a person reads before writing to support, and the place the files are made: a self check,
 * a diagnostics bundle they preview section by section, a log file, the guided recovery script, the
 * script for each error code, and the two rules about files sent with a case.
 *
 * Everything runs here or in a route that answers the same request. Nothing is uploaded: the bundle
 * and the log are files the person saves. Where this build cannot fill a section or carry out a step,
 * the panel says which one and why, rather than showing a placeholder that support would read as
 * evidence.
 */
import { useCallback, useMemo, useState } from 'react'
import { BUNDLE_SECTIONS, bundleSections } from '@learning-hub/core/support/bundle'
import {
  KEY_STORAGE_PLACES,
  RECOVERY_STEPS,
  recoveryScript,
} from '@learning-hub/core/support/recovery'
import {
  SELF_CHECK_ITEMS,
  selfCheck,
  selfCheckText,
  type SelfCheckState,
} from '@learning-hub/core/support/selfcheck'
import {
  SUPPORT_ERROR_CODES,
  SUPPORT_SCRIPT_VERSION,
  scriptFor,
} from '@learning-hub/core/support/scripts'
import { caseAttachment, retention } from '@learning-hub/core/support/case-attachments'
import { exportManifest } from '@learning-hub/core/vault/log-export'
import { hubFetch } from '@/lib/transport'
import { APP_VERSION } from '@/lib/updates'
import { Button, Callout, SelectField, TextField } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--a16-support-surface'

type CrashMode = 'review' | 'automatic' | 'off'

/** A sample stack line for the preview: a long base64 run and an item id, both of which the filter replaces. */
const SAMPLE_EVENTS = ['app.stopped', 'vault.write']
const SAMPLE_STACK = [
  'at openVault (vault/open.ts:112:9)',
  'item=itm_01HQ8Z3K4M5N6P7Q8R9S0T1V2W',
  'blob=c2VjcmV0LXZhbHVlLXRoYXQtaXMtbG9uZy1lbm91Z2gtdG8tYmUtcmVkYWN0ZWQ=',
]

const SAMPLE_ITEM_ID = 'itm_01HQ8Z3K4M5N6P7Q8R9S0T1V2W'

const SAVE_HEADROOM_BYTES = 50 * 1024 * 1024

interface BundleAnswer {
  shape: { sections: string[]; titlesIncluded: boolean; excluded: string[] }
  file: { files: string[]; savedLocally: boolean; uploadedAutomatically: boolean }
  unavailable: Array<{ section: string; reason: string }>
  text: string
  summary: string
  sizeBytes: number
}

interface CrashAnswer {
  truncated: { lines: string[]; droppedFromTheMiddle: number; sizeBytes: number }
  report: { carriesASnapshot: boolean; carriesTheWorkspaceId: boolean }
  text: string
}

function download(name: string, text: string, type: string) {
  if (typeof URL.createObjectURL !== 'function') return
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export function SupportPanel({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const crashMode = useStoredSetting<CrashMode>('privacy.crash-reports.mode')

  const [states, setStates] = useState<Record<string, SelfCheckState> | null>(null)
  const [copied, setCopied] = useState(false)
  // Its own flag: a copy that failed is not the bundle, the crash preview or the log failing, and
  // it must not borrow their sentence - that one says the check could not run (#5661).
  const [copyFailed, setCopyFailed] = useState(false)
  const [included, setIncluded] = useState<string[]>([...BUNDLE_SECTIONS])
  const [includeTitles, setIncludeTitles] = useState(false)
  const [bundle, setBundle] = useState<BundleAnswer | null>(null)
  const [crash, setCrash] = useState<CrashAnswer | null>(null)
  const [logText, setLogText] = useState<string | null>(null)
  const [code, setCode] = useState<string>(SUPPORT_ERROR_CODES[0])
  const [typed, setTyped] = useState('')
  const [failed, setFailed] = useState(false)

  const manifest = useMemo(() => exportManifest(), [])
  const caseRules = useMemo(() => caseAttachment(), [])
  const retentionRules = useMemo(
    () => retention({ daysSinceUpload: 0, personAskedToDelete: false }),
    [],
  )
  const script = scriptFor(code)
  const confirmWord = t('support.recovery.confirmWord')
  const recovery = recoveryScript({
    typedConfirmation: typed.trim().toLowerCase() === confirmWord.toLowerCase(),
  })
  const shape = bundleSections({ included, includeTitles })

  const runCheck = useCallback(async () => {
    setFailed(false)
    const next: Record<string, SelfCheckState> = {
      // Read on the device, by this panel.
      app_version: APP_VERSION ? 'pass' : 'unknown',
      // The five ceremony facts live in the vault's own record and no reader in this build reaches
      // them, so they stay unknown rather than being reported as passing.
      vault_exists: 'unknown',
      unlock_method_present: 'unknown',
      recovery_key_confirmed: 'unknown',
      ceremony_steps_completed: 'unknown',
      last_error_code: 'unknown',
    }
    try {
      const estimate = await navigator.storage?.estimate?.()
      if (estimate?.quota != null && estimate.usage != null) {
        next.storage_headroom =
          estimate.quota - estimate.usage >= SAVE_HEADROOM_BYTES ? 'pass' : 'fail'
      } else {
        next.storage_headroom = 'unknown'
      }
    } catch {
      next.storage_headroom = 'unknown'
    }
    setStates(next)
  }, [])

  const copyResult = useCallback(async () => {
    if (!states) return
    try {
      await navigator.clipboard.writeText(selfCheckText({ states }))
      setCopied(true)
      setCopyFailed(false)
    } catch {
      setCopied(false)
      setCopyFailed(true)
    }
  }, [states])

  const buildBundle = useCallback(async () => {
    setFailed(false)
    try {
      const res = await hubFetch('/api/support/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ included, includeTitles }),
      })
      if (!res.ok) throw new Error('bundle')
      setBundle((await res.json()) as BundleAnswer)
    } catch {
      setFailed(true)
    }
  }, [included, includeTitles])

  const previewCrash = useCallback(async () => {
    setFailed(false)
    try {
      const res = await hubFetch('/api/support/crash-report', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          events: SAMPLE_EVENTS,
          stack: SAMPLE_STACK,
          known: { itemIds: [SAMPLE_ITEM_ID] },
          consent: crashMode,
        }),
      })
      if (!res.ok) throw new Error('crash')
      setCrash((await res.json()) as CrashAnswer)
    } catch {
      setFailed(true)
    }
  }, [crashMode])

  const fetchLog = useCallback(async () => {
    setFailed(false)
    try {
      const res = await hubFetch('/api/support/log-export')
      if (!res.ok) throw new Error('log')
      setLogText(await res.text())
    } catch {
      setFailed(true)
    }
  }, [])

  const check = states ? selfCheck({ states }) : null
  const unreadable =
    check?.items.filter((item) => item.state === 'unknown').map((item) => item.item) ?? []

  return (
    <section
      className="space-y-8"
      dir={dir}
      aria-labelledby="support-h"
      data-testid="support-surface"
    >
      <div>
        <h2 id="support-h" className="text-lg font-semibold text-strong">
          {t('support.title')}
        </h2>
        <p className="mt-1 text-sm text-secondary">{t('support.intro')}</p>
        <p className="mt-2 text-xs text-tertiary">{t('support.localOnly')}</p>
      </div>

      {failed ? <Callout tone="warning">{t('support.error.load')}</Callout> : null}

      <div className="space-y-3" data-testid="support-self-check">
        <h3 className="text-base font-semibold text-strong">{t('support.selfCheck.title')}</h3>
        <p className="text-sm text-secondary">{t('support.selfCheck.intro')}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={runCheck}>{t('support.selfCheck.run')}</Button>
          {check ? (
            <Button variant="secondary" onClick={copyResult}>
              {t('support.selfCheck.copy')}
            </Button>
          ) : null}
          {copied ? (
            <span className="self-center text-xs text-tertiary">
              {t('support.selfCheck.copied')}
            </span>
          ) : null}
        </div>
        {copyFailed ? (
          <p role="alert" className="text-xs text-danger">
            {t('support.error.copy')}
          </p>
        ) : null}
        {check ? (
          <>
            <dl
              className="grid gap-2 text-sm sm:grid-cols-2"
              data-testid="support-self-check-items"
            >
              {SELF_CHECK_ITEMS.map((item) => {
                const state = check.items.find((entry) => entry.item === item)?.state ?? 'unknown'
                return (
                  <div key={item} className="flex items-baseline justify-between gap-2">
                    <dt className="text-secondary">{t(`support.selfCheck.item.${item}`)}</dt>
                    <dd className="text-xs uppercase tracking-wide text-tertiary">
                      {t(`support.state.${state}`)}
                    </dd>
                  </div>
                )
              })}
            </dl>
            {unreadable.length > 0 ? (
              <p className="text-xs text-tertiary" data-testid="support-self-check-unreadable">
                {t('support.selfCheck.unknown', {
                  items: unreadable.map((item) => t(`support.selfCheck.item.${item}`)).join(', '),
                })}
              </p>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="space-y-3" data-testid="support-bundle">
        <h3 className="text-base font-semibold text-strong">{t('support.bundle.title')}</h3>
        <p className="text-sm text-secondary">{t('support.bundle.intro')}</p>
        <fieldset className="space-y-1">
          <legend className="text-sm text-secondary">{t('support.bundle.sections')}</legend>
          {BUNDLE_SECTIONS.map((section) => (
            <label
              key={section}
              className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
            >
              <input
                type="checkbox"
                checked={included.includes(section)}
                onChange={(event) =>
                  setIncluded((current) =>
                    event.target.checked
                      ? [...current, section]
                      : current.filter((entry) => entry !== section),
                  )
                }
              />
              <span>{t(`support.bundle.section.${section}`)}</span>
            </label>
          ))}
        </fieldset>
        <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={includeTitles}
            onChange={(event) => setIncludeTitles(event.target.checked)}
          />
          <span>{t('support.bundle.titles')}</span>
        </label>
        <p className="text-xs text-tertiary">{t('support.bundle.titlesWarn')}</p>
        <p className="text-xs text-tertiary">
          {t('support.bundle.excluded', {
            items: shape.excluded.map((field) => t(`support.bundle.field.${field}`)).join(', '),
          })}
        </p>
        <p className="text-xs text-tertiary">{t('support.bundle.savedLocally')}</p>
        <Button onClick={buildBundle}>{t('support.bundle.build')}</Button>
        {bundle ? (
          <div className="space-y-2 text-sm" data-testid="support-bundle-result">
            <p className="text-secondary">
              {t('support.bundle.files', { files: bundle.file.files.join(', ') })}
            </p>
            <p className="text-secondary">
              {t('support.bundle.size', {
                lines: bundle.text.split('\n').length,
                kb: Math.max(1, Math.round(bundle.sizeBytes / 1024)),
              })}
            </p>
            {bundle.unavailable.length > 0 ? (
              <Callout tone="info">
                {t('support.bundle.unavailable', {
                  items: bundle.unavailable
                    .map(
                      (entry) =>
                        `${t(`support.bundle.section.${entry.section}`)} (${t(
                          `support.bundle.unavailableReason.${entry.section}`,
                        )})`,
                    )
                    .join('; '),
                })}
              </Callout>
            ) : null}
            <Button
              variant="secondary"
              onClick={() => download('bundle.json', bundle.text, 'application/json')}
            >
              {t('support.bundle.download')}
            </Button>
          </div>
        ) : null}
      </div>

      <div className="space-y-3" data-testid="support-crash">
        <h3 className="text-base font-semibold text-strong">{t('support.crash.title')}</h3>
        <p className="text-sm text-secondary">{t('support.crash.intro')}</p>
        <SelectField
          label={t('support.crash.modeLabel')}
          value={crashMode}
          onChange={(event) => writeStoredSetting('privacy.crash-reports.mode', event.target.value)}
        >
          {(['review', 'automatic', 'off'] as const).map((mode) => (
            <option key={mode} value={mode}>
              {t(`support.crash.mode.${mode}`)}
            </option>
          ))}
        </SelectField>
        <ul className="list-disc space-y-1 ps-5 text-sm text-secondary">
          <li>{t('support.crash.carries')}</li>
          <li>{t('support.crash.never')}</li>
          <li>{t('support.crash.cap', { kb: 256 })}</li>
        </ul>
        <p className="text-xs text-tertiary">{t('support.crash.settingsLine')}</p>
        <p className="text-xs text-tertiary">{t('support.crash.notSent')}</p>
        <Button variant="secondary" onClick={previewCrash}>
          {t('support.crash.preview')}
        </Button>
        <p className="text-xs text-tertiary">{t('support.crash.sample')}</p>
        {crash ? (
          <pre
            className="max-h-64 overflow-auto rounded-lg border border-neutral-200 dark:border-hub-border bg-(--glass-bg) p-3 text-xs"
            data-testid="support-crash-result"
          >
            {crash.text}
          </pre>
        ) : null}
      </div>

      <div className="space-y-3" data-testid="support-logs">
        <h3 className="text-base font-semibold text-strong">{t('support.logs.title')}</h3>
        <p className="text-sm text-secondary">{t('support.logs.intro')}</p>
        <p className="text-xs text-tertiary">
          {t('support.logs.included', { items: manifest.included.join(', ') })}
        </p>
        <p className="text-xs text-tertiary">
          {t('support.logs.excluded', { items: manifest.excluded.join(', ') })}
        </p>
        <p className="text-sm text-secondary">{t('support.logs.noSource')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={fetchLog}>
            {t('support.logs.download')}
          </Button>
          {logText !== null ? (
            <span className="text-xs text-tertiary">
              {t('support.bundle.size', {
                lines: logText.split('\n').length,
                kb: Math.max(1, Math.round(logText.length / 1024)),
              })}
            </span>
          ) : null}
        </div>
        {logText !== null ? (
          <Button
            variant="secondary"
            onClick={() => download('log-export.txt', logText, 'text/plain')}
          >
            {t('support.logs.download')}
          </Button>
        ) : null}
      </div>

      <div className="space-y-3" data-testid="support-recovery">
        <h3 className="text-base font-semibold text-strong">{t('support.recovery.title')}</h3>
        <p className="text-sm text-secondary">{t('support.recovery.intro')}</p>
        <ol className="list-decimal space-y-1 ps-5 text-sm text-secondary">
          {RECOVERY_STEPS.map((step) => (
            <li key={step}>{t(`support.recovery.step.${step}`)}</li>
          ))}
        </ol>
        <p className="text-sm text-secondary">{t('support.recovery.cannotRecover')}</p>
        <p className="text-sm text-secondary">{t('support.recovery.neverAsks')}</p>
        <div>
          <p className="text-sm text-secondary">{t('support.recovery.keyPlaces')}</p>
          <ul className="list-disc space-y-1 ps-5 text-sm text-tertiary">
            {KEY_STORAGE_PLACES.map((place) => (
              <li key={place}>{t(`support.recovery.place.${place.replace(/[^a-z]+/g, '_')}`)}</li>
            ))}
          </ul>
        </div>
        <TextField
          className="w-48"
          label={t('support.recovery.typed', { word: confirmWord })}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        <Button variant="secondary" disabled={!recovery.resetAllowed}>
          {t('support.recovery.reset')}
        </Button>
        <p className="text-xs text-tertiary">
          {recovery.resetAllowed
            ? t('support.recovery.resetRecorded')
            : t('support.recovery.resetBlocked')}
        </p>
        <p className="text-xs text-tertiary">{t('support.recovery.notHere')}</p>
      </div>

      <div className="space-y-3" data-testid="support-scripts">
        <h3 className="text-base font-semibold text-strong">{t('support.scripts.title')}</h3>
        <p className="text-sm text-secondary">{t('support.scripts.intro')}</p>
        <SelectField
          label={t('support.scripts.code')}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        >
          {SUPPORT_ERROR_CODES.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </SelectField>
        {script ? (
          <>
            {/* One sentence per code: the script's own words. The triage path said the same
                thing again in a second sentence, so it is not printed twice. */}
            <p className="text-sm text-secondary">{t(script.textKey)}</p>
            <p className="text-xs text-tertiary">{t('support.scripts.checklist')}</p>
            <ul className="list-disc space-y-1 ps-5 text-sm text-tertiary">
              {script.checklist.map((line, index) => {
                // The module owns the checklist; the lane owns its words, one key per line, so a
                // line added to the module without a key falls back to the module's own text
                // rather than printing a key. tests/dom/support-panel.test.tsx guards the pair.
                const key = `support.checklist.${script.code}.${index}`
                const text = t(key)
                return <li key={key}>{text === key ? line : text}</li>
              })}
            </ul>
            <p className="text-xs text-tertiary">
              {t('support.scripts.version', { version: SUPPORT_SCRIPT_VERSION })}
            </p>
          </>
        ) : null}
      </div>

      <div className="space-y-3" data-testid="support-case">
        <h3 className="text-base font-semibold text-strong">{t('support.case.title')}</h3>
        <p className="text-sm text-secondary">{t('support.case.intro')}</p>
        <ul className="list-disc space-y-1 ps-5 text-sm text-secondary">
          {caseRules.remoteReadPathExists === false ? (
            <li>{t('support.case.noRemoteRead')}</li>
          ) : null}
          {caseRules.excerptStoredSeparately === false ? (
            <li>{t('support.case.noExcerpt')}</li>
          ) : null}
          <li>{t('support.case.retention', { days: retentionRules.retentionDays })}</li>
        </ul>
      </div>
    </section>
  )
}
