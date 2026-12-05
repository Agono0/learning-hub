/**
 * @file counted.ts
 * @description A diagnostics sentence that carries a number, written through the one message
 * formatter: the number is a message argument, so it follows the stored numerals preference and
 * the noun beside it comes from an ICU plural block, not from a string join. A number is passed as
 * `n`; several numbers are passed by name.
 */
import { formatMessage } from '@learning-hub/core/i18n/plural'
import { formatAppNumber } from '@/lib/format'

export function counted(
  template: string,
  lang: 'en' | 'ar',
  args: number | Record<string, string | number>,
): string {
  const params = typeof args === 'number' ? { n: args } : args
  return formatMessage(template, params, lang === 'ar' ? 'ar-EG' : 'en', null, undefined, (v) =>
    typeof v === 'number' ? formatAppNumber(v) : v,
  )
}
