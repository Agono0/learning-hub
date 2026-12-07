'use client'

/**
 * Meaning that must survive without hue (MKT-401).
 *
 * The toggle is the point of the panel: a person turns colour off and reads what is left. When two
 * status colours land on the same shade once hue is gone, the panel names both tokens and how far
 * apart they are, and it says in the same breath that this is advice rather than a block, because a
 * check that silently refused a design would be a different feature from this one.
 */
import React from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { Panel } from '@/ui'
import './marketplace-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

export interface GrayscaleAdvisory {
  pair: [string, string]
  distance: number
  blocking: false
  key: string
}

/** The shape POST /api/designs with action "grayscale" returns. */
export interface GrayscaleFacts {
  light: { advisories: GrayscaleAdvisory[] }
  dark: { advisories: GrayscaleAdvisory[] }
  mark: { present: boolean; fails: boolean; options: string[] }
  toggle: { available: boolean; inPreflight: boolean; blocking: false }
}

const MODES = ['light', 'dark'] as const

export function GrayscalePanel({
  t,
  facts,
  on,
  onToggle,
  error,
  onRetry,
}: {
  t: T
  facts: GrayscaleFacts | null
  on: boolean
  onToggle: (next: boolean) => void
  /**
   * The check's own failure. `facts` is null both for "not asked yet" and for "asked and got
   * nothing back", and those must not look the same: the panel used to say nothing at all about a
   * check that never answered (#5662 census).
   */
  error?: unknown
  onRetry?: () => void
}) {
  return (
    <Panel title={t('design.grayscale.title')}>
      <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input type="checkbox" checked={on} onChange={(e) => onToggle(e.currentTarget.checked)} />
        <span>{t('design.grayscale.toggle')}</span>
      </label>
      {on && error ? (
        <div className="mt-3">
          <LocalizedLoadFailure
            error={error}
            what={t('design.grayscale.check')}
            onRetry={onRetry}
          />
        </div>
      ) : null}
      {on && facts && (
        <div className="mt-3 space-y-2 text-xs">
          {MODES.map((mode) => {
            const advisories = facts[mode].advisories
            return (
              <div key={mode}>
                <h3 className="text-xs font-semibold uppercase text-secondary">
                  {t(`marketplace.preview.${mode}`)}
                </h3>
                {advisories.length === 0 ? (
                  <p className="text-secondary">{t('design.grayscale.none')}</p>
                ) : (
                  <ul className="space-y-1">
                    {advisories.map((a) => (
                      <li key={`${mode}:${a.pair.join(':')}`}>
                        {t('design.grayscale.close', {
                          a: a.pair[0],
                          b: a.pair[1],
                          distance: a.distance,
                        })}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
          {facts.mark.present && (
            <p className="text-secondary">
              {facts.mark.fails
                ? t('design.grayscale.markFails', { options: facts.mark.options.join(', ') })
                : t('design.grayscale.markOk')}
            </p>
          )}
          <p className="text-secondary">{t('design.grayscale.advice')}</p>
        </div>
      )}
    </Panel>
  )
}
