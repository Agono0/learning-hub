/**
 * A small QR encoder (spec 17.34 QRS-003). Pure and offline: no network, no dependency.
 *
 * Byte mode only, error-correction level L only, versions 1 to 10 (up to 271 bytes of UTF-8). Text
 * that does not fit gives null and the page says so. The result is a square grid of dark modules the
 * page draws itself; the size and the level are returned so the screen can name them.
 */

export const QR_EC_LEVEL = 'L' as const
export const QR_MAX_BYTES = 271

/** Per version 1..10 at level L: total codewords, EC codewords per block, number of blocks. */
const VERSIONS: ReadonlyArray<readonly [number, number, number]> = [
  [26, 7, 1],
  [44, 10, 1],
  [70, 15, 1],
  [100, 20, 1],
  [134, 26, 1],
  [172, 18, 2],
  [196, 20, 2],
  [242, 24, 2],
  [292, 30, 2],
  [346, 18, 4],
]

const ALIGN: ReadonlyArray<readonly number[]> = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
]

export interface QrMatrix {
  /** Modules per side. */
  size: number
  version: number
  level: typeof QR_EC_LEVEL
  /** Row-major, true is a dark module. */
  modules: boolean[][]
}

const EXP: number[] = []
const LOG: number[] = []
;(() => {
  let x = 1
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x
    LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
})()

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return EXP[((LOG[a] as number) + (LOG[b] as number)) % 255] as number
}

function generator(degree: number): number[] {
  let poly = [1]
  for (let i = 0; i < degree; i += 1) {
    const next = new Array<number>(poly.length + 1).fill(0)
    for (let j = 0; j < poly.length; j += 1) {
      next[j] = (next[j] as number) ^ (poly[j] as number)
      next[j + 1] = (next[j + 1] as number) ^ gfMul(poly[j] as number, EXP[i] as number)
    }
    poly = next
  }
  return poly
}

function remainder(data: number[], degree: number): number[] {
  const gen = generator(degree)
  const rem = new Array<number>(degree).fill(0)
  for (const byte of data) {
    const factor = byte ^ (rem.shift() as number)
    rem.push(0)
    for (let i = 0; i < degree; i += 1) {
      rem[i] = (rem[i] as number) ^ gfMul(gen[i + 1] as number, factor)
    }
  }
  return rem
}

function dataCodewords(version: number): number {
  const [total, ec, blocks] = VERSIONS[version - 1] as readonly [number, number, number]
  return total - ec * blocks
}

function capacityBytes(version: number): number {
  const countBits = version >= 10 ? 16 : 8
  return Math.floor((dataCodewords(version) * 8 - 4 - countBits) / 8)
}

function bchFormat(data: number): number {
  let rem = data
  for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
  return ((data << 10) | rem) ^ 0x5412
}

function bchVersion(version: number): number {
  let rem = version
  for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
  return (version << 12) | rem
}

function maskBit(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0
    case 1:
      return r % 2 === 0
    case 2:
      return c % 3 === 0
    case 3:
      return (r + c) % 3 === 0
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
  }
}

function penalty(m: boolean[][]): number {
  const n = m.length
  let score = 0
  const line = (get: (i: number) => boolean) => {
    let run = 1
    for (let i = 1; i < n; i += 1) {
      if (get(i) === get(i - 1)) {
        run += 1
        if (run === 5) score += 3
        else if (run > 5) score += 1
      } else run = 1
    }
    const bits = Array.from({ length: n }, (_, i) => (get(i) ? 1 : 0)).join('')
    for (let i = 0; i + 11 <= n; i += 1) {
      const w = bits.slice(i, i + 11)
      if (w === '10111010000' || w === '00001011101') score += 40
    }
  }
  for (let r = 0; r < n; r += 1) line((i) => (m[r] as boolean[])[i] as boolean)
  for (let c = 0; c < n; c += 1) line((i) => (m[i] as boolean[])[c] as boolean)
  for (let r = 0; r < n - 1; r += 1) {
    for (let c = 0; c < n - 1; c += 1) {
      const v = (m[r] as boolean[])[c]
      if (
        v === (m[r] as boolean[])[c + 1] &&
        v === (m[r + 1] as boolean[])[c] &&
        v === (m[r + 1] as boolean[])[c + 1]
      )
        score += 3
    }
  }
  let dark = 0
  for (const row of m) for (const v of row) if (v) dark += 1
  score += Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10
  return score
}

/** Encodes text as a QR code, or null when it is empty or longer than 271 UTF-8 bytes. */
export function encodeQr(text: string): QrMatrix | null {
  const bytes = Array.from(new TextEncoder().encode(text))
  if (bytes.length === 0 || bytes.length > QR_MAX_BYTES) return null
  let version = 1
  while (capacityBytes(version) < bytes.length) version += 1
  const [total, ecLen, blocks] = VERSIONS[version - 1] as readonly [number, number, number]
  const dataLen = dataCodewords(version)

  const bits: number[] = []
  const push = (value: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1)
  }
  push(0b0100, 4)
  push(bytes.length, version >= 10 ? 16 : 8)
  for (const b of bytes) push(b, 8)
  push(0, Math.min(4, dataLen * 8 - bits.length))
  while (bits.length % 8 !== 0) bits.push(0)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0
    for (let j = 0; j < 8; j += 1) v = (v << 1) | (bits[i + j] as number)
    data.push(v)
  }
  for (let pad = 0xec; data.length < dataLen; pad ^= 0xec ^ 0x11) data.push(pad)

  const shortLen = Math.floor(dataLen / blocks)
  const longBlocks = dataLen % blocks
  const dataBlocks: number[][] = []
  let at = 0
  for (let b = 0; b < blocks; b += 1) {
    const len = shortLen + (b >= blocks - longBlocks ? 1 : 0)
    dataBlocks.push(data.slice(at, at + len))
    at += len
  }
  const ecBlocks = dataBlocks.map((d) => remainder(d, ecLen))
  const out: number[] = []
  for (let i = 0; i <= shortLen; i += 1) {
    for (const d of dataBlocks) if (i < d.length) out.push(d[i] as number)
  }
  for (let i = 0; i < ecLen; i += 1) for (const e of ecBlocks) out.push(e[i] as number)
  if (out.length !== total) return null

  const size = version * 4 + 17
  const grid: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const fn: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const set = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return
    ;(grid[r] as boolean[])[c] = dark
    ;(fn[r] as boolean[])[c] = true
  }
  const finder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const edge = dr === 0 || dr === 6 || dc === 0 || dc === 6
        const core = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6
        set(r0 + dr, c0 + dc, inside && (edge || core))
      }
    }
  }
  finder(0, 0)
  finder(0, size - 7)
  finder(size - 7, 0)
  for (let i = 8; i < size - 8; i += 1) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  const pos = ALIGN[version - 1] as readonly number[]
  for (const r of pos) {
    for (const c of pos) {
      const last = pos.length - 1
      if ((r === 6 && c === 6) || (r === 6 && c === pos[last]) || (r === pos[last] && c === 6))
        continue
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1)
        }
      }
    }
  }
  // Reserve format areas, then the dark module.
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      set(8, i, false)
      set(i, 8, false)
    }
  }
  for (let i = 0; i < 8; i += 1) {
    set(8, size - 1 - i, false)
    set(size - 1 - i, 8, false)
  }
  set(size - 8, 8, true)
  if (version >= 7) {
    const v = bchVersion(version)
    for (let i = 0; i < 18; i += 1) {
      const dark = ((v >>> i) & 1) === 1
      const a = size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      set(a, b, dark)
      set(b, a, dark)
    }
  }

  // Place data bits in the zigzag.
  const stream: boolean[] = []
  for (const cw of out) for (let i = 7; i >= 0; i -= 1) stream.push(((cw >>> i) & 1) === 1)
  let bi = 0
  let up = true
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let k = 0; k < size; k += 1) {
      const r = up ? size - 1 - k : k
      for (let dc = 0; dc < 2; dc += 1) {
        const c = right - dc
        if (!(fn[r] as boolean[])[c]) {
          ;(grid[r] as boolean[])[c] = bi < stream.length ? (stream[bi] as boolean) : false
          bi += 1
        }
      }
    }
    up = !up
  }

  let best: boolean[][] | null = null
  let bestScore = Infinity
  for (let mask = 0; mask < 8; mask += 1) {
    const m = grid.map((row, r) =>
      row.map((v, c) => ((fn[r] as boolean[])[c] ? v : v !== maskBit(mask, r, c))),
    )
    const f = bchFormat((0b01 << 3) | mask) // level L is 01
    const put = (r: number, c: number, dark: boolean) => {
      ;(m[r] as boolean[])[c] = dark
    }
    for (let i = 0; i < 15; i += 1) {
      const dark = ((f >>> i) & 1) === 1
      if (i < 6) put(i, 8, dark)
      else if (i < 8) put(i + 1, 8, dark)
      else put(size - 15 + i, 8, dark)
      if (i < 8) put(8, size - 1 - i, dark)
      else if (i < 9) put(8, 15 - i, dark)
      else put(8, 14 - i, dark)
    }
    const s = penalty(m)
    if (s < bestScore) {
      bestScore = s
      best = m
    }
  }
  return { size, version, level: QR_EC_LEVEL, modules: best as boolean[][] }
}

/** The line shown beside a created code: its size and error-correction level. */
export function qrDescription(m: QrMatrix): string {
  return `${m.size} by ${m.size} modules, version ${m.version}, error correction level ${m.level} (about 7% of the code can be damaged)`
}
