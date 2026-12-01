/**
 * When JavaScript is off (NJS-001, spec 14.122).
 *
 * A respondent is a stranger on a browser we do not control: a school machine, a
 * decade-old phone, a reader who turned scripts off on purpose. So the published
 * form has a plain path that works before a single script runs, and the scripts
 * are the enhancement rather than the floor.
 *
 * Two honesty rules live here, away from the render:
 *
 * - The no-script path shows every question linearly. Conditional logic is a
 *   script feature, and a question hidden by a condition that can never run is
 *   an answer the form silently refuses to receive. So the plain page shows it
 *   all, and the owner is told at publish time which features need scripts
 *   instead of the respondent finding out.
 * - A pipe reads as the question it points at. `{{Your name}}` becomes "Your
 *   name" in the plain render, because the value it would print does not exist
 *   without scripts, and an unresolved brace on a stranger's screen is a bug
 *   they cannot report.
 *
 * The HTML here is deliberately small and complete: one form, real inputs, a
 * hidden idempotency key so a double send is still one answer, and a hidden
 * honeypot the same way the scripted page carries one.
 */

/** One question as the plain render needs it. */
export interface PlainQuestion {
  id: string
  label: string
  help: string
  required: boolean
  /** Read-only fields show a value and accept no edit (FFM-002 rule 10). */
  readOnly: boolean
  /** The database property type, which decides the input we render. */
  propertyType: string
  /** Choices for a select-like property, in the owner's order. */
  options?: { id: string; label: string }[]
  /** Text limit, so the browser enforces what the server enforces. */
  maxChars?: number
  /** Number bounds (FFM-002 rule 3: out of range is an error, never a clamp). */
  min?: number
  max?: number
  /** True when a condition decides whether this question shows (FFM-005). */
  conditional?: boolean
}

/** A script-only feature the owner should hear about before publishing. */
export type ScriptOnlyFeature = 'conditional' | 'piping' | 'resume'

const PIPE = /\{\{\s*([^{}]+?)\s*\}\}/g

/** Text with every pipe replaced by the plain text it points at. */
export function plainText(text: string): string {
  return (text ?? '').replace(PIPE, (_whole, inner: string) => String(inner).trim())
}

/** True when the text carries a pipe, which needs scripts to fill in. */
export function hasPipe(text: string): boolean {
  PIPE.lastIndex = 0
  return PIPE.test(text ?? '')
}

/**
 * The whole form, in order, with every question shown. A conditional question
 * keeps its flag so the page can say why it is here, and every pipe is already
 * plain text.
 */
export function linearQuestions(questions: readonly PlainQuestion[]): PlainQuestion[] {
  return questions.map((question) => ({
    ...question,
    label: plainText(question.label),
    help: plainText(question.help),
  }))
}

/**
 * The features that need scripts, for the publish checklist (NJS-001 rule 3).
 * Returned as codes, because the words belong to the interface's language.
 */
export function scriptOnlyFeatures(input: {
  conditionalFields: number
  pipedTexts: number
  savesDrafts: boolean
}): ScriptOnlyFeature[] {
  const features: ScriptOnlyFeature[] = []
  if (input.conditionalFields > 0) features.push('conditional')
  if (input.pipedTexts > 0) features.push('piping')
  if (input.savesDrafts) features.push('resume')
  return features
}

/** The direction and language a plain page carries, from the form's language. */
export function plainDirection(language: string | undefined): {
  language: 'en' | 'ar'
  dir: 'ltr' | 'rtl'
} {
  return language === 'ar' ? { language: 'ar', dir: 'rtl' } : { language: 'en', dir: 'ltr' }
}

/** HTML-escape a value before it reaches the page. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** The input family a property type renders as, without scripts. */
function inputFor(question: PlainQuestion): string {
  // The database spells some types with an underscore; the render cares about
  // the family, not the spelling.
  const type = question.propertyType.replace(/_/g, '-')
  const id = `q_${escapeHtml(question.id)}`
  const name = id
  const required = question.required ? ' required' : ''
  const readonly = question.readOnly ? ' readonly' : ''
  if (type === 'long-text')
    return `<textarea id="${id}" name="${name}" rows="5"${required}${readonly}></textarea>`
  if (question.options && question.options.length > 0) {
    const options = question.options
      .map(
        (option) => `<option value="${escapeHtml(option.id)}">${escapeHtml(option.label)}</option>`,
      )
      .join('')
    const multiple = type === 'multi-select' ? ' multiple' : ''
    return `<select id="${id}" name="${name}"${multiple}${required}><option value=""></option>${options}</select>`
  }
  if (type === 'checkbox') return `<input id="${id}" name="${name}" type="checkbox">`
  if (type === 'number')
    return `<input id="${id}" name="${name}" type="number" inputmode="numeric"${question.min !== undefined ? ` min="${question.min}"` : ''}${question.max !== undefined ? ` max="${question.max}"` : ''}${required}${readonly}>`
  if (type === 'date') return `<input id="${id}" name="${name}" type="date"${required}${readonly}>`
  if (type === 'datetime')
    return `<input id="${id}" name="${name}" type="datetime-local"${required}${readonly}>`
  if (type === 'email')
    return `<input id="${id}" name="${name}" type="email"${required}${readonly}>`
  if (type === 'url') return `<input id="${id}" name="${name}" type="url"${required}${readonly}>`
  if (type === 'phone') return `<input id="${id}" name="${name}" type="tel"${required}${readonly}>`
  // Files use the browser's own input: the drag-and-drop layer is the
  // enhancement, never the requirement (NJS-001 rule 4).
  if (type === 'file') return `<input id="${id}" name="${name}" type="file"${required}>`
  const max = question.maxChars !== undefined ? ` maxlength="${question.maxChars}"` : ''
  return `<input id="${id}" name="${name}" type="text"${max}${required}${readonly}>`
}

/** The page shell every plain page shares. */
function page(input: {
  language: string | undefined
  title: string
  body: string
  /** The confirmation is a finished answer, so it is never resubmitted. */
  noIndex?: boolean
}): string {
  const { language, dir } = plainDirection(input.language)
  return `<!doctype html>
<html lang="${language}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
${input.noIndex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<title>${escapeHtml(input.title)}</title>
<style>
body{font-family:system-ui,sans-serif;line-height:1.5;margin:0 auto;max-width:40rem;padding:1.5rem}
label{display:block;font-weight:600;margin-top:1rem}
input,select,textarea{width:100%;padding:.5rem;font:inherit;margin-top:.25rem}
.hint{color:#555;font-size:.875rem;margin:.25rem 0 0}
button{margin-top:1.5rem;padding:.6rem 1.2rem;font:inherit}
.problem{border:1px solid #b00020;padding:.75rem}
</style>
</head>
<body>
${input.body}
</body>
</html>`
}

/**
 * The form as plain HTML: every question visible, in order, with a real submit
 * button. The hidden idempotency key is what makes a double click one answer
 * (FRS-004), and the hidden honeypot is the check a script would otherwise be
 * needed to carry (NJS-001 rule 5).
 */
export function plainFormHtml(input: {
  title: string
  description: string
  questions: readonly PlainQuestion[]
  action: string
  idempotencyKey: string
  language?: string
  /** A line above the questions that says what this page is, e.g. that it is
   * one question of a longer form (EMB-004). Plain text, escaped here. */
  contextNote?: string
  /** Words the page needs, so this module owns no interface language. */
  words: {
    requiredMark: string
    conditionalNote: string
    submit: string
    honeypot: string
    noScriptNote: string
    /** A file answer needs the scripted page to stage the upload. */
    fileNeedsScript: string
  }
}): string {
  const questions = linearQuestions(input.questions)
  const body = `<h1>${escapeHtml(input.title)}</h1>
${input.description ? `<p>${escapeHtml(plainText(input.description))}</p>` : ''}
${input.contextNote ? `<p class="hint">${escapeHtml(input.contextNote)}</p>` : ''}
<p class="hint">${escapeHtml(input.words.noScriptNote)}</p>
<form method="post" action="${escapeHtml(input.action)}" enctype="application/x-www-form-urlencoded">
<input type="hidden" name="idempotencyKey" value="${escapeHtml(input.idempotencyKey)}">
<div hidden aria-hidden="true"><label for="hp">${escapeHtml(input.words.honeypot)}</label><input id="hp" name="_hp" type="text" tabindex="-1" autocomplete="off"></div>
${questions
  .map((question) => {
    const label = `<label for="q_${escapeHtml(question.id)}">${escapeHtml(question.label)}${question.required ? ` <span aria-hidden="true">${escapeHtml(input.words.requiredMark)}</span>` : ''}</label>`
    const help = question.help ? `<p class="hint">${escapeHtml(question.help)}</p>` : ''
    const file = question.propertyType.replace(/_/g, '-') === 'file'
    const note = [
      question.conditional ? `<p class="hint">${escapeHtml(input.words.conditionalNote)}</p>` : '',
      file ? `<p class="hint">${escapeHtml(input.words.fileNeedsScript)}</p>` : '',
    ].join('')
    return `<div>${label}${help}${note}${inputFor(question)}</div>`
  })
  .join('\n')}
<button type="submit">${escapeHtml(input.words.submit)}</button>
</form>`
  return page({ language: input.language, title: input.title, body })
}

/** The page after an accepted answer: the reference, and nothing to resubmit. */
export function plainResultHtml(input: {
  title: string
  reference: string
  language?: string
  /** A way on from the confirmation, e.g. the full form after a single
   * question was answered (EMB-004 rule 4). Omitted when the owner turned it
   * off, so the page simply ends. */
  link?: { href: string; label: string }
  words: { accepted: string; reference: string }
}): string {
  const body = `<h1>${escapeHtml(input.words.accepted)}</h1>
<p>${escapeHtml(input.title)}</p>
<p>${escapeHtml(input.words.reference)}: <strong>${escapeHtml(input.reference)}</strong></p>
${input.link ? `<p><a href="${escapeHtml(input.link.href)}">${escapeHtml(input.link.label)}</a></p>` : ''}`
  return page({ language: input.language, title: input.title, body, noIndex: true })
}

/**
 * A page that states one thing and offers one way on (EMB-004 rule 10, and the
 * refusals rule 6 and 7 need): a question that is gone, a question that cannot
 * be embedded alone, or a form nobody may frame. It is a real page rather than
 * an empty form, because a respondent who followed a working snippet deserves
 * to read why the question is not there.
 */
export function statedPageHtml(input: {
  title: string
  heading: string
  body: string
  link?: { href: string; label: string }
  language?: string
}): string {
  const body = `<h1>${escapeHtml(input.heading)}</h1>
<p>${escapeHtml(input.body)}</p>
${input.link ? `<p><a href="${escapeHtml(input.link.href)}">${escapeHtml(input.link.label)}</a></p>` : ''}`
  return page({ language: input.language, title: input.title, body, noIndex: true })
}

/** A refused answer, with every message the server produced and a way back. */
export function plainProblemHtml(input: {
  title: string
  messages: readonly string[]
  backHref: string
  language?: string
  words: { refused: string; back: string }
}): string {
  const body = `<h1>${escapeHtml(input.words.refused)}</h1>
<div class="problem"><ul>${input.messages.map((message) => `<li>${escapeHtml(message)}</li>`).join('')}</ul></div>
<p><a href="${escapeHtml(input.backHref)}">${escapeHtml(input.words.back)}</a></p>`
  return page({ language: input.language, title: input.title, body, noIndex: true })
}
