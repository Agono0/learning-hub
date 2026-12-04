import React from 'react'
import { formatMetric } from '@/lib/studio-a11y'

/**
 * A label and its number as two elements. The label (with its colon) resolves its own direction
 * from its first letter, and the figure (number plus percent sign or unit) is a left-to-right
 * isolate, so in an Arabic page the percent sign stays on the digits and the colon stays with the
 * label. Use it wherever `Label: 70%` would otherwise be one string.
 */
export function MetricText({
  label,
  value,
  unit = '',
  separator,
  className,
  valueClassName,
}: {
  label: string
  value: string | number
  unit?: string
  separator?: string
  className?: string
  valueClassName?: string
}) {
  const m = formatMetric(label, value, unit, { separator })
  return (
    <span className={className}>
      <bdi dir="auto">{m.label}</bdi>{' '}
      <bdi dir="ltr" className={valueClassName}>
        {m.figure}
      </bdi>
    </span>
  )
}
