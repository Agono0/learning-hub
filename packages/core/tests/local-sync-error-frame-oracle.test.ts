/**
 * Differential oracle for the local-sync error frame parser.
 *
 * The zod schema below is the one `packages/core/src/local-sync/protocol.ts` used to hold, kept
 * here as the reference: the same literal, the same two non-empty strings, the same tolerance of
 * extra fields. `parseErrorFrame` answers `null` where the schema refused, so the comparison is
 * "did the reference accept it, and what did both sides make of the code". When the last zod import
 * leaves `packages/core/src`, this file and its schema retire with it.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { WIRE_ERROR_CODES, parseErrorFrame } from '../src/local-sync/protocol'

const reference = z.object({
  type: z.literal('error'),
  sessionId: z.string().min(1),
  code: z.string().min(1),
})

const FRAMES: { label: string; text: string }[] = [
  {
    label: 'a known code',
    text: JSON.stringify({ type: 'error', sessionId: 's-1', code: 'busy' }),
  },
  {
    label: 'an unknown code',
    text: JSON.stringify({ type: 'error', sessionId: 's-1', code: 'mystery' }),
  },
  {
    label: 'extra fields are ignored',
    text: JSON.stringify({ type: 'error', sessionId: 's-1', code: 'busy', detail: 'x' }),
  },
  {
    label: 'a wrong type value',
    text: JSON.stringify({ type: 'notice', sessionId: 's', code: 'busy' }),
  },
  { label: 'a missing type', text: JSON.stringify({ sessionId: 's', code: 'busy' }) },
  {
    label: 'an empty session id',
    text: JSON.stringify({ type: 'error', sessionId: '', code: 'busy' }),
  },
  { label: 'an empty code', text: JSON.stringify({ type: 'error', sessionId: 's', code: '' }) },
  { label: 'a numeric code', text: JSON.stringify({ type: 'error', sessionId: 's', code: 7 }) },
  { label: 'a missing code', text: JSON.stringify({ type: 'error', sessionId: 's' }) },
  { label: 'an array', text: JSON.stringify([{ type: 'error', sessionId: 's', code: 'busy' }]) },
  { label: 'a bare string', text: JSON.stringify('error') },
  { label: 'null', text: 'null' },
  { label: 'malformed json', text: '{"type":"error",' },
  { label: 'empty text', text: '' },
]

describe('parseErrorFrame answers what the schema decided', () => {
  for (const { label, text } of FRAMES) {
    it(label, () => {
      let parsedJson: unknown
      let jsonOk = true
      try {
        parsedJson = JSON.parse(text)
      } catch {
        jsonOk = false
      }
      const oracleAccepted = jsonOk && reference.safeParse(parsedJson).success

      const unknownSeen: unknown[] = []
      const result = parseErrorFrame(text, (raw) => unknownSeen.push(raw))

      expect({ label, accepted: result !== null }).toEqual({ label, accepted: oracleAccepted })
      if (result === null) {
        expect({ label, unknownSeen }).toEqual({ label, unknownSeen: [] })
        return
      }
      // A known code passes through; an unknown one degrades to bad_chunk and is reported.
      const rawCode = (parsedJson as { code: string }).code
      const known = (WIRE_ERROR_CODES as readonly string[]).includes(rawCode)
      expect({ label, code: result.code }).toEqual({ label, code: known ? rawCode : 'bad_chunk' })
      expect({ label, reported: unknownSeen.length }).toEqual({ label, reported: known ? 0 : 1 })
    })
  }
})
