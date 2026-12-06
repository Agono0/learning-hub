/**
 * Learning HUB: bidi isolation for user text shown inside translated chrome
 * (LAN-003). Display only: never applied to stored data.
 */
const FSI = '\u2068'
const PDI = '\u2069'

export function isolate(text: string): string {
  return `${FSI}${text}${PDI}`
}

/**
 * The text with every isolate mark taken out: U+2066 LRI, U+2067 RLI, U+2068 FSI and U+2069 PDI.
 * `isolate` writes the FSI/PDI pair, but capture's URL wrapper and the exam numeral rule write
 * LRI/PDI, so a test that compares wording strips the whole range rather than the pair it expects.
 */
export function stripIsolates(text: string | null | undefined): string {
  return (text ?? '').replace(/[\u2066-\u2069]/g, '')
}

/**
 * A slot together with the marks that belong to its number: a leading `~`, `+` or minus sign, a
 * trailing `%` or Arabic percent sign, or a second slot after a slash (`{done}/{total}`). Isolating
 * the slot alone leaves those marks outside it, and in an Arabic sentence the percent sign then
 * detaches from its number and the ratio slash can swap sides. The run is isolated as one piece.
 */
export const NUMBER_RUN_SLOT = /([~+\u2212]?)\{(\w+)\}(?:\/\{(\w+)\})?([%\u066a])?/g

/**
 * Folds every slot that carries a sign, a percent sign or a ratio into one isolate, when all of its
 * slots have values. Other slots are left for the caller's plain fill.
 */
export function isolateNumberRuns(
  template: string,
  write: (name: string) => string | undefined,
): string {
  return template.replace(
    NUMBER_RUN_SLOT,
    (whole, sign: string, a: string, b: string | undefined, unit: string | undefined) => {
      if (!sign && b === undefined && !unit) return whole
      const first = write(a)
      const second = b === undefined ? undefined : write(b)
      if (first === undefined || (b !== undefined && second === undefined)) return whole
      const ratio = second === undefined ? '' : `/${second}`
      return isolate(`${sign}${first}${ratio}${unit ?? ''}`)
    },
  )
}
