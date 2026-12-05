/**
 * Learning HUB: pseudo-locale for layout checks (I18N-008). Accents letters,
 * pads about 30 percent and keeps `{params}` and plural syntax untouched.
 * Dev and test only; it is not a shipped locale.
 */
const MAP: Record<string, string> = {
  a: 'à',
  b: 'ƀ',
  c: 'ç',
  d: 'ð',
  e: 'é',
  f: 'ƒ',
  g: 'ĝ',
  h: 'ĥ',
  i: 'ï',
  j: 'ĵ',
  k: 'ķ',
  l: 'ł',
  m: 'ɱ',
  n: 'ñ',
  o: 'ö',
  p: 'þ',
  q: 'ǫ',
  r: 'ŕ',
  s: 'š',
  t: 'ţ',
  u: 'ü',
  v: 'ṽ',
  w: 'ŵ',
  x: 'ẋ',
  y: 'ý',
  z: 'ž',
  A: 'À',
  B: 'Ɓ',
  C: 'Ç',
  D: 'Ð',
  E: 'É',
  F: 'Ƒ',
  G: 'Ĝ',
  H: 'Ĥ',
  I: 'Ï',
  J: 'Ĵ',
  K: 'Ķ',
  L: 'Ł',
  M: 'Ṁ',
  N: 'Ñ',
  O: 'Ö',
  P: 'Þ',
  Q: 'Ǫ',
  R: 'Ŕ',
  S: 'Š',
  T: 'Ţ',
  U: 'Ü',
  V: 'Ṽ',
  W: 'Ŵ',
  X: 'Ẋ',
  Y: 'Ý',
  Z: 'Ž',
}

export function pseudoLocalize(input: string): string {
  let out = ''
  let depth = 0
  let letters = 0
  for (const ch of input) {
    if (ch === '{') depth++
    if (depth === 0) {
      const mapped = MAP[ch]
      if (mapped) letters++
      out += mapped ?? ch
    } else if (depth > 0) {
      out += ch
    }
    if (ch === '}' && depth > 0) depth--
  }
  const pad = '~'.repeat(Math.ceil(letters * 0.3))
  return pad ? `[${out} ${pad}]` : `[${out}]`
}
