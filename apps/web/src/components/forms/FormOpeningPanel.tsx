'use client'

/**
 * The scheduled opening moment, owner side (SOP-001 rules 1 and 3, spec 14.50).
 *
 * Two things this panel exists to prevent: a moment stored without the zone it
 * was typed in (so the owner cannot tell what they promised), and a form that
 * opens quietly at a forgotten time (so the owner is the first one surprised).
 * The moment is therefore always shown back in its own zone, with the time to
 * go, and clearing it says plainly that the form opens on publish again.
 *
 * The countdown is minute-grained and re-renders once a minute: a live ticking
 * number is noise in an owner's settings, and the moment itself is already
 * printed above it.
 */
import React, { useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { timeToOpening, wallClockValue } from '@learning-hub/core/forms'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { MotionSurface } from '@/motion'
import { Button, Callout, SelectField, TextField } from '@/ui'

/**
 * Zones offered in the picker. Not every zone on earth: the list covers the
 * common ones, and the stored zone is always added when it is not here, so a
 * form set from another device never shows a wrong choice.
 */
const ZONES = [
  'Africa/Cairo',
  'Africa/Nairobi',
  'Africa/Lagos',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Istanbul',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Asia/Dubai',
  'Asia/Riyadh',
  'Asia/Karachi',
  'Asia/Kolkata',
  'Asia/Jakarta',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'UTC',
]

export function FormOpeningPanel({
  formId,
  opensAt,
  opensAtTz,
  timezone,
  saved,
}: {
  formId: string
  /** The stored instant, ISO UTC, or null when the form opens on publish. */
  opensAt: string | null
  /** The zone the owner stated for that moment. */
  opensAtTz: string | null
  /** The form's own declared zone, used as the default choice. */
  timezone: string | null
  saved: () => void
}) {
  const { t, dir } = createTranslator(useStoredSetting<string>('language.locale'))
  const storedZone = opensAtTz ?? timezone ?? 'UTC'
  const [zone, setZone] = useState(storedZone)
  const [wall, setWall] = useState(() => (opensAt ? wallClockValue(opensAt, storedZone) : ''))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [now, setNow] = useState(() => Date.now())

  // One timer a minute while a moment is stored; nothing when there is none.
  useEffect(() => {
    if (!opensAt) return
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [opensAt])

  const zones = ZONES.includes(zone) ? ZONES : [zone, ...ZONES]
  const toGo = opensAt ? timeToOpening(Date.parse(opensAt) - now) : null

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await apiSend(`/api/forms/${formId}`, 'PATCH', {
        opening: wall ? { wallClock: wall, timezone: zone } : null,
      })
      setMessage(t('l7.forms.opening.saved'))
      saved()
    } catch (e) {
      // The core refuses a past moment, an unknown zone and a clock time that
      // does not exist, each with its own sentence; showing it beats a generic
      // failure the owner cannot act on.
      setError(e instanceof Error ? e.message : t('l7.forms.opening.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <MotionSurface id="forms.opening-schedule" as="section" className="panel space-y-3">
      <div dir={dir}>
        <h2 className="text-lg font-semibold">{t('l7.forms.opening.title')}</h2>
        <p className="text-sm text-secondary">{t('l7.forms.opening.hint')}</p>
        {error ? <Callout tone="danger">{error}</Callout> : null}
        {message ? <Callout tone="success">{message}</Callout> : null}
        <form onSubmit={save} className="mt-3 space-y-3">
          <TextField
            label={t('l7.forms.opening.moment')}
            type="datetime-local"
            value={wall}
            onChange={(e) => setWall(e.target.value)}
            hint={t('l7.forms.opening.moment.hint')}
          />
          <SelectField
            label={t('l7.forms.opening.zone')}
            value={zone}
            onChange={(e) => setZone(e.target.value)}
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </SelectField>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" loading={busy}>
              {t('l7.forms.opening.save')}
            </Button>
            {opensAt ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setWall('')
                  void (async () => {
                    setBusy(true)
                    setError('')
                    setMessage('')
                    try {
                      await apiSend(`/api/forms/${formId}`, 'PATCH', { opening: null })
                      setMessage(t('l7.forms.opening.cleared'))
                      saved()
                    } catch (e) {
                      setError(e instanceof Error ? e.message : t('l7.forms.opening.error'))
                    } finally {
                      setBusy(false)
                    }
                  })()
                }}
              >
                {t('l7.forms.opening.clear')}
              </Button>
            ) : null}
          </div>
        </form>
        <p className="mt-3 text-sm" role="status">
          {opensAt && toGo
            ? t(`l7.forms.opening.toGo.${toGo.unit}`, { n: toGo.value })
            : t('l7.forms.opening.none')}
        </p>
        <p className="text-sm text-secondary">{t('l7.forms.opening.independent')}</p>
      </div>
    </MotionSurface>
  )
}
