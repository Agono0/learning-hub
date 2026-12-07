'use client'

/**
 * Settings > Privacy > Profiles (spec 11.05 PRM-057 with the shared-device rules in
 * `@learning-hub/core/privacy/profiles`). The profiles on this device, which one a session runs
 * under, and the ways to change that list.
 *
 * A profile is not a workspace member: someone can be a member of the workspace without being a
 * profile on this laptop, and a profile can exist for someone who is not a member at all. So the
 * list lives in the device-scoped settings store (`device.profiles`, `device.active-profile`) and
 * never syncs, which is what the core module already assumes when it locks the profile a device
 * leaves.
 */
import {
  EMPTY_DEVICE,
  isLocked,
  switchProfile,
  type Profile,
  type SharedDeviceState,
} from '@learning-hub/core/privacy/profiles'
import { useState } from 'react'
import { Button, Callout } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--a16-shared-device'

/** The stored list, tolerating anything a previous build or a hand edit left behind. */
export function parseProfiles(raw: string): Profile[] {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((entry) => {
      if (typeof entry !== 'object' || entry === null) return []
      const { id, name } = entry as { id?: unknown; name?: unknown }
      if (typeof id !== 'string' || id.trim() === '') return []
      if (typeof name !== 'string' || name.trim() === '') return []
      return [{ id, name }]
    })
  } catch {
    return []
  }
}

export function serializeProfiles(profiles: readonly Profile[]): string {
  return JSON.stringify(profiles.map(({ id, name }) => ({ id, name })))
}

/** A stable id for a new profile: the name's slug, with a counter when that slug is taken. */
export function profileIdFor(name: string, taken: readonly Profile[]): string {
  const base =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'profile'
  const ids = new Set(taken.map((profile) => profile.id))
  if (!ids.has(base)) return base
  let n = 2
  while (ids.has(`${base}-${n}`)) n += 1
  return `${base}-${n}`
}

/**
 * The active profile after one is removed: the first that is left, or empty when none is. Removing
 * the active profile must never leave the pointer on a profile that no longer exists.
 */
export function activeAfterRemoval(
  profiles: readonly Profile[],
  activeId: string,
  removedId: string,
): string {
  if (activeId !== removedId) return activeId
  const remaining = profiles.filter((profile) => profile.id !== removedId)
  return remaining[0]?.id ?? ''
}

export function ProfileSwitcherPanel({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const profilesRaw = useStoredSetting<string>('device.profiles')
  const activeId = useStoredSetting<string>('device.active-profile')
  const profiles = parseProfiles(profilesRaw)
  const state: SharedDeviceState = {
    activeId: activeId === '' ? null : activeId,
    locked: EMPTY_DEVICE.locked,
  }

  // The rename and the add are fields on the page, not browser prompts: a prompt carries the
  // browser's own words, cannot be styled for the direction the page is in, and can be suppressed
  // so the control does nothing.
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [adding, setAdding] = useState(false)
  const [addValue, setAddValue] = useState('')

  const save = (next: readonly Profile[], nextActive: string) => {
    writeStoredSetting('device.profiles', serializeProfiles(next))
    writeStoredSetting('device.active-profile', nextActive)
  }

  const add = (name: string) => {
    const trimmed = name.trim()
    if (trimmed === '') return
    const profile = { id: profileIdFor(trimmed, profiles), name: trimmed }
    save([...profiles, profile], activeId === '' ? profile.id : activeId)
  }

  const rename = (id: string, name: string) => {
    const trimmed = name.trim()
    if (trimmed === '') return
    save(
      profiles.map((profile) => (profile.id === id ? { ...profile, name: trimmed } : profile)),
      activeId,
    )
  }

  const remove = (id: string) => {
    save(
      profiles.filter((profile) => profile.id !== id),
      activeAfterRemoval(profiles, activeId, id),
    )
  }

  const choose = (id: string) => {
    const { state: next } = switchProfile(state, id, profiles)
    save(profiles, next.activeId ?? '')
  }

  return (
    <section
      className="space-y-3"
      dir={dir}
      aria-labelledby="profiles-h"
      data-testid="profile-switcher"
    >
      <div>
        <h2 id="profiles-h" className="text-lg font-semibold text-strong">
          {t('privacy.profiles.heading')}
        </h2>
        <p className="mt-1 text-sm text-secondary">{t('privacy.profiles.intro')}</p>
      </div>
      {profiles.length === 0 ? (
        <Callout tone="neutral">{t('privacy.profiles.empty')}</Callout>
      ) : (
        <ul className="space-y-2">
          {profiles.map((profile) => {
            const active = profile.id === state.activeId
            return (
              <li key={profile.id} className="flex items-center justify-between gap-3 text-sm">
                <div>
                  {renamingId === profile.id ? (
                    <form
                      data-testid="profile-rename"
                      className="flex flex-wrap items-center gap-2"
                      onSubmit={(event) => {
                        event.preventDefault()
                        rename(profile.id, renameValue)
                        setRenamingId(null)
                        setRenameValue('')
                      }}
                    >
                      <input
                        className="rounded border px-2 py-1"
                        value={renameValue}
                        onChange={(event) => setRenameValue(event.target.value)}
                        aria-label={t('privacy.profiles.renamePrompt')}
                      />
                      <Button variant="secondary" size="sm" type="submit">
                        {t('privacy.profiles.rename')}
                      </Button>
                    </form>
                  ) : (
                    profile.name
                  )}
                  {active ? (
                    <span className="ms-2 text-xs text-secondary">
                      {t('privacy.profiles.active')}
                    </span>
                  ) : null}
                  {isLocked(state, profile.id) ? (
                    <span className="ms-2 text-xs text-secondary">
                      {t('privacy.profiles.locked')}
                    </span>
                  ) : null}
                </div>
                <span className="flex gap-2">
                  <Button
                    variant="secondary"
                    disabled={active}
                    onClick={() => choose(profile.id)}
                    aria-label={`${t('privacy.profiles.switch')} ${profile.name}`}
                  >
                    {t('privacy.profiles.switch')}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setRenamingId((cur) => (cur === profile.id ? null : profile.id))
                      setRenameValue(profile.name)
                    }}
                    aria-label={`${t('privacy.profiles.rename')} ${profile.name}`}
                  >
                    {t('privacy.profiles.rename')}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => remove(profile.id)}
                    aria-label={`${t('privacy.profiles.remove')} ${profile.name}`}
                  >
                    {t('privacy.profiles.remove')}
                  </Button>
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {adding ? (
        <form
          data-testid="profile-add"
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            add(addValue)
            setAdding(false)
            setAddValue('')
          }}
        >
          <input
            className="rounded border px-2 py-1"
            value={addValue}
            onChange={(event) => setAddValue(event.target.value)}
            aria-label={t('privacy.profiles.addPrompt')}
          />
          <Button variant="secondary" size="sm" type="submit">
            {t('privacy.profiles.add')}
          </Button>
        </form>
      ) : (
        <Button onClick={() => setAdding(true)}>{t('privacy.profiles.add')}</Button>
      )}
    </section>
  )
}
