'use client'

/**
 * Review page banner check for the cognitive load studio.
 *
 * The review page shows a calm banner when the load route reports overload. This panel asks the
 * same route what banner the studio's current numbers would produce, so the user can see the
 * words before they meet them mid-review. It is an explicit action: the route records a
 * telemetry row, so the sliders never call it on their own.
 *
 * Words: the route answers with English text. In English that text is shown as it came. In Arabic
 * the banner is looked up by the intervention name in the catalog, and the route's text is the
 * fallback for an intervention this catalog does not know yet.
 */
import React, { useRef, useState } from 'react'
import { Panel } from '@/ui'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l10c-studios'

export interface BannerCheckInput {
  responseLatencyMs: number
  baselineLatencyMs: number
  backspaceCount: number
  recentErrorCount: number
  keystrokeTimestamps: number[]
}

interface LoadReply {
  evaluation?: { flowZone?: string; intervention?: string; interventionSuggestion?: string }
}

/** The banner words for a reply: catalog text by intervention, else the route text, else none. */
export function bannerText(
  reply: LoadReply,
  t: (key: string) => string,
  has: (key: string) => boolean,
  locale: string,
): string | null {
  const ev = reply.evaluation
  if (!ev || ev.flowZone !== 'overload') return null
  const key = `studios.load.banner.${ev.intervention ?? ''}`
  if (locale.startsWith('ar') && has(key)) return t(key)
  return ev.interventionSuggestion ?? (has(key) ? t(key) : null)
}

/** Panel with a "Check banner" action and honest loading, empty and error states. */
export function CognitiveLoadBannerCheck({ input }: { input: BannerCheckInput }) {
  const locale = useStoredSetting<string>('language.locale')
  const tr = useAppTranslator(locale)
  const { t } = tr
  const [state, setState] = useState<
    { kind: 'idle' } | { kind: 'busy' } | { kind: 'error' } | { kind: 'done'; text: string | null }
  >({ kind: 'idle' })
  const seq = useRef(0)

  const check = async () => {
    const mine = ++seq.current
    setState({ kind: 'busy' })
    try {
      const reply = await apiSend<LoadReply>('/api/cognitive/load', 'POST', input)
      if (mine !== seq.current) return
      setState({ kind: 'done', text: bannerText(reply, t, tr.has, tr.locale) })
    } catch {
      if (mine === seq.current) setState({ kind: 'error' })
    }
  }

  return (
    <Panel className="space-y-3 p-5" data-testid="load-banner-check">
      <h4 className="text-sm font-bold text-strong">{t('studios.load.banner.title')}</h4>
      <p className="text-xs leading-relaxed text-secondary">{t('studios.load.banner.intro')}</p>
      <button
        type="button"
        onClick={() => void check()}
        disabled={state.kind === 'busy'}
        className="rounded-xl border border-neutral-300/70 bg-white/50 px-4 py-2 text-xs font-semibold text-strong backdrop-blur-sm transition-colors hover:bg-white/80 disabled:opacity-60 motion-reduce:transition-none dark:border-(--hub-border) dark:bg-(--hub-panel)/50"
      >
        {state.kind === 'busy' ? t('studios.load.banner.checking') : t('studios.load.banner.check')}
      </button>
      <div aria-live="polite">
        {state.kind === 'error' && (
          <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">
            {t('studios.load.banner.error')}
          </p>
        )}
        {state.kind === 'done' && state.text && (
          <p className="rounded-xl border border-sky-300/50 bg-sky-50/60 px-3 py-2 text-xs text-sky-900 dark:border-sky-400/30 dark:bg-sky-950/30 dark:text-sky-100">
            {state.text}
          </p>
        )}
        {state.kind === 'done' && !state.text && (
          <p className="text-xs text-secondary">{t('studios.load.banner.none')}</p>
        )}
      </div>
    </Panel>
  )
}
