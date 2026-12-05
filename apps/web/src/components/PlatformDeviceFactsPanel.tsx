'use client'

/**
 * This device, answered from the platform rules (spec 25, T4).
 *
 * Named apart from `PlatformDevicePanel` on purpose: that panel renders the platform report from
 * `@learning-hub/core/platform-report` and is what `/settings/device` shows. This one asks
 * `platform-device-facts` what the browser will tell us (memory, cores, storage, viewport, pointer,
 * text scale) and what the layer decided because of it. Two questions, two panels, one screen each.
 *
 * The panel reads the few signals a browser will share - device memory, cores, free storage,
 * viewport, pointer, text scale - and asks `deviceFacts` what the platform layer decided because of
 * them. Nothing is stored, nothing is sent: the answers are computed on the device from the same
 * core modules the app runs on, and the summary is only ever put on the clipboard if the person
 * asks for it.
 */
import { useCallback, useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  deviceFactParts,
  deviceSummary,
  isNarrow,
  type DeviceFactParts,
  type DeviceSignals,
} from '@/lib/platform-device-facts'

const TEXT_SCALES = [100, 150, 200, 250] as const

function platformFamily(): DeviceSignals['platform'] {
  if (typeof navigator === 'undefined') return 'web'
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios'
  if (/Macintosh/.test(ua)) return 'macos'
  if (/Android/.test(ua)) return 'android'
  if (/Windows|Linux/.test(ua)) return 'desktop'
  return 'web'
}

/** The signals this browser will report, with null where it withholds one. */
export async function readSignals(textScalePercent: number): Promise<DeviceSignals> {
  const nav = typeof navigator === 'undefined' ? undefined : navigator
  let quotaBytes: number | null = null
  let freeBytes: number | null = null
  try {
    const estimate = await nav?.storage?.estimate?.()
    // `quota` is the allowance the browser will grant this origin, not the space that is left.
    // Free space is the difference, and it is the number the cache ceiling and the prefetch gate
    // are both stated in; the allowance stays on `quotaBytes` for anything that wants the total.
    quotaBytes = typeof estimate?.quota === 'number' ? estimate.quota : null
    freeBytes = quotaBytes === null ? null : Math.max(0, quotaBytes - (estimate?.usage ?? 0))
  } catch {
    quotaBytes = null
    freeBytes = null
  }
  return {
    memoryGb:
      typeof (nav as (Navigator & { deviceMemory?: number }) | undefined)?.deviceMemory === 'number'
        ? (nav as Navigator & { deviceMemory?: number }).deviceMemory!
        : null,
    cores: typeof nav?.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
    freeBytes,
    quotaBytes,
    viewportPx: typeof window === 'undefined' ? 1024 : window.innerWidth,
    pointerFine:
      typeof window === 'undefined' ? true : window.matchMedia('(pointer: fine)').matches,
    textScalePercent,
    platform: platformFamily(),
    imageFormatSupported: true,
  }
}

export function PlatformDeviceFactsPanel({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const [textScalePercent, setTextScalePercent] = useState<number>(100)
  const [facts, setFacts] = useState<DeviceFactParts[] | null>(null)
  const [signals, setSignals] = useState<DeviceSignals | null>(null)
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    let live = true
    void readSignals(textScalePercent).then((next) => {
      if (!live) return
      setSignals(next)
      setFacts(deviceFactParts(next))
    })
    return () => {
      live = false
    }
  }, [textScalePercent])

  const copy = useCallback(async () => {
    if (!signals) return
    try {
      await navigator.clipboard.writeText(deviceSummary(signals))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [signals])

  // Latin identifiers and decimals are isolated so punctuation beside them stays where it reads.
  const iso = (v: string | number): string | number =>
    typeof v === 'number' ? v : `\u2066${v}\u2069`
  const factValue = (fact: DeviceFactParts): string => {
    const params: Record<string, string | number> = {}
    for (const [k, v] of Object.entries(fact.params)) {
      params[k] = k === 'surface' ? t(`s39.dfp.tok.${String(v)}`) : iso(v)
    }
    for (const [k, list] of Object.entries(fact.lists)) {
      const sep = k === 'signals' ? t('s39.net.sep') : t('s39.dfp.then')
      params[k] = list.map((x) => t(`s39.dfp.tok.${x}`)).join(sep)
    }
    return t(`s39.dfp.v.${fact.valueKey}`, params)
  }
  const factRule = (fact: DeviceFactParts): string =>
    fact.rules
      .map((r) =>
        r.rule === undefined
          ? `\u2066${r.id}\u2069`
          : t('s39.dfp.rule', { id: `\u2066${r.id}\u2069`, n: r.rule }),
      )
      .join(t('s39.net.sep'))

  return (
    <Panel
      title={t('s39.dfp.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()} disabled={!signals}>
          <Copy aria-hidden className="size-4" />
          {t('s39.dfp.copy')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('s39.dfp.intro')}</p>

      {facts === null ? (
        <p className="text-sm text-tertiary">{t('s39.dfp.reading')}</p>
      ) : (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {facts.map((fact) => (
            <div key={fact.key} className="flex flex-col gap-0.5">
              <dt className="text-tertiary">{t(`s39.dfp.label.${fact.key}`)}</dt>
              <dd>{factValue(fact)}</dd>
              <dd className="text-xs text-tertiary">{factRule(fact)}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm" htmlFor="device-text-scale">
          {t('s39.dfp.textScale')}
        </label>
        <select
          id="device-text-scale"
          className="rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11 text-sm"
          value={textScalePercent}
          onChange={(event) => setTextScalePercent(Number(event.target.value))}
        >
          {TEXT_SCALES.map((scale) => (
            <option key={scale} value={scale}>
              {scale}%
            </option>
          ))}
        </select>
        {signals && isNarrow(signals.viewportPx) ? (
          <span className="text-xs text-tertiary">{t('s39.dfp.narrow')}</span>
        ) : null}
      </div>

      {copied === 'copied' ? <Callout tone="success">{t('s39.dfp.copied')}</Callout> : null}
      {copied === 'failed' ? <Callout tone="warning">{t('s39.dfp.clipboard')}</Callout> : null}
    </Panel>
  )
}
