/**
 * Copy rules for the words a person reads (LBL-001).
 *
 * The app writes its own English and Arabic copy, and nothing checked that copy against the rules
 * the product set for it: a button that reads like a sentence, a sentence that blames the reader, a
 * wall of text in an error, an emdash, slang. These are cheap to catch before a string ships and
 * expensive to catch after a translator has already carried them into another language.
 *
 * This module checks wording only. Syntax is owned by `../i18n/message-lint`, which decides whether
 * a template parses and whether a plural carries the categories its locale needs; a caller that
 * wants both runs both. Nothing here rewrites a string: every finding names the rule it broke so a
 * writer can decide.
 *
 * The word lists are deliberately short and stated as starting points rather than complete. A
 * finding is a prompt to look, not a verdict, which is why blame and slang findings carry the
 * `warning` severity a caller can choose to ignore.
 */

/** Every rule this module can report, with the sentence it enforces. */
export const COPY_RULES = {
  'no-blame': 'Say what happened and what to do, never that the reader did something wrong.',
  'one-idea': 'One idea per sentence, under twenty words.',
  'no-emdash': 'No emdash. Use a comma or a full stop.',
  'no-slang': 'No slang or chat shorthand.',
  'button-verb': 'A button label starts with a verb.',
  'button-punctuation': 'A button label carries no full stop.',
} as const

export type CopyRule = keyof typeof COPY_RULES

export type CopySeverity = 'warning' | 'error'

export interface CopyIssue {
  severity: CopySeverity
  rule: CopyRule
  /** The offending fragment, short enough to show beside a string in a review. */
  fragment: string
  message: string
}

/** What kind of string is being checked, which decides the button rules. */
export type CopyKind = 'message' | 'button' | 'empty-state'

export interface CopyOptions {
  kind?: CopyKind
  /** Words allowed above the twenty word limit, such as a legal sentence quoted in full. */
  maxWords?: number
}

/** The longest a sentence may be before it is more than one idea (LBL-001.3). */
export const COPY_MAX_WORDS = 20

/**
 * Words that blame the reader instead of describing the situation. Kept to the forms that read as
 * an accusation in a product sentence; "error" alone is not here because a log line is not copy.
 */
const BLAME_WORDS = [
  'invalid',
  'illegal',
  'forbidden',
  'denied',
  'not allowed',
  'you must',
  'you failed',
  'you forgot',
  'you cannot',
  "you can't",
  'bad request',
  'wrong',
  'stupid',
]

const SLANG_WORDS = [
  'gonna',
  'wanna',
  'kinda',
  'sorta',
  'dunno',
  "ain't",
  'lol',
  'omg',
  'ya',
  'yall',
  "y'all",
]

/**
 * Verbs a button may start with. A first word outside this list is reported as a warning, not an
 * error, because the list cannot cover every verb the product will ever need.
 */
const BUTTON_VERBS = [
  'add',
  'apply',
  'back',
  'cancel',
  'change',
  'choose',
  'clear',
  'close',
  'confirm',
  'connect',
  'continue',
  'copy',
  'create',
  'delete',
  'disable',
  'dismiss',
  'download',
  'edit',
  'enable',
  'export',
  'go',
  'hide',
  'import',
  'invite',
  'keep',
  'leave',
  'link',
  'manage',
  'move',
  'open',
  'pin',
  'publish',
  'remove',
  'rename',
  'replace',
  'reset',
  'restore',
  'retry',
  'save',
  'search',
  'send',
  'set',
  'share',
  'show',
  'sign',
  'skip',
  'start',
  'stop',
  'try',
  'turn',
  'unpin',
  'update',
  'upload',
  'view',
]

/** Splits a message into sentences without needing a language model: full stop, question, bang. */
function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
}

function words(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean)
}

function firstWord(text: string): string {
  return (words(text)[0] ?? '').replace(/[^\p{L}\p{N}'-]/gu, '').toLowerCase()
}

function findWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // A word boundary in the source language: "invalid" must not fire inside "invalidated".
  return new RegExp(`(^|[^\\p{L}])${escaped}([^\\p{L}]|$)`, 'iu').test(text)
}

/**
 * Checks one string against the copy rules and returns every finding, in rule order. An empty array
 * means nothing to look at, not that the string is good: a rule this module does not check yet
 * cannot report.
 */
export function lintCopy(text: string, options: CopyOptions = {}): CopyIssue[] {
  const kind = options.kind ?? 'message'
  const maxWords = options.maxWords ?? COPY_MAX_WORDS
  const issues: CopyIssue[] = []
  const trimmed = text.trim()
  if (!trimmed) return issues

  for (const sentence of sentences(trimmed)) {
    const count = words(sentence).length
    if (count > maxWords) {
      issues.push({
        severity: 'error',
        rule: 'one-idea',
        fragment: words(sentence).slice(0, 8).join(' ') + '…',
        message: `sentence runs to ${count} words; split it into one idea per sentence`,
      })
    }
  }

  for (const word of BLAME_WORDS) {
    if (findWord(trimmed, word)) {
      issues.push({
        severity: 'warning',
        rule: 'no-blame',
        fragment: word,
        message: `"${word}" blames the reader; say what happened and what to do instead`,
      })
    }
  }

  if (trimmed.includes('—')) {
    issues.push({
      severity: 'error',
      rule: 'no-emdash',
      fragment: '—',
      message: 'emdash in copy; use a comma or a full stop',
    })
  }

  for (const word of SLANG_WORDS) {
    if (findWord(trimmed, word)) {
      issues.push({
        severity: 'warning',
        rule: 'no-slang',
        fragment: word,
        message: `"${word}" is slang or shorthand; write the full word`,
      })
    }
  }

  if (kind === 'button') {
    const label = trimmed.replace(/…$/, '').trim()
    const start = firstWord(label)
    if (start && !BUTTON_VERBS.includes(start)) {
      issues.push({
        severity: 'warning',
        rule: 'button-verb',
        fragment: start,
        message: `"${start}" is not in the button verb list; a label starts with a verb`,
      })
    }
    if (/[.!?]$/.test(label)) {
      issues.push({
        severity: 'error',
        rule: 'button-punctuation',
        fragment: label,
        message: 'button label ends with punctuation; a label is not a sentence',
      })
    }
  }

  return issues
}

/** The findings that must be fixed before a string ships. */
export function blockingCopyIssues(text: string, options: CopyOptions = {}): CopyIssue[] {
  return lintCopy(text, options).filter((issue) => issue.severity === 'error')
}

/** True when a string passes every rule this module can check. */
export function copyIsClean(text: string, options: CopyOptions = {}): boolean {
  return lintCopy(text, options).length === 0
}
