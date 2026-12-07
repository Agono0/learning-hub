'use client'
import React from 'react'
import { presenceIsHidden, type PresenceSettings } from '@learning-hub/core/collaborative'
import type { Translate } from './PresenceStack'
import './collab-lane-catalogs'

/**
 * The three presence privacy switches (COL-015 UI): show me, share my cursor, share my current
 * block. Edits are not presence, so the hint says plainly that hiding never stops a write. A
 * read-only page cannot share a cursor or a current block at all, so those two are fixed off.
 */
const SWITCHES = ['visible', 'cursor', 'block'] as const

const t0: Translate = (key) => key

export function PresencePrivacySettings({
  settings,
  onChange,
  role = 'write',
  t = t0,
}: {
  settings: PresenceSettings
  onChange: (next: PresenceSettings) => void
  role?: 'write' | 'read'
  t?: Translate
}) {
  const hidden = presenceIsHidden(settings)
  return (
    <fieldset
      data-testid="presence-privacy"
      className="mt-3 rounded-xl border border-neutral-200/70 p-3 dark:border-neutral-700/60"
    >
      <legend className="px-1 text-xs font-medium text-neutral-700 dark:text-neutral-300">
        {t('collab.presence.privacy.title')}
      </legend>
      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
        {t('collab.presence.privacy.hint')}
      </p>
      {SWITCHES.map((key) => {
        const locked = role === 'read' && key !== 'visible'
        return (
          <label
            key={key}
            className="mt-2 flex min-h-11 items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300 py-0.5 [@media(pointer:coarse)]:min-h-11"
          >
            <input
              type="checkbox"
              data-testid={`presence-privacy-${key}`}
              checked={settings[key]}
              disabled={locked}
              onChange={(e) => onChange({ ...settings, [key]: e.target.checked })}
            />
            {t(`collab.presence.privacy.${key}`)}
          </label>
        )
      })}
      {role === 'read' ? (
        <p
          data-testid="presence-privacy-readonly"
          className="mt-2 text-xs text-neutral-500 dark:text-neutral-400"
        >
          {t('collab.presence.privacy.readonly')}
        </p>
      ) : null}
      {hidden ? (
        <p
          data-testid="presence-hidden-note"
          role="status"
          className="mt-2 text-xs text-neutral-600 dark:text-neutral-300"
        >
          {t('collab.presence.hidden-note')}
        </p>
      ) : null}
    </fieldset>
  )
}
