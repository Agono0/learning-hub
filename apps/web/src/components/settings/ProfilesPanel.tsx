'use client'

/**
 * Settings profiles (DPT-005): a named set of values captured on this device and reapplied in one
 * action, with a versioned export and import. Profiles live on this device, so they are stored in
 * device storage under one key; `core/discover/profiles` owns the shape and the refusals.
 */
import React, { useEffect, useState } from 'react'
import { SETTINGS_REGISTRY, type SettingValue } from '@learning-hub/core'
import {
  applyProfile,
  createProfile,
  exportProfile,
  importProfile,
  type SettingsProfile,
} from '@learning-hub/core/discover/profiles'
import { sameValue } from '@learning-hub/core/discover/explain'
import { Button } from '@/ui'
import { readStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { getDeviceIdentity } from '@/lib/device'
import { useAppTranslator } from '@/lib/use-app-translator'

export const PROFILES_STORAGE_KEY = 'lh-settings-profiles'

function loadProfiles(): SettingsProfile[] {
  try {
    const raw = window.localStorage.getItem(PROFILES_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed)
      ? parsed.filter(
          (p): p is SettingsProfile =>
            typeof p === 'object' && p !== null && typeof (p as SettingsProfile).name === 'string',
        )
      : []
  } catch {
    return []
  }
}

function saveProfiles(profiles: SettingsProfile[]): void {
  try {
    window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles))
  } catch {
    // Storage is full or blocked: the list on screen is the only copy until it is not.
  }
}

function captureValues(): Record<string, SettingValue> {
  const values: Record<string, SettingValue> = {}
  for (const def of SETTINGS_REGISTRY.values()) values[def.id] = readStoredSetting(def.id)
  return values
}

export function ProfilesPanel() {
  const { t } = useAppTranslator()
  const [profiles, setProfiles] = useState<SettingsProfile[]>([])
  const [name, setName] = useState('')
  const [pasted, setPasted] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => setProfiles(loadProfiles()), [])

  const fail = (e: unknown) => {
    const code = e instanceof Error ? e.message : 'profile_invalid'
    const key = `s6a.profiles.error.${code}`
    setError(t(key) === key ? t('s6a.profiles.error.profile_invalid') : t(key))
    setStatus('')
  }

  const add = (profile: SettingsProfile) => {
    if (profiles.some((p) => p.name === profile.name && p.deviceId === profile.deviceId)) {
      throw new Error('profile_name_taken')
    }
    const next = [...profiles, profile]
    setProfiles(next)
    saveProfiles(next)
    setError('')
    setStatus(t('s6a.profiles.saved', { name: profile.name }))
  }

  const capture = () => {
    try {
      add(createProfile(name, getDeviceIdentity().deviceId, captureValues()))
      setName('')
    } catch (e) {
      fail(e)
    }
  }

  const apply = (profile: SettingsProfile) => {
    const current = captureValues()
    const next = applyProfile(current, profile)
    let changed = 0
    for (const [id, value] of Object.entries(next)) {
      if (!SETTINGS_REGISTRY.has(id) || sameValue(current[id] as SettingValue, value)) continue
      // Quietly, for the same reason the group reset on this page writes quietly: the line below
      // says what the Apply did, once, with the count. The shell announces a write at a time, so a
      // profile of twenty settings would otherwise be twenty sentences around this one.
      if (writeStoredSetting(id, value, { quiet: true })) changed += 1
    }
    setError('')
    setStatus(t('s6a.profiles.applied', { name: profile.name, count: changed }))
  }

  const exportOne = (profile: SettingsProfile) => {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return
    const url = URL.createObjectURL(
      new Blob([exportProfile(profile)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = `${profile.name}.settings-profile.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const doImport = () => {
    try {
      add(importProfile(pasted))
      setPasted('')
    } catch (e) {
      fail(e)
    }
  }

  return (
    <section aria-labelledby="profiles-title" className="panel space-y-3" data-settings-profiles>
      <h2 id="profiles-title" className="text-base font-semibold">
        {t('s6a.profiles.title')}
      </h2>
      <p className="text-sm text-tertiary">{t('s6a.profiles.hint')}</p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="label flex-1" htmlFor="profile-name">
          {t('s6a.profiles.name')}
          <input
            id="profile-name"
            className="input mt-1 w-full"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <Button onClick={capture}>{t('s6a.profiles.save')}</Button>
      </div>
      {profiles.length === 0 ? (
        <p className="text-sm text-tertiary">{t('s6a.profiles.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {profiles.map((profile) => (
            <li
              key={`${profile.deviceId}:${profile.name}`}
              data-profile={profile.name}
              className="flex items-center justify-between gap-2"
            >
              <span>{profile.name}</span>
              <span className="flex gap-2">
                <Button variant="ghost" onClick={() => apply(profile)}>
                  {t('s6a.profiles.apply')}
                </Button>
                <Button variant="ghost" onClick={() => exportOne(profile)}>
                  {t('s6a.profiles.export')}
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <label className="label block" htmlFor="profile-import">
        {t('s6a.profiles.import')}
        <textarea
          id="profile-import"
          dir="ltr"
          className="input mt-1 w-full"
          placeholder={t('s6a.profiles.importPlaceholder')}
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
        />
      </label>
      <Button variant="ghost" onClick={doImport}>
        {t('s6a.profiles.import')}
      </Button>
      <p role="status" data-profiles-status className="text-sm">
        {status}
      </p>
      <p role="alert" data-profiles-error className="text-sm text-danger-text">
        {error}
      </p>
    </section>
  )
}
