'use client'

/**
 * The pen settings screen (spec 18/32 PEN-001): a button that opens the sheet, and the stored record
 * for this device. A change is written at once, so closing the sheet never loses it.
 */
import React, { useEffect, useState } from 'react'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { useReducedMotion } from '@/lib/useReducedMotion'
import {
  parsePenStore,
  saveSettings,
  serializePenStore,
  settingsForDevice,
  type PenSettings as PenSettingsValue,
  type PenStore,
} from '@learning-hub/core/ink/pen-settings'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { PenSettingsSheet } from '@/components/reading/PenSettingsSheet'
import './reading-lane-catalogs'

export const PEN_STORE_KEY = 'reading.pen'
const DEVICE_KEY = 'reading.studio.device'

/** The same per-screen id the reading studio uses, so one device is one device everywhere. */
function deviceId(): string {
  const stored = readDeviceStorage(DEVICE_KEY)
  if (stored !== null && stored !== '') return stored
  const made = `d-${Math.random().toString(36).slice(2, 10)}`
  writeDeviceStorage(DEVICE_KEY, made)
  return made
}

export function PenSettings() {
  const { t } = useReadingTranslator()
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [store, setStore] = useState<PenStore | null>(null)
  const [device, setDevice] = useState('d-anon')

  useEffect(() => {
    setDevice(deviceId())
    setStore(parsePenStore(readDeviceStorage(PEN_STORE_KEY)))
  }, [])

  if (!store) {
    return (
      <div className="space-y-3" aria-busy="true">
        <p className="text-sm text-secondary">{t('pen.intro')}</p>
        <div className="btn min-h-11 w-40 animate-pulse opacity-50" aria-hidden="true" />
      </div>
    )
  }
  const settings = settingsForDevice(store, device)
  const change = (next: PenSettingsValue) => {
    const saved = saveSettings(store, next)
    setStore(saved)
    writeDeviceStorage(PEN_STORE_KEY, serializePenStore(saved))
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-secondary">{t('pen.intro')}</p>
      <button
        type="button"
        className="btn min-h-11"
        onClick={() => setOpen(true)}
        data-testid="pen-open"
      >
        {t('pen.open')}
      </button>
      <PenSettingsSheet
        open={open}
        onClose={() => setOpen(false)}
        settings={settings}
        onChange={change}
        t={t}
        reducedMotion={reduced}
      />
    </div>
  )
}
