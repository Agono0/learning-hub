'use client'

/**
 * Owner settings that this slice adds: how the owner hears about responses
 * (FRS-003: off, a daily digest, or one note each), whether the form takes
 * files and under which limits (FFM-006), and the time limit per response
 * (TMF-001). The builder states that SVG and HTML files are refused, not
 * stripped (FFM-006 rule 6), and sees the daily storage cap; the submitter
 * never does (rule 10).
 *
 * Turning the limit on states the two things a timed form changes: the window
 * is disclosed to every respondent before they start, and save-and-resume is
 * off for good reason (TMF-001 rule 6) rather than quietly missing.
 */
import React, { useState } from 'react'
import {
  DAILY_UPLOAD_CAP_BYTES,
  UPLOAD_DEFAULTS,
  readNotifySettings,
} from '@learning-hub/core/forms'
import { apiSend } from '@/lib/transport'
import { formatBytes } from '@/lib/form-fill'
import { platformMarkState } from '@learning-hub/core/forms'
import { Button, Callout, SelectField, TextField, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './forms-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

const MB = 1024 * 1024

interface Uploads {
  maxFileBytes?: number
  maxFiles?: number
  dailyBytes?: number
  acceptedMimes?: string[]
}

export function FormSettingsPanel({
  formId,
  settings,
  timeLimitMinutes,
  oneResponsePer: storedOneResponsePer,
  saved,
  locale: requestedLocale,
}: {
  formId: string
  settings: Record<string, unknown>
  /**
   * ORP-001: the limit as the form row stores it. It is a column, not a setting, so it arrives on
   * its own prop; reading it from `settings` showed `off` after a save while the server enforced the
   * chosen mode.
   */
  oneResponsePer?: string | null
  /** TMF-001: the stated window, null when the form is untimed. */
  timeLimitMinutes: number | null
  saved: () => void
  /** The reader's locale for the timed copy; English until the workspace is. */
  locale?: string
}) {
  const tr = useAppTranslator(requestedLocale)
  const locale = tr.locale
  // ORP-001: the limit the owner chose, held in the panel until saved with the
  // rest of the settings.
  const [oneResponsePer, setOneResponsePer] = useState<'off' | 'account' | 'email'>(
    storedOneResponsePer === 'account' || storedOneResponsePer === 'email'
      ? storedOneResponsePer
      : 'off',
  )
  // PMK-001: the mark's state, decided by the same function the public page
  // reads. No stored plan exists yet, so the resolver answers for the free
  // plan, which is also the default for an unknown plan (ENT-002 rule 8).
  const hideMark = settings.hidePlatformMark === true
  const mark = platformMarkState({ planId: 'free', hideMark })
  const notify = readNotifySettings(settings)
  const uploads = settings.uploads as Uploads | null | undefined
  const [mode, setMode] = useState<'off' | 'digest' | 'immediate'>(
    notify.enabled ? notify.mode : 'off',
  )
  const [hour, setHour] = useState(String(notify.hour))
  const [filesOn, setFilesOn] = useState(Boolean(uploads))
  const [timedOn, setTimedOn] = useState(timeLimitMinutes !== null)
  const [minutes, setMinutes] = useState(String(timeLimitMinutes ?? 20))
  const [maxFiles, setMaxFiles] = useState(String(uploads?.maxFiles ?? UPLOAD_DEFAULTS.maxFiles))
  const [maxMb, setMaxMb] = useState(
    String(Math.round((uploads?.maxFileBytes ?? UPLOAD_DEFAULTS.maxFileBytes) / MB)),
  )
  const [dailyMb, setDailyMb] = useState(
    String(Math.round((uploads?.dailyBytes ?? DAILY_UPLOAD_CAP_BYTES) / MB)),
  )
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setError('')
    try {
      await apiSend(`/api/forms/${formId}`, 'PATCH', {
        // TMF-001: the window is its own column, not a setting, because the
        // attempt copies it and a settings write must never move a clock.
        timeLimitMinutes: timedOn ? Number(minutes) : null,
        // ORP-001: the limit is a form column, so it travels with the save like the window
        // does. Before this it lived in this component's state and was never sent, so the
        // toggle changed the screen and nothing else.
        oneResponsePer,
        settings: {
          notify: { mode, digestHour: Number(hour) },
          uploads: filesOn
            ? {
                maxFiles: Number(maxFiles),
                maxFileBytes: Math.round(Number(maxMb) * MB),
                dailyBytes: Math.round(Number(dailyMb) * MB),
                // Keep the accepted list the owner already has, else the defaults.
                acceptedMimes: uploads?.acceptedMimes ?? [...UPLOAD_DEFAULTS.acceptedMimes],
              }
            : null,
        },
      })
      setMessage('Saved.')
      saved()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} aria-labelledby="fs-title" className="space-y-4">
      <h2 id="fs-title" className="text-lg font-semibold">
        {tr.t('s4.el.forms.settings.notifications')}
      </h2>
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {message ? <Callout tone="success">{message}</Callout> : null}

      <fieldset className="panel space-y-3">
        <legend className="font-semibold">{tr.t('s4.el.forms.settings.whenResponse')}</legend>
        <SelectField
          label="Tell me"
          value={mode}
          onChange={(e) => setMode(e.target.value as typeof mode)}
          hint={tr.t('s4.el.forms.settings.digestHint')}
        >
          <option value="digest">{tr.t('s4.el.forms.settings.digest')}</option>
          <option value="immediate">{tr.t('s4.el.forms.settings.asArrives')}</option>
          <option value="off">Never</option>
        </SelectField>
        {mode === 'digest' ? (
          <TextField
            label={tr.t('s4.el.forms.settings.digestHour')}
            type="number"
            min={0}
            max={23}
            value={hour}
            onChange={(e) => setHour(e.target.value)}
          />
        ) : null}
        <p className="text-sm">{tr.t('s4.el.forms.settings.deliveryNote')}</p>
      </fieldset>

      {/* ORP-001: the limit, its two strengths named in words, and the stated
          weakness beside it (ORP-002: the owner chooses the trade knowingly,
          never by default). */}
      <fieldset className="panel space-y-3">
        <legend className="font-semibold">{tr.tr.t('l7.forms.oneResponse.label')}</legend>
        <SelectField
          label={tr.tr.t('l7.forms.oneResponse.label')}
          hint={tr.tr.t('l7.forms.oneResponse.help')}
          value={oneResponsePer}
          onChange={(e) => setOneResponsePer(e.target.value as 'off' | 'account' | 'email')}
        >
          <option value="off">{tr.tr.t('l7.forms.oneResponse.off')}</option>
          <option value="account">{tr.tr.t('l7.forms.oneResponse.account')}</option>
          <option value="email">{tr.tr.t('l7.forms.oneResponse.email')}</option>
        </SelectField>
        <p className="text-xs text-tertiary">{tr.tr.t('l7.forms.oneResponse.turnedOn')}</p>
      </fieldset>

      {/* PMK-001 rule 2: the mark's state, said plainly on every plan. On free
          there is no disabled toggle to tease, only the sentence and the door;
          on a paid plan the same line says the switch exists. */}
      <fieldset className="panel space-y-3">
        <legend className="font-semibold">{tr.tr.t('l7.forms.mark.title')}</legend>
        <p className="text-sm" dir="auto">
          {mark.canHide
            ? hideMark
              ? tr.tr.t('l7.forms.mark.paid.off')
              : tr.tr.t('l7.forms.mark.paid.on')
            : tr.tr.t('l7.forms.mark.free')}
        </p>
      </fieldset>

      <fieldset className="panel space-y-3">
        <legend className="font-semibold">{tr.tr.t('l7.forms.timed.title')}</legend>
        <Toggle
          checked={timedOn}
          onChange={setTimedOn}
          label={tr.tr.t('l7.forms.timed.toggle')}
          description={tr.tr.t('l7.forms.timed.toggle.hint')}
        />
        {timedOn ? (
          <>
            <TextField
              label={tr.tr.t('l7.forms.timed.minutes.label')}
              type="number"
              inputMode="numeric"
              min={1}
              max={600}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              hint={tr.tr.t('l7.forms.timed.minutes.hint')}
            />
            {/* Rule 6: the refusal is stated, not left as a missing switch. */}
            <p className="text-sm">{tr.tr.t('l7.forms.timed.no.resume')}</p>
            <p className="text-xs text-tertiary">{tr.tr.t('l7.forms.timed.live.note')}</p>
          </>
        ) : null}
      </fieldset>

      <fieldset className="panel space-y-3">
        <legend className="font-semibold">{tr.t('s4.el.forms.settings.uploads')}</legend>
        <Toggle
          checked={filesOn}
          onChange={setFilesOn}
          label={tr.t('s4.el.forms.settings.acceptFiles')}
          description="Submitters can attach files. SVG and HTML files are refused, not cleaned."
        />
        {filesOn ? (
          <>
            <TextField
              label={tr.t('s4.el.forms.settings.filesPerResponse')}
              type="number"
              min={1}
              max={25}
              value={maxFiles}
              onChange={(e) => setMaxFiles(e.target.value)}
            />
            <TextField
              label={tr.t('s4.el.forms.settings.largestFile')}
              type="number"
              min={1}
              max={15}
              value={maxMb}
              onChange={(e) => setMaxMb(e.target.value)}
            />
            <TextField
              label={tr.t('s4.el.forms.settings.dailyCap')}
              type="number"
              min={1}
              max={Math.round(DAILY_UPLOAD_CAP_BYTES / MB)}
              value={dailyMb}
              onChange={(e) => setDailyMb(e.target.value)}
              hint={`You can lower it. The ceiling is ${formatBytes(DAILY_UPLOAD_CAP_BYTES)} a day. Submitters never see this number.`}
            />
          </>
        ) : null}
      </fieldset>
      <Button type="submit" loading={busy}>
        {tr.t('s4.el.forms.settings.save')}
      </Button>
    </form>
  )
}
