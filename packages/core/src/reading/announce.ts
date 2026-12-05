/**
 * What a screen reader says for formulas and code (spec 18/07 RAX-009).
 *
 * A formula announces its readable form and offers the raw expression beside it; a code block announces its
 * language and keeps its indentation, because indentation is syntax in Python and structure everywhere else.
 * The functions here only decide the words and the shape of the text; the reader puts them in a label.
 */

export interface FormulaAnnouncement {
  /** What is said first: the readable form. */
  spoken: string
  /** The raw expression, for the listener who wants it read literally. */
  raw: string
}

export function formulaAnnouncement(readable: string, raw: string): FormulaAnnouncement {
  const spoken = readable.trim()
  return {
    spoken: spoken === '' ? raw.trim() : spoken,
    raw: raw.trim(),
  }
}

/** One label that carries both forms, so a single aria-label is enough. */
export function formulaLabel(readable: string, raw: string): string {
  const { spoken, raw: literal } = formulaAnnouncement(readable, raw)
  return spoken === literal ? spoken : `${spoken} (${literal})`
}

export interface CodeAnnouncement {
  language: string
  /** The code with its indentation intact and tabs made consistent (four spaces). */
  text: string
  lineCount: number
}

export function codeAnnouncement(code: string, language?: string | null): CodeAnnouncement {
  const text = code.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/\s+$/g, '')
  const lang = (language ?? '').trim().toLowerCase()
  return {
    language: lang === '' ? 'text' : lang,
    text,
    lineCount: text === '' ? 0 : text.split('\n').length,
  }
}

/** The label a code block carries: its language first, then how long it is. */
export function codeLabel(code: string, language?: string | null): string {
  const { language: lang, lineCount } = codeAnnouncement(code, language)
  if (lineCount === 0) return `${lang}, empty`
  return `${lang}, ${lineCount} ${lineCount === 1 ? 'line' : 'lines'}`
}
