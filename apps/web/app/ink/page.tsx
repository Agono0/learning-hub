'use client'

/**
 * /ink: a vector handwriting page (spec 18/01). Strokes are saved on this device (localStorage) as the
 * compact payload from core, and the page can be downloaded as SVG. The saved copy is read in an effect,
 * never during render, so server and client markup match (no hydration mismatch).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, PenLine, Trash2 } from 'lucide-react'
import { decodeStroke, encodeStroke, type InkStroke } from '@learning-hub/core/ink/index'
import { Button, Callout, PageHeader, Skeleton } from '@/ui'
import { VectorInkPad, inkToSvg } from '@/ui/VectorInkPad'
import { createTranslator } from '@learning-hub/core'
import { useStoredSetting } from '@/lib/settings-store'
import { ClayIn } from '@/lib/motion'

const KEY = 'lh.ink.page.v1'

export default function InkPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const [strokes, setStrokes] = useState<InkStroke[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [padKey, setPadKey] = useState(0)
  const latest = useRef<InkStroke[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      const list: unknown = raw ? JSON.parse(raw) : []
      const out: InkStroke[] = []
      if (Array.isArray(list)) {
        list.forEach((item, i) => {
          const s = decodeStroke(`s${i}`, item)
          if (s) out.push(s)
        })
      }
      latest.current = out
      setStrokes(out)
    } catch {
      setError(t('l6.ink.readError'))
      setStrokes([])
    }
  }, [])

  const onChange = useCallback(
    (next: InkStroke[]) => {
      latest.current = next
      try {
        localStorage.setItem(KEY, JSON.stringify(next.map(encodeStroke)))
        setError(null)
      } catch {
        setError(t('l6.ink.saveError'))
      }
    },
    [t],
  )

  const download = () => {
    const blob = new Blob([inkToSvg(latest.current)], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ink-page.svg'
    a.click()
    URL.revokeObjectURL(url)
  }

  const clearAll = () => {
    latest.current = []
    try {
      localStorage.removeItem(KEY)
    } catch {
      // Nothing to clear if storage is unavailable.
    }
    setStrokes([])
    setPadKey((k) => k + 1)
  }

  return (
    <ClayIn className="space-y-5">
      <PageHeader
        icon={<PenLine className="h-6 w-6" aria-hidden />}
        title={t('l6.ink.title')}
        subtitle={t('l6.ink.subtitle')}
        actions={
          <>
            <Button variant="secondary" onClick={download} disabled={!strokes}>
              <Download className="h-4 w-4" aria-hidden /> {t('l6.ink.download')}
            </Button>
            <Button variant="ghost" onClick={clearAll} disabled={!strokes || strokes.length === 0}>
              <Trash2 className="h-4 w-4 text-rose-500" aria-hidden /> {t('l6.ink.clear')}
            </Button>
          </>
        }
      />
      {error && <Callout tone="warning">{error}</Callout>}
      {strokes ? (
        <VectorInkPad key={padKey} initialStrokes={strokes} onChange={onChange} />
      ) : (
        <Skeleton className="h-[420px] w-full rounded-2xl" />
      )}
    </ClayIn>
  )
}
