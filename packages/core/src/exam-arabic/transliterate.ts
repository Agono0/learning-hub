/**
 * ARE-060: transliteration input mode. Latin letters typed into an Arabic answer field convert to
 * Arabic candidates, ranked, with the chosen one replacing the typed run. Real Arabic output only:
 * the map is Arabic script, never a Latin stand-in (spec 24.5).
 */
export interface Candidate {
  arabic: string
  rank: number
}

const TABLE: ReadonlyArray<readonly [string, string]> = [
  ['kh', 'خ'],
  ['sh', 'ش'],
  ['th', 'ث'],
  ['dh', 'ذ'],
  ['gh', 'غ'],
  ['aa', 'ا'],
  ['ee', 'ي'],
  ['oo', 'و'],
  ['a', 'ا'],
  ['b', 'ب'],
  ['t', 'ت'],
  ['j', 'ج'],
  ['h', 'ح'],
  ['d', 'د'],
  ['r', 'ر'],
  ['z', 'ز'],
  ['s', 'س'],
  ['f', 'ف'],
  ['q', 'ق'],
  ['k', 'ك'],
  ['l', 'ل'],
  ['m', 'م'],
  ['n', 'ن'],
  ['w', 'و'],
  ['y', 'ي'],
  ['i', 'ي'],
  ['u', 'و'],
  ['e', 'ي'],
  ['o', 'و'],
  ['p', 'ب'],
  ['v', 'ف'],
  ['g', 'غ'],
]

/** Rule: the longest matching key wins, so "kh" never becomes "k" then "h". */
export function transliterate(latin: string): string {
  const lower = latin.toLowerCase()
  let out = ''
  let index = 0
  while (index < lower.length) {
    const three = lower.slice(index, index + 3)
    const two = lower.slice(index, index + 2)
    const pair = TABLE.find(([key]) => key === two)
    const triple = TABLE.find(([key]) => key === three)
    if (triple !== undefined) {
      out += triple[1]
      index += 3
    } else if (pair !== undefined) {
      out += pair[1]
      index += 2
    } else {
      const single = TABLE.find(([key]) => key === lower[index])
      out += single === undefined ? lower[index] : single[1]
      index += 1
    }
  }
  return out
}

/** Rule: candidates are ranked, the exact map first, then the hamza and taa marbuta variants. */
export function candidates(latin: string): Candidate[] {
  const base = transliterate(latin)
  const out: Candidate[] = [{ arabic: base, rank: 0 }]
  if (base.includes('ا')) out.push({ arabic: base.replace(/ا/g, 'أ'), rank: 1 })
  if (base.endsWith('ه')) out.push({ arabic: `${base.slice(0, -1)}ة`, rank: 2 })
  if (base.endsWith('ي')) out.push({ arabic: `${base.slice(0, -1)}ى`, rank: 3 })
  return out
}

/** Rule: only a Latin run converts; an Arabic run typed on a real layout is left alone. */
export function convertRun(run: string): { converted: boolean; text: string } {
  const isLatin = /^[A-Za-z]+$/.test(run)
  return { converted: isLatin, text: isLatin ? transliterate(run) : run }
}
