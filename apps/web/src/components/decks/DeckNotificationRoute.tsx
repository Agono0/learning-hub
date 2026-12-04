'use client'

/**
 * A deck's own notification override, in deck settings (spec 09 COL-455, COL-394, COL-395).
 *
 * One control for one deck. Turning this deck down means this deck: every other deck keeps the class
 * default, which is why the choices are stated as three and not as a switch. "Default" is the absence
 * of an override and is written as a delete, so a deck that never chose anything stays that way, and a
 * deck that was turned off stays off even after the class default changes.
 *
 * The answer is stored per person and per piece of content by `/api/notifications/routes`; this
 * component never names a person, because the route reads the person from the session.
 */
import React, { useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion/MotionSurface'
import './decks-lane-catalogs'

type Choice = 'default' | 'in_app' | 'push' | 'none'
/** What the three buttons say. 'off' is the label; the stored channel for it is 'none'. */
type Option = 'default' | 'in_app' | 'off'

interface StoredRoute {
  contentKind: string
  contentKey: string
  channel: string
}

export function DeckNotificationRoute({ deckId }: { deckId: number }) {
  const locale = useStoredSetting<string>('language.locale')
  const translator = useAppTranslator(locale)
  const t = translator.t
  const key = String(deckId)

  const [choice, setChoice] = useState<Choice | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    void (async () => {
      try {
        const answer = await apiGet<{ routes: StoredRoute[] }>('/api/notifications/routes', {
          contentKind: 'deck',
        })
        if (!live) return
        const stored = answer.routes.find((route) => route.contentKey === key)
        setChoice((stored?.channel as Choice | undefined) ?? 'default')
      } catch {
        if (!live) return
        setError(t('collab.notify.deck.error'))
        setChoice('default')
      }
    })()
    return () => {
      live = false
    }
  }, [key, t])

  const choose = async (next: Choice) => {
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      if (next === 'default') {
        // The route reads the pair from the query, because a DELETE with a body is the kind of thing
        // a proxy drops.
        await apiSend(
          `/api/notifications/routes?contentKind=deck&contentKey=${encodeURIComponent(key)}`,
          'DELETE',
        )
      } else {
        await apiSend('/api/notifications/routes', 'PUT', {
          contentKind: 'deck',
          contentKey: key,
          channel: next,
        })
      }
      setChoice(next)
      setSaved(true)
    } catch {
      setError(t('collab.notify.deck.error'))
    } finally {
      setSaving(false)
    }
  }

  const choices: { value: Option; label: string }[] = [
    { value: 'default', label: t('collab.notify.deck.default') },
    { value: 'in_app', label: t('collab.notify.deck.in-app') },
    { value: 'off', label: t('collab.notify.deck.off') },
  ]

  return (
    <div dir={translator.dir}>
      <MotionSurface id="decks.notifyRoute" className="space-y-2">
        <span className="text-sm font-medium text-strong">{t('collab.notify.deck.title')}</span>
        <p className="text-xs text-secondary">{t('collab.notify.deck.hint')}</p>
        <div
          role="group"
          aria-label={t('collab.notify.deck.title')}
          className="flex flex-wrap gap-2"
        >
          {choices.map((item) => {
            const value: Choice = item.value === 'off' ? 'none' : item.value
            const active = choice === value
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                disabled={saving || choice === null}
                onClick={() => void choose(value)}
                className={`rounded-lg border px-3 py-1 text-xs ${
                  active
                    ? 'border-(--ac-strong) text-strong'
                    : 'border-(--glass-border) text-tertiary'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
        {saved ? (
          <p role="status" className="text-xs text-status-success-text">
            {t('collab.notify.deck.saved')}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-xs text-status-danger-text">
            {error}
          </p>
        ) : null}
      </MotionSurface>
    </div>
  )
}
