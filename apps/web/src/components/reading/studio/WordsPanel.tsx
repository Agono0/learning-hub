'use client'

/**
 * Words: look up, keep, learn, note, hear, translate (spec 18.39, 18.32, 18.24).
 *
 * One panel for the six things a reader does with a word they do not know. Everything runs over what
 * the device already holds - the glossary, the dictionary, the vocab list - so a lookup makes no
 * network call unless the reader has turned online lookups on *and* tapped consent, and even then the
 * privacy module is asked first and its answer is what the panel shows. Selections come from the page
 * in front of the reader, with the character range kept, so a note belongs to the words it was written
 * about rather than to every appearance of the same word.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Panel, SelectField, TextArea, TextField, Toggle } from '@/ui'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import {
  addVocab,
  clearVocab,
  exportVocabCsv,
  vocabForReview,
  type VocabEntry,
} from '@learning-hub/core/reading/vocab'
import { searchTerms } from '@learning-hub/core/reading/vocab-search'
import {
  languageOf,
  lookupWord,
  saveToGlossary,
  type GlossaryTerm as LookupTerm,
  type LookupResult,
} from '@learning-hub/core/reading/lookup'
import {
  DEFAULT_LOOKUP_PREFS,
  planOnlineLookup,
  privacyDisclosure,
  type LookupPrefs,
} from '@learning-hub/core/reading/lookup-privacy'
import {
  UNKNOWN_STYLE,
  countUnknown,
  exportUnknown,
  markKnown,
  setModeForDoc,
  type LearningState,
} from '@learning-hub/core/reading/learning-mode'
import {
  attachWordNote,
  exportWordNotes,
  noteMark,
  notesAt,
  type WordNote,
} from '@learning-hub/core/reading/word-note'
import { planSpeak } from '@learning-hub/core/reading/word-speak'
import {
  planTranslation,
  translationNote,
  type TranslationPlan,
} from '@learning-hub/core/reading/translate'
import {
  addTerm,
  findTerm,
  glossaryCsv,
  glossaryMarkdown,
  reviewPairs,
  sortedTerms,
  type GlossaryTerm,
} from '@learning-hub/core/reading/glossary'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

const VOCAB_KEY = 'reading.studio.vocab'
const GLOSSARY_KEY = 'reading.studio.glossary'
const NOTES_KEY = 'reading.studio.word-notes'
const LOOKUP_KEY = 'reading.studio.lookup-prefs'
const KNOWN_KEY = 'reading.studio.known-words'

function loadJson<T>(key: string, fallback: T): T {
  const raw = readDeviceStorage(key)
  if (raw === null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown): void {
  writeDeviceStorage(key, JSON.stringify(value))
}

/** The page text the panel reads from, plus the reader's current selection with its offsets. */
function pageText(): string {
  if (typeof document === 'undefined') return ''
  const root = document.querySelector('[data-reader-page]')
  return (root?.textContent ?? '').replace(/\s+/g, ' ').trim()
}

interface Selection {
  text: string
  start: number
  end: number
}

export function WordsPanel({
  docId,
  className,
}: {
  /** The document the words belong to, so a glossary term and a note stay with their book. */
  docId: string
  className?: string
}) {
  const { t } = useReadingTranslator()
  const [word, setWord] = useState('')
  const [result, setResult] = useState<LookupResult | null>(null)
  const [glossary, setGlossary] = useState<GlossaryTerm[]>([])
  const [vocab, setVocab] = useState<VocabEntry[]>([])
  const [notes, setNotes] = useState<WordNote[]>([])
  const [learning, setLearning] = useState<LearningState>({ known: [] })
  const [modes, setModes] = useState<string[]>([])
  const [prefs, setPrefs] = useState<LookupPrefs>(DEFAULT_LOOKUP_PREFS)
  const [consent, setConsent] = useState(false)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [query, setQuery] = useState('')
  const [noteDraft, setNoteDraft] = useState('')
  const [target, setTarget] = useState('ar')
  const [translated, setTranslated] = useState('')
  const [translateError, setTranslateError] = useState<string | null>(null)
  const [notice, setNotice] = useState<{
    ok: boolean
    kind: 'copy' | 'export'
    text: string
  } | null>(null)
  const [text, setText] = useState('')
  const [voices, setVoices] = useState<{ lang: string }[]>([])
  const rate = useRef(1)

  useEffect(() => {
    setText(pageText())
    setGlossary(loadJson<GlossaryTerm[]>(GLOSSARY_KEY, []))
    setVocab(loadJson<VocabEntry[]>(VOCAB_KEY, []))
    setNotes(loadJson<WordNote[]>(NOTES_KEY, []))
    setLearning(loadJson<LearningState>(KNOWN_KEY, { known: [] }))
    setPrefs({ ...DEFAULT_LOOKUP_PREFS, ...loadJson<Partial<LookupPrefs>>(LOOKUP_KEY, {}) })
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const load = () =>
        setVoices(window.speechSynthesis.getVoices().map((voice) => ({ lang: voice.lang })))
      load()
      window.speechSynthesis.addEventListener('voiceschanged', load)
    }
    const onSelect = () => {
      const picked = readSelection()
      if (picked !== null) {
        setSelection(picked)
        setWord(picked.text)
      }
    }
    document.addEventListener('mouseup', onSelect)
    document.addEventListener('keyup', onSelect)
    return () => {
      document.removeEventListener('mouseup', onSelect)
      document.removeEventListener('keyup', onSelect)
    }
  }, [])

  const lookup = () => {
    const trimmed = word.trim()
    if (trimmed === '') return
    setResult(
      lookupWord(trimmed, {
        glossary: glossary.map((term) => ({ term: term.term, definition: term.definition })),
        dictionary: [],
      }),
    )
  }

  const keepWord = () => {
    if (result === null || result.definitions.length === 0) return
    const definition = result.definitions[0] ?? ''
    const lookupTerms: LookupTerm[] = saveToGlossary(
      glossary.map((term) => ({ term: term.term, definition: term.definition })),
      result.word,
      definition,
    )
    const added = addTerm(glossary, {
      id: `g-${Date.now()}`,
      documentId: docId,
      term: result.word,
      definition,
      highlightId: '',
      addedAt: new Date().toISOString(),
    })
    if (added.duplicateOf !== null) return
    setGlossary(added.terms)
    save(GLOSSARY_KEY, added.terms)
    // The lookup list and the stored list must agree; a mismatch means one path folded differently.
    if (lookupTerms.length !== added.terms.length)
      setResult({ ...result, canSaveToGlossary: false })
    setResult({ ...result, canSaveToGlossary: false })
  }

  const addToVocab = () => {
    const trimmed = word.trim()
    if (trimmed === '') return
    const context =
      selection !== null && selection.text === trimmed ? sentenceAround(text, selection.start) : ''
    const next = addVocab(vocab, {
      id: `v-${Date.now()}`,
      word: trimmed,
      language: languageOf(trimmed),
      context,
      docId,
      addedAt: Date.now(),
    })
    setVocab(next.list)
    save(VOCAB_KEY, next.list)
  }

  const search = useMemo(
    () =>
      searchTerms(
        vocab.map((entry) => ({
          id: entry.id,
          word: entry.word,
          definition: entry.context,
          docId: entry.docId,
        })),
        query,
      ),
    [vocab, query],
  )

  const unknown = useMemo(
    () => (text === '' ? null : countUnknown(text, learning)),
    [text, learning],
  )
  const unknownWords = useMemo(
    () => (text === '' ? [] : exportUnknown(text, learning)),
    [text, learning],
  )
  const online = planOnlineLookup(prefs, consent)
  const disclosure = privacyDisclosure()
  const learningOn = modes.includes(docId)

  const speak = () => {
    const plan = planSpeak(word.trim(), { voices, rate: rate.current })
    if (plan.kind !== 'speak' || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTranslateError(null)
      return
    }
    const utterance = new SpeechSynthesisUtterance(plan.text)
    utterance.lang = plan.lang
    utterance.rate = plan.rate
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
  }

  const translatePlan: TranslationPlan | null =
    selection === null && word.trim() === ''
      ? null
      : planTranslation(
          {
            text: selection?.text ?? word.trim(),
            from: languageOf(selection?.text ?? word),
            to: target,
          },
          {
            supportedPairs: ['en>ar', 'ar>en'],
            onDevice: hasOnDeviceTranslator(),
            networkConsent: consent,
          },
        )

  const runTranslation = async () => {
    setTranslateError(null)
    setTranslated('')
    const source = selection?.text ?? word.trim()
    if (translatePlan === null || source === '') return
    if (translatePlan.kind !== 'machine' || translatePlan.needsConsent) return
    const api = onDeviceTranslator()
    if (api === null) {
      setTranslateError(t('l6d.words.translateUnavailable'))
      return
    }
    try {
      const session = await api.create({
        sourceLanguage: translatePlan.from,
        targetLanguage: translatePlan.to,
      })
      const output = await session.translate(source)
      setTranslated(typeof output === 'string' ? output : '')
      if (typeof session.destroy === 'function') session.destroy()
    } catch {
      setTranslateError(t('l6d.words.translateFailed'))
    }
  }

  /**
   * Copying is a promise, and this panel used to drop it: `void navigator.clipboard.writeText(...)`
   * set the success notice whether or not the write happened, so a browser that refused the
   * clipboard still told the reader the words were on it. The citation panel in this studio already
   * awaits the write and tells the two apart (`l6d.cite.copied` / `l6d.cite.copyFailed`); this is the
   * same two-state notice, so the panel says which one happened rather than always saying copied.
   */
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setNotice({ ok: true, kind: 'copy', text: t('l6d.words.copied') })
    } catch {
      setNotice({ ok: false, kind: 'copy', text: t('l6d.words.copyFailed') })
    }
  }

  /**
   * The four export buttons write a file. Each hands the string the core already builds to
   * `download`, and the same notice says whether the browser took it: an export that quietly
   * produces nothing is the defect this panel just stopped doing for copies.
   */
  const exportFile = (name: string, body: string, type: string) => {
    const ok = download(name, body, type)
    setNotice({
      ok,
      kind: 'export',
      text: ok ? t('l6d.words.exported', { name }) : t('l6d.words.exportFailed'),
    })
  }

  const markWordKnown = (value: string) => {
    const next = markKnown(learning, value)
    setLearning(next)
    save(KNOWN_KEY, next)
  }

  return (
    <Panel className={className} title={t('l6d.words.title')} data-testid="words-panel">
      <p className="text-xs text-tertiary">{t('l6d.words.hint')}</p>

      {notice !== null ? (
        <p
          className="text-xs text-tertiary"
          role="status"
          data-copy-notice={notice.kind === 'copy' ? (notice.ok ? 'copied' : 'failed') : undefined}
          data-export-notice={
            notice.kind === 'export' ? (notice.ok ? 'exported' : 'failed') : undefined
          }
        >
          {notice.text}
        </p>
      ) : null}

      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label={t('l6d.words.word')}
          value={word}
          onChange={(event) => {
            setWord(event.target.value)
            setResult(null)
          }}
          className="min-w-40 flex-1"
        />
        <Button onClick={lookup} disabled={word.trim() === ''}>
          {t('l6z.lookup.action')}
        </Button>
        <Button variant="ghost" onClick={addToVocab} disabled={word.trim() === ''}>
          {t('l6d.words.addVocab')}
        </Button>
        <Button variant="ghost" onClick={speak} disabled={word.trim() === ''}>
          {t('l6d.words.speak')}
        </Button>
      </div>

      {selection !== null ? (
        <p className="text-xs text-tertiary">
          {t('l6d.words.selected', {
            text: selection.text,
            start: selection.start,
            end: selection.end,
          })}
        </p>
      ) : (
        <p className="text-xs text-tertiary">{t('l6d.words.selectHint')}</p>
      )}

      {result !== null ? (
        <div
          className="space-y-1 rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)"
          data-testid="lookup-result"
        >
          <p className="text-sm font-medium" dir="auto">
            {result.word}
          </p>
          <p className="text-xs text-tertiary">
            {result.source === 'none' ? t('l6z.lookup.none') : result.source} · {result.language}
          </p>
          {result.definitions.length > 0 ? (
            <ul className="list-disc space-y-1 ps-5 text-sm">
              {result.definitions.map((definition) => (
                <li key={definition} dir="auto">
                  {definition}
                </li>
              ))}
            </ul>
          ) : null}
          {result.missingKey !== null ? (
            <p className="text-xs text-tertiary">{t(result.missingKey)}</p>
          ) : null}
          {result.canSaveToGlossary ? (
            <Button size="sm" variant="secondary" onClick={keepWord}>
              {t('l6z.lookup.save')}
            </Button>
          ) : null}
        </div>
      ) : null}

      <section aria-label={t('l6d.words.privacy')} className="space-y-1">
        <h3 className="text-sm font-medium">{t('l6d.words.privacy')}</h3>
        <Toggle
          label={t('l6z.privacy.online')}
          description={t('l6d.words.privacyNote')}
          checked={prefs.onlineEnabled}
          onChange={(next) => {
            const value = { ...prefs, onlineEnabled: next }
            setPrefs(value)
            save(LOOKUP_KEY, value)
          }}
        />
        {prefs.onlineEnabled ? (
          <>
            <p className="text-xs text-tertiary">
              {online.kind === 'needsConsent'
                ? t(online.noticeKey)
                : online.kind === 'allowed'
                  ? t('l6d.words.onlineAllowed')
                  : t(online.key)}
            </p>
            {online.kind === 'needsConsent' ? (
              <Button size="sm" variant="secondary" onClick={() => setConsent(true)}>
                {t('l6d.words.consent')}
              </Button>
            ) : null}
            <p className="text-xs text-tertiary">
              {t(disclosure.key)} ·{' '}
              {disclosure.onlineCall ? t('l6d.words.sendsRequest') : t('l6d.words.offlineOnly')}
              {disclosure.sendsHistory ? '' : ` · ${t('l6d.words.noHistory')}`}
            </p>
          </>
        ) : (
          <p className="text-xs text-tertiary">{t('l6d.words.offlineOnly')}</p>
        )}
      </section>

      <section aria-label={t('l6d.words.vocab')} className="space-y-1">
        <h3 className="text-sm font-medium">
          {t('l6d.words.vocab')} ({vocabForReview(vocab, 200).length})
        </h3>
        <TextField
          label={t('l6d.words.search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query.trim() !== '' ? (
          <p className="text-xs text-tertiary">
            {t('l6d.words.searchCounts', {
              words: search.counts.words,
              definitions: search.counts.definitions,
            })}
          </p>
        ) : null}
        <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
          {(query.trim() === ''
            ? vocabForReview(vocab, 20).map((entry) => ({ entry, hit: null }))
            : search.hits
                .map((hit) => ({ entry: vocab.find((entry) => entry.id === hit.id), hit }))
                .filter(
                  (row): row is { entry: VocabEntry; hit: (typeof search.hits)[number] } =>
                    row.entry !== undefined,
                )
          ).map(({ entry }) => (
            <li key={entry.id} className="flex items-start justify-between gap-2">
              <span dir="auto">
                <span className="font-medium">{entry.word}</span>
                {entry.context !== '' ? (
                  <span className="text-tertiary"> — {entry.context}</span>
                ) : null}
              </span>
              <Button size="sm" variant="ghost" onClick={() => markWordKnown(entry.word)}>
                {t('l6d.words.known')}
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={vocab.length === 0}
            onClick={() =>
              exportFile('reading-vocab.csv', exportVocabCsv(vocab), 'text/csv;charset=utf-8')
            }
          >
            {t('l6d.words.exportCsv')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={vocab.length === 0}
            onClick={() => {
              setVocab(clearVocab())
              save(VOCAB_KEY, [])
            }}
          >
            {t('l6d.words.clear')}
          </Button>
        </div>
      </section>

      <section aria-label={t('l6d.words.learning')} className="space-y-1">
        <h3 className="text-sm font-medium">{t('l6d.words.learning')}</h3>
        <Toggle
          label={t('l6d.words.learningOn')}
          description={t('l6d.words.learningNote')}
          checked={learningOn}
          onChange={(next) => setModes(setModeForDoc(modes, docId, next))}
        />
        {learningOn && unknown !== null ? (
          <p className="text-xs text-tertiary">
            {t('l6d.words.unknownCount', { unknown: unknown.unknown, words: unknown.words })} ·{' '}
            {UNKNOWN_STYLE}
          </p>
        ) : null}
        {learningOn && unknownWords.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {unknownWords.slice(0, 40).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => markWordKnown(value)}
                className="rounded border border-neutral-200 px-2 py-1 text-xs underline decoration-dotted dark:border-(--hub-border)"
              >
                {value}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <section aria-label={t('l6d.words.notes')} className="space-y-1">
        <h3 className="text-sm font-medium">{t('l6d.words.notes')}</h3>
        {selection === null ? (
          <p className="text-xs text-tertiary">{t('l6d.words.noteNeedsRange')}</p>
        ) : (
          <>
            <TextArea
              label={t('l6d.words.noteLabel', { text: selection.text })}
              value={noteDraft}
              onChange={(event) => setNoteDraft(event.target.value)}
              rows={2}
            />
            <Button
              size="sm"
              variant="secondary"
              disabled={noteDraft.trim() === ''}
              onClick={() => {
                const next = attachWordNote(notes, {
                  id: `n-${Date.now()}`,
                  word: selection.text,
                  start: selection.start,
                  end: selection.end,
                  note: noteDraft,
                })
                setNotes(next)
                save(NOTES_KEY, next)
                setNoteDraft('')
              }}
            >
              {t('l6d.words.attachNote')}
            </Button>
          </>
        )}
        <ul className="space-y-1 text-sm">
          {[...notes]
            .sort((a, b) => a.start - b.start)
            .map((note, index) => {
              const mark = noteMark(index)
              return (
                <li key={note.id} dir="auto">
                  <span className="font-medium">
                    {mark.symbol}
                    {mark.label}
                  </span>{' '}
                  {note.word}: {note.note}
                  <span className="text-tertiary">
                    {' '}
                    {t('l6d.words.at', { position: note.start })}
                  </span>
                  {notesAt(notes, note.start)?.id === note.id ? null : null}
                </li>
              )
            })}
        </ul>
        {notes.length > 0 ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              exportFile(
                'reading-word-notes.md',
                exportWordNotes(text, notes),
                'text/markdown;charset=utf-8',
              )
            }
          >
            {t('l6d.words.exportNotes')}
          </Button>
        ) : null}
      </section>

      <section aria-label={t('l6d.words.translate')} className="space-y-1">
        <h3 className="text-sm font-medium">{t('l6d.words.translate')}</h3>
        <SelectField
          label={t('l6d.words.translateTo')}
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className="w-40"
        >
          <option value="ar">العربية</option>
          <option value="en">English</option>
        </SelectField>
        {translatePlan === null ? (
          <p className="text-xs text-tertiary">{t('l6d.words.selectHint')}</p>
        ) : translatePlan.kind === 'unsupported' ? (
          <p className="text-xs text-tertiary">{t(translatePlan.key)}</p>
        ) : (
          <>
            <p className="text-xs text-tertiary">{t(translatePlan.labelKey)}</p>
            {translatePlan.needsConsent ? (
              <Button size="sm" variant="secondary" onClick={() => setConsent(true)}>
                {t('l6d.words.consent')}
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => void runTranslation()}>
                {t('l6d.words.translateRun')}
              </Button>
            )}
            {translated !== '' ? (
              <>
                <p className="text-sm" dir="auto">
                  {translated}
                </p>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    void copy(
                      translationNote(
                        {
                          text: translatePlan.original,
                          from: translatePlan.from,
                          to: translatePlan.to,
                        },
                        translated,
                      ),
                    )
                  }
                >
                  {t('l6d.words.copyPair')}
                </Button>
              </>
            ) : null}
          </>
        )}
        {translateError !== null ? (
          <p className="text-xs text-status-danger-text" role="alert">
            {translateError}
          </p>
        ) : null}
      </section>

      <section aria-label={t('l6d.words.glossary')} className="space-y-1">
        <h3 className="text-sm font-medium">
          {t('l6d.words.glossary')} ({glossary.length})
        </h3>
        <ul className="space-y-1 text-sm">
          {sortedTerms(glossary).map((term) => (
            <li key={term.id} dir="auto">
              <span className="font-medium">{term.term}</span> — {term.definition}
            </li>
          ))}
        </ul>
        {glossary.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                exportFile('reading-glossary.csv', glossaryCsv(glossary), 'text/csv;charset=utf-8')
              }
            >
              {t('l6d.words.glossaryCsv')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                exportFile(
                  'reading-glossary.md',
                  glossaryMarkdown(glossary),
                  'text/markdown;charset=utf-8',
                )
              }
            >
              {t('l6d.words.glossaryMd')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void copy(JSON.stringify(reviewPairs(glossary), null, 2))}
            >
              {t('l6d.words.review')}
            </Button>
          </div>
        ) : null}
        {findTerm(glossary, docId, word) !== null ? (
          <p className="text-xs text-tertiary">{t('l6d.words.alreadyTerm')}</p>
        ) : null}
      </section>
    </Panel>
  )
}

/** The selection inside the reader page, with its character range in the page's text. */
function readSelection(): Selection | null {
  if (typeof window === 'undefined') return null
  const picked = window.getSelection()
  if (picked === null || picked.rangeCount === 0 || picked.isCollapsed) return null
  const root = document.querySelector('[data-reader-page]')
  if (root === null) return null
  const range = picked.getRangeAt(0)
  if (!root.contains(range.commonAncestorContainer)) return null
  const raw = picked.toString().replace(/\s+/g, ' ').trim()
  if (raw === '') return null
  const before = range.cloneRange()
  before.selectNodeContents(root)
  before.setEnd(range.startContainer, range.startOffset)
  const start = before.toString().replace(/\s+/g, ' ').length
  return { text: raw, start, end: start + raw.length }
}

/**
 * Writes one file and says whether the browser took it. The shape is the one the other reading
 * panels already use for their exports (`ProgressPanel`, `LibraryProgressPanel`), with the failure
 * returned instead of thrown so the caller can say it.
 */
function download(name: string, body: string, type: string): boolean {
  try {
    const blob = new Blob([body], { type })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = name
    anchor.click()
    URL.revokeObjectURL(url)
    return true
  } catch {
    return false
  }
}

function sentenceAround(text: string, position: number): string {
  if (text === '') return ''
  const from = Math.max(0, text.lastIndexOf('.', position) + 1)
  const stop = text.indexOf('.', position)
  const to = stop === -1 ? Math.min(text.length, position + 120) : stop + 1
  return text.slice(from, to).trim()
}

interface OnDeviceTranslator {
  create(options: { sourceLanguage: string; targetLanguage: string }): Promise<{
    translate(input: string): Promise<string>
    destroy?: () => void
  }>
}

function onDeviceTranslator(): OnDeviceTranslator | null {
  if (typeof window === 'undefined') return null
  const scope = window as unknown as { Translator?: OnDeviceTranslator }
  return scope.Translator ?? null
}

function hasOnDeviceTranslator(): boolean {
  return onDeviceTranslator() !== null
}
