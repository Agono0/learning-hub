'use client'

/**
 * Owner settings that this slice adds: how the owner hears about responses
 * (FRS-003: off, a daily digest, or one note each) and whether the form takes
 * files and under which limits (FFM-006). The builder states that SVG and
 * HTML files are refused, not stripped (FFM-006 rule 6), and sees the daily
 * storage cap; the submitter never does (rule 10).
 */
import React, { useState } from 'react'
import {
  DAILY_UPLOAD_CAP_BYTES,
  UPLOAD_DEFAULTS,
  readNotifySettings,
} from '@learning-hub/core/forms'
import { apiSend } from '@/lib/transport'
import { formatBytes } from '@/lib/form-fill'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { Button, Callout, SelectField, TextField, Toggle } from '@/ui'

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
  saved,
  locale = 'en',
}: {
  formId: string
  settings: Record<string, unknown>
  saved: () => void
  /** The reader's locale for the catalog copy; English until the workspace is. */
  locale?: string
}) {
  const tr = createTranslator(locale)
  // ORP-001: the limit the owner chose, held in the panel until saved with the
  // rest of the settings.
  const [oneResponsePer, setOneResponsePer] = useState<'off' | 'account' | 'email'>(
    settings.oneResponsePer === 'account' || settings.oneResponsePer === 'email'
      ? settings.oneResponsePer
      : 'off',
  )
  const notify = readNotifySettings(settings)
  const uploads = settings.uploads as Uploads | null | undefined
  const [mode, setMode] = useState<'off' | 'digest' | 'immediate'>(
    notify.enabled ? notify.mode : 'off',
  )
  const [hour, setHour] = useState(String(notify.hour))
  const [filesOn, setFilesOn] = useState(Boolean(uploads))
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
      setError(e instanceof Error ? e.message : 'The settings could not be saved')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} aria-labelledby="fs-title" className="space-y-4">
      <h2 id="fs-title" className="text-lg font-semibold">
        Notifications and files
      </h2>
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {message ? <Callout tone="success">{message}</Callout> : null}

      <fieldset className="panel space-y-3">
        <legend className="font-semibold">When a response arrives</legend>
        <SelectField
          label="Tell me"
          value={mode}
          onChange={(e) => setMode(e.target.value as typeof mode)}
          hint="A digest is one note a day with the count. Notes never contain answers."
        >
          <option value="digest">In a daily digest</option>
          <option value="immediate">As each response arrives</option>
          <option value="off">Never</option>
        </SelectField>
        {mode === 'digest' ? (
          <TextField
            label="Digest hour (0 to 23, your clock)"
            type="number"
            min={0}
            max={23}
            value={hour}
            onChange={(e) => setHour(e.target.value)}
          />
        ) : null}
        <p className="text-sm">
          Delivery follows your Notification Center settings (channel: Form responses): quiet hours,
          do not disturb and the daily cap all apply.
        </p>
      </fieldset>

      {/* ORP-001: the limit, its two strengths named in words, and the stated
          weakness beside it (ORP-002: the owner chooses the trade knowingly,
          never by default). */}
      <fieldset className="panel space-y-3">
        <legend className="font-semibold">{tr.t('l7.forms.oneResponse.label')}</legend>
        <SelectField
          label={tr.t('l7.forms.oneResponse.label')}
          hint={tr.t('l7.forms.oneResponse.help')}
          value={oneResponsePer}
          onChange={(e) => setOneResponsePer(e.target.value as 'off' | 'account' | 'email')}
        >
          <option value="off">{tr.t('l7.forms.oneResponse.off')}</option>
          <option value="account">{tr.t('l7.forms.oneResponse.account')}</option>
          <option value="email">{tr.t('l7.forms.oneResponse.email')}</option>
        </SelectField>
        <p className="text-xs text-tertiary">{tr.t('l7.forms.oneResponse.turnedOn')}</p>
      </fieldset>

      <fieldset className="panel space-y-3">
        <legend className="font-semibold">File uploads</legend>
        <Toggle
          checked={filesOn}
          onChange={setFilesOn}
          label="Accept files"
          description="Submitters can attach files. SVG and HTML files are refused, not cleaned."
        />
        {filesOn ? (
          <>
            <TextField
              label="Files per response"
              type="number"
              min={1}
              max={25}
              value={maxFiles}
              onChange={(e) => setMaxFiles(e.target.value)}
            />
            <TextField
              label="Largest file (MB)"
              type="number"
              min={1}
              max={15}
              value={maxMb}
              onChange={(e) => setMaxMb(e.target.value)}
            />
            <TextField
              label="Daily storage cap for this form (MB)"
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
        Save settings
      </Button>
    </form>
  )
}
