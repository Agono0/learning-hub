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
import {
  deviceFacts,
  deviceSummary,
  isNarrow,
  type DeviceFact,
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
  let freeBytes: number | null = null
  try {
    const estimate = await nav?.storage?.estimate?.()
    freeBytes = typeof estimate?.quota === 'number' ? estimate.quota : null
  } catch {
    freeBytes = null
  }
  return {
    memoryGb:
      typeof (nav as (Navigator & { deviceMemory?: number }) | undefined)?.deviceMemory === 'number'
        ? (nav as Navigator & { deviceMemory?: number }).deviceMemory!
        : null,
    cores: typeof nav?.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
    freeBytes,
    viewportPx: typeof window === 'undefined' ? 1024 : window.innerWidth,
    pointerFine:
      typeof window === 'undefined' ? true : window.matchMedia('(pointer: fine)').matches,
    textScalePercent,
    platform: platformFamily(),
    imageFormatSupported: true,
  }
}

export function PlatformDeviceFactsPanel() {
  const [textScalePercent, setTextScalePercent] = useState<number>(100)
  const [facts, setFacts] = useState<DeviceFact[] | null>(null)
  const [signals, setSignals] = useState<DeviceSignals | null>(null)
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    let live = true
    void readSignals(textScalePercent).then((next) => {
      if (!live) return
      setSignals(next)
      setFacts(deviceFacts(next))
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

  return (
    <Panel
      title="This device"
      actions={
        <Button variant="secondary" onClick={() => void copy()} disabled={!signals}>
          <Copy aria-hidden className="size-4" />
          Copy summary
        </Button>
      }
    >
      <p className="text-sm text-muted-foreground">
        What the platform layer decided about this device, and the rule behind each decision. Read
        on the device; nothing here is stored or sent.
      </p>

      {facts === null ? (
        <p className="text-sm text-muted-foreground">Reading the device…</p>
      ) : (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {facts.map((fact) => (
            <div key={fact.key} className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">{fact.label}</dt>
              <dd>{fact.value}</dd>
              <dd className="text-xs text-muted-foreground">{fact.rule}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm" htmlFor="device-text-scale">
          Text scale
        </label>
        <select
          id="device-text-scale"
          className="rounded border px-2 py-1 text-sm"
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
          <span className="text-xs text-muted-foreground">
            Narrow window: secondary panels collapse before content.
          </span>
        ) : null}
      </div>

      {copied === 'copied' ? <Callout tone="success">Summary copied.</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">
          The clipboard is unavailable here; select the lines above instead.
        </Callout>
      ) : null}
    </Panel>
  )
}
