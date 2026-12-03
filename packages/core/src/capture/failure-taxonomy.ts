/**
 * CRL-006: every capture failure maps to one of nine codes, and each code has one plain sentence and
 * one action. Two codes never share a sentence, and a code without a sentence fails a test
 * (spec 17.08). The module is named for the taxonomy so it does not shadow `src/errors`.
 */
export const CAPTURE_FAILURE_CODES = [
  'network',
  'auth',
  'size',
  'type',
  'permission',
  'storage',
  'parse',
  'rate_limit',
  'server',
] as const

export type CaptureFailureCode = (typeof CAPTURE_FAILURE_CODES)[number]

export interface CaptureFailure {
  sentence: string
  action: string
  retryable: boolean
}

/** Rule 1 and 2: one sentence key, one action key and a retryable flag per code. */
export const CAPTURE_FAILURES: Record<CaptureFailureCode, CaptureFailure> = {
  network: {
    sentence: 'capture.reliability.failure.network',
    action: 'capture.reliability.action.network',
    retryable: true,
  },
  auth: {
    sentence: 'capture.reliability.failure.auth',
    action: 'capture.reliability.action.auth',
    retryable: false,
  },
  size: {
    sentence: 'capture.reliability.failure.size',
    action: 'capture.reliability.action.size',
    retryable: false,
  },
  type: {
    sentence: 'capture.reliability.failure.type',
    action: 'capture.reliability.action.type',
    retryable: false,
  },
  permission: {
    sentence: 'capture.reliability.failure.permission',
    action: 'capture.reliability.action.permission',
    retryable: false,
  },
  storage: {
    sentence: 'capture.reliability.failure.storage',
    action: 'capture.reliability.action.storage',
    retryable: true,
  },
  parse: {
    sentence: 'capture.reliability.failure.parse',
    action: 'capture.reliability.action.parse',
    retryable: false,
  },
  rate_limit: {
    sentence: 'capture.reliability.failure.rate_limit',
    action: 'capture.reliability.action.rate_limit',
    retryable: true,
  },
  server: {
    sentence: 'capture.reliability.failure.server',
    action: 'capture.reliability.action.server',
    retryable: true,
  },
}

/** Rule 3: the code is logged, the sentence is shown. */
export function failureFor(code: CaptureFailureCode): CaptureFailure {
  return CAPTURE_FAILURES[code]
}

/** Rule 4: any code without a sentence is reported, so a new code cannot ship silently. */
export function missingSentences(
  codes: readonly CaptureFailureCode[] = CAPTURE_FAILURE_CODES,
): CaptureFailureCode[] {
  return codes.filter((code) => {
    const entry = CAPTURE_FAILURES[code]
    return entry === undefined || entry.sentence.trim() === '' || entry.action.trim() === ''
  })
}

/** Rule 5: two codes never share a sentence. */
export function duplicateSentences(): string[] {
  const seen = new Map<string, number>()
  for (const code of CAPTURE_FAILURE_CODES) {
    const sentence = CAPTURE_FAILURES[code].sentence
    seen.set(sentence, (seen.get(sentence) ?? 0) + 1)
  }
  return [...seen.entries()].filter(([, count]) => count > 1).map(([sentence]) => sentence)
}

export function isCaptureFailureCode(value: string): value is CaptureFailureCode {
  return (CAPTURE_FAILURE_CODES as readonly string[]).includes(value)
}
