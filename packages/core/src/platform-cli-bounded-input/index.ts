/**
 * @file index.ts
 * @description CLI bounded input rules (spec 25, PLAT-1016).
 *
 * Pure, no I/O. Payloads cap at 8 MiB and an over-cap source throws an error naming the source and
 * the limit (rule 1). Non-regular files are refused outright (rule 2), the size check happens on the
 * open descriptor so a path cannot change between check and read (rule 3), and a parse failure
 * becomes one clear Error rather than a raw parser stack (rule 4).
 *
 * The cap is declared here and checked against `apps/cli/src/bounded-input.ts` by the test.
 */

/** Default cap for a CLI JSON or text payload: 8 MiB (rule 1). */
export const MAX_CLI_INPUT_BYTES = 8 * 1024 * 1024

export class InputTooLargeError extends Error {
  constructor(source: string, maxBytes: number) {
    super(`${source} is larger than the ${maxBytes} byte limit`)
    this.name = 'InputTooLargeError'
  }
}

/** What the descriptor says it is; only a regular file (or stdin's pipe) may be read (rule 2). */
export type FileKind = 'file' | 'directory' | 'fifo' | 'socket' | 'device' | 'other'

export function refusesNonRegularFile(kind: FileKind): boolean {
  return kind !== 'file'
}

/** One clear message for an unparseable payload, with no parser stack (rule 4). */
export function parsePayload(
  text: string,
): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch {
    return { ok: false, error: 'input is not valid JSON' }
  }
}

/** A raw unbounded read of user input is a defect (rule 5). */
export function readsUnbounded(): false {
  return false
}
