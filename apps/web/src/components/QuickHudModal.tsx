'use client'

import { formatAppPercent } from '@/lib/format'
import React, { useEffect, useState, useRef } from 'react'
import {
  Brain,
  Check,
  Command,
  Eye,
  Inbox,
  Layout,
  Mic,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { getEmbeddingEngine } from '@/lib/embeddings-client'
import { DICTATION_MAX_CHARS, dictationLang } from '@learning-hub/core/capture/dictation'
import { createDictation, type DictationSession } from '@/lib/dictation'
import { VoiceConsentDialog } from './capture/VoiceConsentDialog'
import { readStoredSetting, useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { IconButton } from '@/ui'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--a16-capture-quick'
import '@/ui/lane-catalogs/subsets/src-components--l10c-studios'

export type HudStyle = 'spotlight' | 'tray' | 'palette'

interface DueCard {
  id: number
  deckName?: string
  front: string
  back: string
}

interface SemanticResult {
  cardId: number
  score: number
  front: string
  back: string
}

export function QuickHudModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [hudStyle, setHudStyle] = useState<HudStyle>('spotlight')
  const [activeTab, setActiveTab] = useState<'review' | 'capture' | 'search'>('review')

  // Quick Review state
  const [dueCards, setDueCards] = useState<DueCard[]>([])
  const [cardIdx, setCardIdx] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [reviewLoading, setReviewLoading] = useState(false)

  // Quick Capture state
  const [captureText, setCaptureText] = useState('')
  const [captureUrl, setCaptureUrl] = useState('')
  const [captureSuccess, setCaptureSuccess] = useState(false)

  // Dictation state. The transcript lands in the capture field as editable text; it is never
  // saved on its own, so the learner still presses Capture (spec 18.71 WHS-003 rule 1).
  const [dictating, setDictating] = useState(false)
  const [dictationError, setDictationError] = useState<string | null>(null)
  const [dictationTrimmed, setDictationTrimmed] = useState(0)
  const dictationRef = useRef<DictationSession | null>(null)
  const captureTextRef = useRef('')
  captureTextRef.current = captureText
  const locale = useStoredSetting<string>('language.locale')
  // One stored answer for the microphone, shared by every dictation engine. Nothing here opens the
  // microphone until it says granted, so a learner is told before their voice can leave the device.
  const consentGranted = useStoredSetting<string>('voice.speech-consent') === 'granted'
  const [consentOpen, setConsentOpen] = useState(false)
  const { t } = useAppTranslator(locale)

  // Semantic Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SemanticResult[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchHint, setSearchHint] = useState<string | null>(null)

  const captureInputRef = useRef<HTMLTextAreaElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Listen for global shortcut (Ctrl+Shift+Space or CustomEvent)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault()
        setIsOpen((prev) => !prev)
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }

    const handleCustomToggle = () => {
      setIsOpen((prev) => !prev)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('toggle-quick-hud', handleCustomToggle)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('toggle-quick-hud', handleCustomToggle)
    }
  }, [isOpen])

  // Fetch due cards when opening review tab
  useEffect(() => {
    if (isOpen && activeTab === 'review') {
      setReviewLoading(true)
      apiGet<{ ok: boolean; cards: DueCard[] }>('/api/hud/quick-review?limit=5')
        .then((res) => {
          if (res.ok) {
            setDueCards(res.cards)
            setCardIdx(0)
            setRevealed(false)
          }
        })
        .finally(() => setReviewLoading(false))
    }
  }, [isOpen, activeTab])

  // Focus input on capture or search tab open
  useEffect(() => {
    if (isOpen) {
      if (activeTab === 'capture') {
        setTimeout(() => captureInputRef.current?.focus(), 50)
      } else if (activeTab === 'search') {
        setTimeout(() => searchInputRef.current?.focus(), 50)
      }
    }
  }, [isOpen, activeTab])

  // Keyboard navigation for review inside HUD
  useEffect(() => {
    if (!isOpen || activeTab !== 'review' || dueCards.length === 0) return

    const handleReviewKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.code === 'Space') {
        e.preventDefault()
        setRevealed(true)
      } else if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault()
        const grade = Number(e.key)
        const currentCard = dueCards[cardIdx]
        if (currentCard) {
          void apiSend('/api/review', 'POST', {
            cardId: currentCard.id,
            grade,
            confidence: 1,
            timeMs: 2500,
            tzOffset: new Date().getTimezoneOffset(),
          }).catch((err) => reportWriteFailure(err, 'failure.what.grade'))
          if (cardIdx + 1 < dueCards.length) {
            setCardIdx((i) => i + 1)
            setRevealed(false)
          } else {
            setDueCards([])
          }
        }
      }
    }

    window.addEventListener('keydown', handleReviewKey)
    return () => window.removeEventListener('keydown', handleReviewKey)
  }, [isOpen, activeTab, dueCards, cardIdx, revealed])

  // A microphone is only offered while the capture tab is open; closing the HUD or switching tabs
  // stops it so the browser's recording indicator goes off.
  useEffect(() => {
    if (!isOpen || activeTab !== 'capture') dictationRef.current?.stop()
  }, [isOpen, activeTab])

  const toggleDictation = () => {
    if (dictating) {
      dictationRef.current?.stop()
      return
    }
    setDictationError(null)
    if (!consentGranted) {
      // Asked before the recogniser exists, not while it is listening.
      setConsentOpen(true)
      return
    }
    startDictation()
  }

  const startDictation = () => {
    setDictationTrimmed(0)
    const session = createDictation({
      lang: dictationLang(locale, typeof navigator === 'undefined' ? 'en' : navigator.language),
      // Read again on every start, so a revoke stops the very next press.
      hasConsent: () => readStoredSetting<string>('voice.speech-consent') === 'granted',
      handlers: {
        currentText: () => captureTextRef.current,
        onText: ({ text, removedChars }) => {
          captureTextRef.current = text
          setCaptureText(text)
          if (removedChars > 0) setDictationTrimmed(removedChars)
        },
        onListening: setDictating,
        onFailure: (failure) => setDictationError(t(failure.template)),
      },
    })
    dictationRef.current = session
    session.start()
  }

  const answerConsent = (granted: boolean) => {
    writeStoredSetting('voice.speech-consent', granted ? 'granted' : 'declined')
    setConsentOpen(false)
    if (granted) startDictation()
    else setDictationError(t('capture.dictation.consentRequired'))
  }

  const revokeConsent = () => {
    dictationRef.current?.stop()
    writeStoredSetting('voice.speech-consent', 'declined')
    setConsentOpen(false)
    setDictationError(t('capture.dictation.consentRequired'))
  }

  const submitCapture = async () => {
    if (!captureText.trim()) return

    const res = await apiSend<{ ok: boolean }>('/api/hud/capture', 'POST', {
      text: captureText.trim(),
      sourceUrl: captureUrl.trim() || undefined,
    })

    if (res.ok) {
      captureTextRef.current = ''
      setCaptureText('')
      setCaptureUrl('')
      setDictationTrimmed(0)
      setCaptureSuccess(true)
      setTimeout(() => setCaptureSuccess(false), 2000)
    }
  }

  const handleCaptureSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void submitCapture()
  }

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setSearchLoading(true)
    setSearchHint(null)

    // Real on-device embedding (MiniLM via transformers.js) — same engine the
    // Settings index builder uses.
    const engine = await getEmbeddingEngine()
    if (!engine.ready) {
      setSearchHint(t('studios.quickhud.hintNoModel'))
      setSearchLoading(false)
      return
    }
    const [queryVector] = await engine.embed([searchQuery])
    if (!queryVector) {
      setSearchHint(t('studios.quickhud.hintFailed'))
      setSearchLoading(false)
      return
    }
    try {
      const res = await apiSend<{ ok: boolean; matches: SemanticResult[] }>(
        '/api/embeddings/search',
        'POST',
        {
          queryVector,
          topK: 5,
          minScore: 0.1,
        },
      )
      if (res.ok) {
        setSearchResults(res.matches)
      }
    } finally {
      setSearchLoading(false)
    }
  }

  if (!isOpen) return null

  // Presentation Style Wrapper
  const containerClasses =
    hudStyle === 'spotlight'
      ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4'
      : hudStyle === 'tray'
        ? 'fixed bottom-5 end-5 z-50 w-full max-w-md shadow-2xl'
        : 'fixed top-12 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl shadow-2xl'

  // Theme-following surface (was dark-hardcoded and leaked into light mode):
  // light = white card on neutral-200 hairline, dark = the --hub-panel surface.
  const cardClasses =
    'relative w-full max-w-xl rounded-2xl border border-neutral-200 bg-white/95 text-body shadow-2xl backdrop-blur-md overflow-hidden flex flex-col dark:border-(--hub-border) dark:bg-(--hub-panel)/95'

  const currentCard = dueCards[cardIdx]

  return (
    <div className={containerClasses}>
      <div
        className={cardClasses}
        role="dialog"
        aria-modal={hudStyle === 'spotlight' ? true : undefined}
        aria-labelledby="quick-hud-title"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-(--hub-border)">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600/15 text-ac-text">
              <Zap className="h-3.5 w-3.5" />
            </div>
            <span
              id="quick-hud-title"
              className="font-semibold text-xs tracking-wide uppercase text-faint"
            >
              Learning HUB Quick-HUD
            </span>
          </div>

          {/* Style Selector & Close */}
          <div className="flex items-center gap-1.5 text-xs text-faint">
            <button
              onClick={() =>
                setHudStyle((s) =>
                  s === 'spotlight' ? 'tray' : s === 'tray' ? 'palette' : 'spotlight',
                )
              }
              title={`Switch presentation style (Current: ${hudStyle})`}
              className="flex items-center gap-1 rounded px-2 py-0.5 hover:bg-neutral-100 hover:text-strong dark:hover:bg-(--hub-panel-2) h-6 [@media(pointer:coarse)]:min-h-11"
            >
              <Layout className="h-3 w-3" />
              <span className="capitalize text-11">{hudStyle}</span>
            </button>
            <IconButton
              label={t('studios.quickhud.closeLabel')}
              onClick={() => setIsOpen(false)}
              className="hover:bg-neutral-100 hover:text-strong dark:hover:bg-(--hub-panel-2)"
            >
              <X className="h-4 w-4" />
            </IconButton>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="flex border-b border-neutral-200/80 bg-neutral-50 px-4 text-xs font-medium dark:border-(--hub-border) dark:bg-(--hub-panel-2)/50">
          <button
            onClick={() => setActiveTab('review')}
            className={`flex items-center gap-1.5 border-b-2 py-2.5 px-3 transition-colors  [@media(pointer:coarse)]:min-h-11 ${
              activeTab === 'review'
                ? 'border-(--ac-strong) text-ac-text'
                : 'border-transparent text-faint hover:text-secondary'
            }`}
          >
            <Brain className="h-3.5 w-3.5" />
            Quick Review {dueCards.length > 0 && `(${dueCards.length - cardIdx})`}
          </button>
          <button
            onClick={() => setActiveTab('capture')}
            className={`flex items-center gap-1.5 border-b-2 py-2.5 px-3 transition-colors  [@media(pointer:coarse)]:min-h-11 ${
              activeTab === 'capture'
                ? 'border-(--ac-strong) text-ac-text'
                : 'border-transparent text-faint hover:text-secondary'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            Quick Capture
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className={`flex items-center gap-1.5 border-b-2 py-2.5 px-3 transition-colors  [@media(pointer:coarse)]:min-h-11 ${
              activeTab === 'search'
                ? 'border-(--ac-strong) text-ac-text'
                : 'border-transparent text-faint hover:text-secondary'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            Semantic Search
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 min-h-[220px] flex flex-col justify-center">
          {activeTab === 'review' && (
            <div>
              {reviewLoading ? (
                <div className="text-center text-sm text-tertiary">
                  {t('studios.quickhud.checking')}
                </div>
              ) : currentCard ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-11 text-faint">
                    <span>
                      Card {cardIdx + 1} of {dueCards.length}
                    </span>
                    <span className="rounded bg-neutral-100 px-2 py-0.5 text-secondary dark:bg-(--hub-panel-2)">
                      {currentCard.deckName || 'Default Deck'}
                    </span>
                  </div>

                  <div className="text-base font-medium text-strong">{currentCard.front}</div>

                  {revealed ? (
                    <div className="space-y-3 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                      <div className="text-sm text-ac-text">{currentCard.back}</div>
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-11 text-tertiary">
                          Press 1 (Again) · 2 (Hard) · 3 (Good) · 4 (Easy)
                        </span>
                        <div className="flex gap-1.5">
                          {[
                            { g: 1, label: 'Again', color: 'bg-rose-600/80' },
                            { g: 2, label: 'Hard', color: 'bg-amber-600/80' },
                            { g: 3, label: 'Good', color: 'bg-indigo-600/80' },
                            { g: 4, label: 'Easy', color: 'bg-emerald-600/80' },
                          ].map((item) => (
                            <button
                              key={item.g}
                              onClick={() => {
                                void apiSend('/api/review', 'POST', {
                                  cardId: currentCard.id,
                                  grade: item.g,
                                  confidence: 1,
                                  timeMs: 2000,
                                  tzOffset: new Date().getTimezoneOffset(),
                                }).catch((err) => reportWriteFailure(err, 'failure.what.grade'))
                                if (cardIdx + 1 < dueCards.length) {
                                  setCardIdx((i) => i + 1)
                                  setRevealed(false)
                                } else {
                                  setDueCards([])
                                }
                              }}
                              className={`rounded px-2.5 py-1 text-xs font-medium text-white hover:opacity-90 ${item.color}`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 flex justify-between items-center">
                      <span className="text-11 text-tertiary">
                        {t('studios.quickhud.pressSpace')}
                      </span>
                      <button
                        onClick={() => setRevealed(true)}
                        className="flex items-center gap-1.5 rounded-lg bg-indigo-600/15 px-3 py-1.5 text-xs font-medium text-ac-text transition-colors hover:bg-indigo-600/25 [@media(pointer:coarse)]:min-h-11"
                      >
                        <Eye className="h-3.5 w-3.5" /> Reveal Answer
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center space-y-2 py-4">
                  <Sparkles className="mx-auto h-7 w-7 text-ac-text" />
                  <div className="text-sm font-medium text-strong">
                    {t('studios.quickhud.allCaughtUp')}
                  </div>
                  <p className="text-xs text-tertiary">{t('studios.quickhud.noneDue')}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'capture' && (
            <form onSubmit={handleCaptureSubmit} className="space-y-3">
              {consentOpen && !consentGranted && (
                <VoiceConsentDialog
                  engine="webspeech"
                  onAnswer={(reply) => answerConsent(reply === 'granted')}
                />
              )}

              <div className="space-y-1">
                <textarea
                  ref={captureInputRef}
                  rows={2}
                  placeholder={t('studios.quickhud.capturePlaceholder')}
                  value={captureText}
                  onChange={(e) => setCaptureText(e.target.value)}
                  className="w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-body placeholder:text-faint focus:border-(--ac-strong) focus:outline-none dark:border-(--hub-border) dark:bg-(--hub-sunken) dark:text-neutral-100"
                />

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={toggleDictation}
                    aria-pressed={dictating}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      dictating
                        ? 'border-neutral-300 bg-neutral-100 text-strong dark:border-(--hub-border) dark:bg-(--hub-panel-2)'
                        : 'border-neutral-300 text-secondary hover:text-strong dark:border-(--hub-border)'
                    } h-6 [@media(pointer:coarse)]:min-h-11`}
                  >
                    {dictating ? (
                      <span
                        aria-hidden
                        className="h-2 w-2 animate-pulse rounded-full bg-rose-500"
                      />
                    ) : (
                      <Mic className="h-3 w-3" />
                    )}
                    {dictating ? t('capture.dictation.listening') : t('capture.dictation.start')}
                  </button>
                  {consentGranted && !dictating && (
                    <button
                      type="button"
                      onClick={revokeConsent}
                      className="rounded px-1 text-11 text-faint underline hover:text-secondary"
                    >
                      {t('capture.dictation.consentRevoke')}
                    </button>
                  )}
                  {dictating && (
                    <span className="flex-1 text-11 text-faint">
                      {t('capture.dictation.leavesDevice')}
                    </span>
                  )}
                  {dictationTrimmed > 0 && !dictating && (
                    <span className="flex-1 text-11 text-faint">
                      {t('capture.dictation.trimmed', {
                        limitChars: DICTATION_MAX_CHARS,
                        removedChars: dictationTrimmed,
                      })}
                    </span>
                  )}
                </div>

                {dictationError && (
                  <p role="status" className="text-11 text-status-danger-text">
                    {dictationError}
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder={t('studios.quickhud.sourcePlaceholder')}
                  value={captureUrl}
                  onChange={(e) => setCaptureUrl(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300/80 bg-neutral-50 px-3 py-1.5 text-xs text-secondary placeholder:text-faint focus:border-(--ac-strong) focus:outline-none dark:border-(--hub-border) dark:bg-(--hub-panel-2)/50 dark:text-neutral-200 focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
                />
                <button
                  type="submit"
                  disabled={!captureText.trim()}
                  className="flex items-center gap-1.5 rounded-lg bg-ac-fill px-4 py-1.5 text-xs font-medium text-white hover:bg-ac-fill-hover disabled:opacity-50 [@media(pointer:coarse)]:min-h-11"
                >
                  <Inbox className="h-3.5 w-3.5" /> Capture
                </button>
              </div>

              {captureSuccess && (
                <div className="flex items-center gap-1 text-xs text-status-success-text animate-fade-in">
                  <Check className="h-3.5 w-3.5" />
                  {t('studios.quickhud.savedToInbox')}
                </div>
              )}
            </form>
          )}

          {activeTab === 'search' && (
            <div className="space-y-3">
              <form onSubmit={handleSemanticSearch} className="flex gap-2">
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder={t('studios.quickhud.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-body placeholder:text-faint focus:border-(--ac-strong) focus:outline-none dark:border-(--hub-border) dark:bg-(--hub-sunken) dark:text-neutral-100 focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
                />
                <button
                  type="submit"
                  disabled={searchLoading || !searchQuery.trim()}
                  className="flex items-center gap-1 rounded-lg bg-ac-fill px-3.5 py-1.5 text-xs font-medium text-white hover:bg-ac-fill-hover disabled:opacity-50 [@media(pointer:coarse)]:min-h-11"
                >
                  <Search className="h-3.5 w-3.5" /> {searchLoading ? 'Searching…' : 'Search'}
                </button>
              </form>

              {searchHint && <p className="px-2 py-1 text-xs text-faint">{searchHint}</p>}
              {searchResults.length > 0 && (
                <div className="max-h-48 overflow-y-auto space-y-2 pe-1">
                  {searchResults.map((m) => (
                    <div key={m.cardId} className="panel-inset space-y-1 p-2.5 text-xs">
                      <div className="flex justify-between items-center text-faint">
                        <span className="font-medium text-strong">{m.front}</span>
                        <span className="rounded bg-indigo-600/10 px-1.5 py-0.5 text-10 text-ac-text font-mono">
                          {formatAppPercent(m.score)} match
                        </span>
                      </div>
                      <div className="text-faint">{m.back}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between border-t border-neutral-200 bg-neutral-50 px-4 py-2 text-11 text-tertiary dark:border-(--hub-border) dark:bg-(--hub-panel-2)/30">
          <div className="flex items-center gap-1.5">
            <Command className="h-3 w-3" />
            <span>Shortcut: Ctrl+Shift+Space</span>
          </div>
          <span>{t('studios.quickhud.escToClose')}</span>
        </div>
      </div>
    </div>
  )
}
