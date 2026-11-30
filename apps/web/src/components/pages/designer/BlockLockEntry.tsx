'use client'

/**
 * The block menu lock entry (DSG-15000). One entry locks and unlocks, with no password and no
 * line afterwards. While the save is in flight the entry shows its new state, and offline it keeps
 * the lock locally and sends it later, so it never reports a failure.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { BLOCK_LOCK_KEY, BLOCK_UNLOCK_KEY } from '@learning-hub/core/blocks/locked'
import { cx } from '@/ui/cx'

export function BlockLockEntry({
  locked,
  locale,
  onChange,
  saving = false,
  disabled = false,
  role = 'menuitemcheckbox',
  className,
}: {
  locked: boolean
  locale: string
  onChange: (patch: { locked: boolean }) => void
  saving?: boolean
  disabled?: boolean
  /** `switch` when the entry sits in a button row rather than a menu. */
  role?: 'menuitemcheckbox' | 'switch'
  /** Replaces the menu look when the host row has its own button style. */
  className?: string
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  return (
    <button
      type="button"
      dir={dir}
      role={role}
      disabled={disabled}
      aria-checked={locked}
      aria-busy={saving}
      onClick={() => onChange({ locked: !locked })}
      data-block-lock={locked ? 'locked' : 'unlocked'}
      className={cx(
        className ??
          [
            'flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-start text-sm text-secondary',
            'hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5',
          ].join(' '),
        saving && 'opacity-70',
      )}
    >
      <svg
        viewBox="0 0 16 16"
        width="14"
        height="14"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      >
        <rect x="3" y="7" width="10" height="6.5" rx="1.8" />
        {locked ? (
          <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
        ) : (
          <path d="M5.5 7V5a2.5 2.5 0 0 1 4.6-1.3" />
        )}
      </svg>
      <span>{t(locked ? BLOCK_UNLOCK_KEY : BLOCK_LOCK_KEY)}</span>
    </button>
  )
}
