'use client'

import { useEffect, useState } from 'react'
import { SectionHeader } from '@/components/ui/section-header'
import {
  clearRequestSamples,
  slowRequests,
  subscribeRequestSamples,
  summarizeByPath,
  type PathSummary,
} from '@/lib/request-timing'

/**
 * Settings section that answers "what is actually slow".
 *
 * It exists because the alternative answer is "the app feels slow", which nobody can
 * act on. The list is per path and slowest first, so one bad endpoint cannot hide
 * behind hundreds of fast ones.
 *
 * Copy is English-only for now, like the rest of this settings block.
 */
function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`
}

export function PerformanceSection() {
  const [rows, setRows] = useState<PathSummary[]>([])
  const [empty, setEmpty] = useState(true)

  useEffect(() => {
    const update = () => {
      const samples = slowRequests(200)
      setRows(summarizeByPath(samples))
      setEmpty(samples.length === 0)
    }
    update()
    return subscribeRequestSamples(update)
  }, [])

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <SectionHeader title="Slow requests" />
      <p className="mt-1 text-sm text-[var(--muted)]">
        Calls that took over a second, or failed. Kept for this session only.
      </p>
      {empty ? (
        <p className="mt-2 text-sm text-[var(--muted)]">
          Nothing slow recorded yet. This fills in as you use the app.
        </p>
      ) : (
        <>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--muted)]">
                <th className="py-1 font-medium">Path</th>
                <th className="py-1 text-right font-medium">Calls</th>
                <th className="py-1 text-right font-medium">Typical</th>
                <th className="py-1 text-right font-medium">Worst</th>
                <th className="py-1 text-right font-medium">Failed</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.path} className="border-t border-[var(--border)]">
                  <td className="py-1 font-mono text-xs">{row.path}</td>
                  <td className="py-1 text-right">{row.count}</td>
                  <td className="py-1 text-right">{formatMs(row.medianMs)}</td>
                  <td className="py-1 text-right">{formatMs(row.worstMs)}</td>
                  <td className="py-1 text-right">{row.failures > 0 ? row.failures : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            type="button"
            className="mt-3 text-sm underline"
            onClick={() => {
              clearRequestSamples()
              setRows([])
              setEmpty(true)
            }}
          >
            Clear this list
          </button>
        </>
      )}
    </div>
  )
}
