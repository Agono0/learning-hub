'use client'

/**
 * /exam-sim/profiles — exam papers as data (spec 24/01 ARE-001 to ARE-006).
 *
 * One screen, two jobs: pick a starting point or edit an existing paper, and
 * see at a glance what each paper asks for. The editor validates with the same
 * pure rules the server uses (`validateExamProfile`), so a rule that would be
 * rejected on save is already named against the field that broke it, in the
 * reader's own language.
 *
 * Bilingual on purpose: a paper's English and Arabic names are separate fields
 * (they are not translations of each other), and the list shows the one that
 * matches the interface language.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Archive,
  ClipboardList,
  Copy,
  Pencil,
  Play,
  Plus,
  Download,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import {
  EXAM_PROFILE_PRESETS,
  PRESET_DISCLAIMER_KEY,
  profileQuestionRange,
  type ProfileReferenceCounts,
  sectionCountBounds,
  validateExamProfile,
  type ExamProfile,
  type ExamProfileConfig,
  type ExamProfileDraft,
} from '@learning-hub/core/exam-profiles'
import { apiGet, apiSend } from '@/lib/transport'
import { useConfirm } from '@/components/ui/use-confirm'
import { ExamRetakeField, retakeWaitMinutes, retakeWaitText } from './ExamRetakeField'
import { useStoredSetting } from '@/lib/settings-store'
import { reportWriteFailure } from '@/lib/write-failure'
import { Button } from '@/ui/Button'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { SelectField, TextField } from '@/ui/Field'
import { IconButton } from '@/ui/IconButton'
import { PageHeader } from '@/ui/PageHeader'
import { Panel } from '@/ui/Panel'
import { Sheet } from '@/ui/Sheet'
import { Toggle } from '@/ui/Toggle'
import { formatNumber } from '@learning-hub/core/i18n/index'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { ExamSelfCheck } from './ExamSelfCheck'
import { ExamContentPanel } from './ExamContentPanel'
import './exam-profiles-lane-catalogs'

/** A profile as the list returns it: its reference counts and whether it can be deleted. */
type ProfileRow = ExamProfile & { references: ProfileReferenceCounts; deletable: boolean }

interface ProfilesResponse {
  profiles: ProfileRow[]
  presets: typeof EXAM_PROFILE_PRESETS
  disclaimerKey: string
}

interface DeckSummary {
  id: number
  name: string
}

const QUESTION_TYPES = ['mcq', 'typein', 'cloze', 'basic'] as const

/** A blank paper that is valid the moment it opens: one section, one type. */
function blankDraft(): ExamProfileDraft {
  return {
    nameEn: '',
    nameAr: '',
    regionTag: 'any',
    language: 'ar',
    sourceNote: '',
    config: {
      timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
      scoring: {
        pointsPerQuestion: 1,
        negativeFraction: 0,
        partialCredit: 'none',
        sectionWeights: null,
        passFraction: null,
        bands: [],
      },
      sections: [
        {
          id: 'section-1',
          nameEn: 'Section 1',
          nameAr: 'القسم 1',
          count: 10,
          minutes: null,
          mix: [{ type: 'mcq', weight: 1 }],
          lockOnLeave: false,
        },
      ],
    },
  }
}

function draftFrom(profile: ExamProfile): ExamProfileDraft {
  return {
    nameEn: profile.nameEn,
    nameAr: profile.nameAr,
    regionTag: profile.regionTag,
    language: profile.language,
    sourceNote: profile.sourceNote,
    config: structuredClone(profile.config) as ExamProfileConfig,
  }
}

export function ExamProfilesStudio() {
  const qc = useQueryClient()
  const router = useRouter()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const arabicUi = locale.startsWith('ar')

  const [editing, setEditing] = useState<{ id: number | null; draft: ExamProfileDraft } | null>(
    null,
  )
  const [starting, setStarting] = useState<ExamProfile | null>(null)
  const [deckIds, setDeckIds] = useState<number[]>([])
  const [startError, setStartError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [duplicated, setDuplicated] = useState<string | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const { ask, confirmDialog } = useConfirm()

  const profilesQ = useQuery({
    queryKey: ['exam-profiles', showArchived ? 'archived' : 'active'],
    queryFn: () =>
      apiGet<ProfilesResponse>(
        showArchived ? '/api/exam-profiles?archived=1' : '/api/exam-profiles',
      ),
  })
  const decksQ = useQuery({
    queryKey: ['decks'],
    queryFn: () => apiGet<{ decks: DeckSummary[] }>('/api/decks'),
  })

  const save = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.examProfile'),
    mutationFn: (input: { id: number | null; draft: ExamProfileDraft }) =>
      input.id === null
        ? apiSend('/api/exam-profiles', 'POST', { draft: input.draft })
        : apiSend(`/api/exam-profiles/${input.id}`, 'PATCH', { draft: input.draft }),
    onSuccess: () => {
      setEditing(null)
      void qc.invalidateQueries({ queryKey: ['exam-profiles'] })
    },
  })

  const usePreset = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.examProfile'),
    mutationFn: (presetId: string) => apiSend('/api/exam-profiles', 'POST', { presetId }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['exam-profiles'] }),
  })

  const archive = useMutation({
    mutationFn: (id: number) => apiSend(`/api/exam-profiles/${id}`, 'DELETE'),
    onSuccess: () => {
      setActionError(null)
      void qc.invalidateQueries({ queryKey: ['exam-profiles'] })
    },
    // One handler: the inline error the row shows, and the shared write-failure report the other
    // writes raise. Two onError keys would have silently dropped one of them.
    onError: (err) => {
      reportWriteFailure(err, 'failure.what.examProfile')
      setActionError(t('exam.profiles.archive.failed'))
    },
  })

  const restore = useMutation({
    mutationFn: (id: number) => apiSend(`/api/exam-profiles/${id}/restore`, 'POST'),
    onSuccess: () => {
      setActionError(null)
      void qc.invalidateQueries({ queryKey: ['exam-profiles'] })
    },
    onError: () => setActionError(t('exam.profiles.restore.failed')),
  })

  /** ARE-018: a duplicate is an independent draft under a "copy of" name, and it starts unshared. */
  const duplicate = useMutation({
    mutationFn: (id: number) =>
      apiSend<{ profile: ExamProfile }>('/api/exam-profiles', 'POST', { duplicateId: id }),
    onSuccess: (res) => {
      setActionError(null)
      setDuplicated(
        t('exam.profiles.duplicate.done', {
          name: arabicUi ? res.profile.nameAr : res.profile.nameEn,
        }),
      )
      void qc.invalidateQueries({ queryKey: ['exam-profiles'] })
    },
    onError: () => setActionError(t('exam.profiles.duplicate.failed')),
  })

  /** Hard delete: only offered for a profile nothing references (ARE-019 rule 4). */
  const remove = useMutation({
    mutationFn: (id: number) => apiSend(`/api/exam-profiles/${id}/delete`, 'POST'),
    onSuccess: () => {
      setActionError(null)
      void qc.invalidateQueries({ queryKey: ['exam-profiles'] })
    },
    onError: () => setActionError(t('exam.profiles.delete.failed')),
  })

  /** Delete for an unused paper, Archive for one with history; both ask first. */
  const removeOrArchive = async (profile: ProfileRow) => {
    if (profile.deletable) {
      const ok = await ask({
        title: t('exam.profiles.delete.confirm.title'),
        description: t('exam.profiles.delete.confirm.body'),
        confirmLabel: t('exam.profiles.delete.confirm.action'),
        cancelLabel: t('exam.profiles.cancel'),
        destructive: true,
      })
      if (ok) remove.mutate(profile.id)
      return
    }
    const ok = await ask({
      title: t('exam.profiles.archive.confirm.title'),
      description: t('exam.profiles.archive.confirm.body'),
      confirmLabel: t('exam.profiles.archive.confirm.action'),
      cancelLabel: t('exam.profiles.cancel'),
    })
    if (ok) archive.mutate(profile.id)
  }

  const start = useMutation({
    mutationFn: (input: { profileId: number; deckIds: number[] }) =>
      apiSend<{ attempt: { id: number } }>(
        `/api/exam-profiles/${input.profileId}/attempts`,
        'POST',
        { deckIds: input.deckIds },
      ),
    onSuccess: (res) => {
      setStarting(null)
      router.push(`/exam-sim/sitting?attempt=${res.attempt.id}`)
    },
    onError: (err) => {
      const wait = retakeWaitMinutes(err)
      setStartError(
        wait !== null
          ? t('exam.retake.blocked', { wait: retakeWaitText(t, wait) })
          : err instanceof Error
            ? err.message
            : t('exam.sitting.saveFailed'),
      )
    },
  })

  const downloadPack = useMutation({
    mutationFn: (input: { profileId: number; deckIds: number[] }) =>
      apiSend<{ pack: { id: number } }>('/api/exam-packs', 'POST', {
        profileId: input.profileId,
        deckIds: input.deckIds,
      }),
    onSuccess: () => {
      setStarting(null)
      router.push('/exam-sim/packs')
    },
    onError: (err) =>
      setStartError(err instanceof Error ? err.message : t('exam.packs.offlineRefused')),
  })

  const name = (p: ExamProfile) => (arabicUi ? p.nameAr : p.nameEn)

  if (profilesQ.isLoading) return <Skeleton className="m-4 h-64" />

  const data = profilesQ.data
  const violations = editing ? validateExamProfile(editing.draft) : []

  return (
    <div
      className="mx-auto w-full max-w-3xl space-y-6 p-4 pb-24"
      data-testid="exam-profiles-studio"
    >
      <PageHeader
        title={t('exam.profiles.title')}
        subtitle={t('exam.profiles.subtitle')}
        actions={
          showArchived ? (
            <Button variant="secondary" onClick={() => setShowArchived(false)}>
              {t('exam.profiles.backToActive')}
            </Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setShowArchived(true)}>
                {t('exam.profiles.showArchived')}
              </Button>
              <Button onClick={() => setEditing({ id: null, draft: blankDraft() })}>
                <Plus className="me-1 size-4" aria-hidden /> {t('exam.profiles.new')}
              </Button>
            </div>
          )
        }
      />
      {confirmDialog}
      {actionError && <Callout tone="warning">{actionError}</Callout>}
      {duplicated && <Callout tone="success">{duplicated}</Callout>}

      {profilesQ.isError ? (
        <Callout tone="warning">
          <p>{t('exam.profiles.loadError')}</p>
          <Button variant="secondary" onClick={() => void profilesQ.refetch()}>
            {t('exam.profiles.retry')}
          </Button>
        </Callout>
      ) : data && (data.profiles ?? []).length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-6" aria-hidden />}
          title={t(showArchived ? 'exam.profiles.archived.empty' : 'exam.profiles.empty.title')}
        >
          {showArchived ? null : t('exam.profiles.empty.body')}
        </EmptyState>
      ) : null}

      {profilesQ.isPending && (
        <p role="status" className="text-sm text-tertiary">
          {t('exam.profiles.loading')}
        </p>
      )}

      {data && (data.profiles ?? []).length > 0 && (
        <ul className="space-y-3">
          {data.profiles.map((profile) => {
            const range = profileQuestionRange(profile.config)
            const sections = profile.config.sections.length
            return (
              <li key={profile.id}>
                <Panel className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium" dir="auto">
                      {name(profile)}
                    </p>
                    <p className="text-xs text-tertiary" dir="auto">
                      {t('exam.profiles.sections', { count: sections })} ·{' '}
                      {/* A range is not a count, so it does not select a plural form: the noun
                          stays singular after a range ("1-2 سؤال") and only a single count goes
                          through the plural message ("5 أسئلة", "سؤالان"). Owner's ruling on #3838. */}
                      {range.min === range.max
                        ? t('exam.profiles.questions', { count: range.max })
                        : t('exam.profiles.questionsRange', {
                            min: formatNumber(range.min, locale),
                            max: formatNumber(range.max, locale),
                          })}{' '}
                      ·{' '}
                      {t('exam.profiles.minutes', {
                        minutes: profile.config.timing.totalMinutes ?? 0,
                      })}
                      {profile.regionTag && profile.regionTag !== 'any'
                        ? ` · ${profile.regionTag.toUpperCase()}`
                        : ''}
                    </p>
                    {!showArchived && !profile.deletable && (
                      <p className="mt-1 text-xs text-faint">{t('exam.profiles.referenced')}</p>
                    )}
                  </div>
                  {showArchived ? (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="secondary"
                        disabled={restore.isPending}
                        onClick={() => restore.mutate(profile.id)}
                      >
                        <RotateCcw className="me-1 size-4" aria-hidden />{' '}
                        {t('exam.profiles.restore')}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <IconButton
                        label={t('exam.profiles.duplicate')}
                        disabled={duplicate.isPending}
                        onClick={() => duplicate.mutate(profile.id)}
                      >
                        <Copy className="size-4" aria-hidden />
                      </IconButton>
                      <IconButton
                        label={t('exam.profiles.edit')}
                        onClick={() => setEditing({ id: profile.id, draft: draftFrom(profile) })}
                      >
                        <Pencil className="size-4" aria-hidden />
                      </IconButton>
                      <IconButton
                        label={
                          profile.deletable ? t('exam.profiles.delete') : t('exam.profiles.archive')
                        }
                        onClick={() => void removeOrArchive(profile)}
                      >
                        {profile.deletable ? (
                          <Trash2 className="size-4" aria-hidden />
                        ) : (
                          <Archive className="size-4" aria-hidden />
                        )}
                      </IconButton>
                      <Link
                        prefetch={false}
                        href={`/exam-sim/statistics?profileId=${profile.id}`}
                        className="rounded-md px-2 py-1 text-sm font-medium text-ac-text underline"
                        data-testid={`exam-profile-statistics-${profile.id}`}
                      >
                        {t('exam.profiles.statistics')}
                      </Link>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setStartError(null)
                          setDeckIds([])
                          setStarting(profile)
                        }}
                      >
                        <Play className="me-1 size-4" aria-hidden /> {t('exam.profiles.start')}
                      </Button>
                    </div>
                  )}
                </Panel>
              </li>
            )
          })}
        </ul>
      )}

      {!showArchived && data && <ExamContentPanel profiles={data.profiles} />}

      {!showArchived && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold">{t('exam.profiles.presets.title')}</h2>
          <Callout tone="accent">{t(PRESET_DISCLAIMER_KEY)}</Callout>
          <ul className="grid gap-3 sm:grid-cols-2">
            {EXAM_PROFILE_PRESETS.map((preset) => (
              <li key={preset.id}>
                <Panel className="flex h-full flex-col justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium" dir="auto">
                      {arabicUi ? preset.nameAr : preset.nameEn}
                    </p>
                    <p className="mt-1 text-xs text-tertiary">
                      {t('exam.profiles.minutes', {
                        minutes: preset.config.timing.totalMinutes ?? 0,
                      })}{' '}
                      · {t('exam.profiles.sections', { count: preset.config.sections.length })}
                    </p>
                    <p className="mt-1 text-xs text-faint" dir="auto">
                      {arabicUi ? preset.sourceNoteAr : preset.sourceNote}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => usePreset.mutate(preset.id)}
                    disabled={usePreset.isPending}
                  >
                    {t('exam.profiles.presets.use')}
                  </Button>
                </Panel>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id === null ? t('exam.profiles.new') : t('exam.profiles.edit')}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditing(null)}>
              {t('exam.profile.cancel')}
            </Button>
            <Button
              onClick={() => editing && save.mutate({ id: editing.id, draft: editing.draft })}
              disabled={violations.length > 0 || save.isPending}
            >
              {save.isPending ? t('exam.profile.saving') : t('exam.profile.save')}
            </Button>
          </div>
        }
      >
        {editing && (
          <div className="space-y-4" dir={arabicUi ? 'rtl' : 'ltr'}>
            {violations.length > 0 && (
              <Callout tone="warning">
                <p className="font-medium">{t('exam.profile.errors.title')}</p>
                <ul className="mt-1 list-disc ps-4 text-xs">
                  {violations.map((v, i) => (
                    <li key={`${v.code}-${i}`}>{t(v.messageKey, v.params)}</li>
                  ))}
                </ul>
              </Callout>
            )}

            <TextField
              label={t('exam.profile.field.nameEn')}
              value={editing.draft.nameEn}
              onChange={(e) =>
                setEditing({ ...editing, draft: { ...editing.draft, nameEn: e.target.value } })
              }
              dir="ltr"
            />
            <TextField
              label={t('exam.profile.field.nameAr')}
              value={editing.draft.nameAr}
              onChange={(e) =>
                setEditing({ ...editing, draft: { ...editing.draft, nameAr: e.target.value } })
              }
              dir="rtl"
            />
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label={t('exam.profile.field.language')}
                value={editing.draft.language}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    draft: { ...editing.draft, language: e.target.value as 'en' | 'ar' },
                  })
                }
              >
                <option value="ar">العربية</option>
                <option value="en">{t('exam.packs.languageEnglish')}</option>
              </SelectField>
              <TextField
                label={t('exam.profile.field.totalMinutes')}
                type="number"
                min={5}
                max={600}
                value={editing.draft.config.timing.totalMinutes}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    draft: {
                      ...editing.draft,
                      config: {
                        ...editing.draft.config,
                        timing: {
                          ...editing.draft.config.timing,
                          totalMinutes: Number(e.target.value),
                        },
                      },
                    },
                  })
                }
              />
            </div>
            <ExamRetakeField
              policy={editing.draft.config.retake}
              t={t}
              onChange={(retake) =>
                setEditing({
                  ...editing,
                  draft: { ...editing.draft, config: { ...editing.draft.config, retake } },
                })
              }
            />
            <TextField
              label={t('exam.profile.field.region')}
              hint={t('exam.profile.field.regionHint')}
              value={editing.draft.regionTag}
              onChange={(e) =>
                setEditing({ ...editing, draft: { ...editing.draft, regionTag: e.target.value } })
              }
            />
            <TextField
              label={t('exam.profile.field.sourceNote')}
              value={editing.draft.sourceNote}
              onChange={(e) =>
                setEditing({ ...editing, draft: { ...editing.draft, sourceNote: e.target.value } })
              }
            />

            <div className="flex flex-wrap gap-4">
              <Toggle
                label={t('exam.profile.field.allowPause')}
                checked={editing.draft.config.timing.allowPause}
                onChange={(next) =>
                  setEditing({
                    ...editing,
                    draft: {
                      ...editing.draft,
                      config: {
                        ...editing.draft.config,
                        timing: { ...editing.draft.config.timing, allowPause: next },
                      },
                    },
                  })
                }
              />
              <Toggle
                label={t('exam.profile.field.randomSectionOrder')}
                checked={editing.draft.config.timing.randomSectionOrder}
                onChange={(next) =>
                  setEditing({
                    ...editing,
                    draft: {
                      ...editing.draft,
                      config: {
                        ...editing.draft.config,
                        timing: { ...editing.draft.config.timing, randomSectionOrder: next },
                      },
                    },
                  })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <TextField
                label={t('exam.profile.field.pointsPerQuestion')}
                type="number"
                step="0.5"
                min={0.5}
                value={editing.draft.config.scoring.pointsPerQuestion}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    draft: {
                      ...editing.draft,
                      config: {
                        ...editing.draft.config,
                        scoring: {
                          ...editing.draft.config.scoring,
                          pointsPerQuestion: Number(e.target.value),
                        },
                      },
                    },
                  })
                }
              />
              <TextField
                label={t('exam.profile.field.negativeFraction')}
                type="number"
                step="0.25"
                min={0}
                max={0.99}
                value={editing.draft.config.scoring.negativeFraction}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    draft: {
                      ...editing.draft,
                      config: {
                        ...editing.draft.config,
                        scoring: {
                          ...editing.draft.config.scoring,
                          negativeFraction: Number(e.target.value),
                        },
                      },
                    },
                  })
                }
              />
            </div>

            <div className="space-y-3">
              {editing.draft.config.sections.map((section, index) => (
                <Panel key={section.id} className="space-y-2 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-tertiary">
                      <bdi dir="ltr">
                        {index + 1} / {editing.draft.config.sections.length}
                      </bdi>
                    </p>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          draft: {
                            ...editing.draft,
                            config: {
                              ...editing.draft.config,
                              sections: editing.draft.config.sections.filter(
                                (s) => s.id !== section.id,
                              ),
                            },
                          },
                        })
                      }
                      disabled={editing.draft.config.sections.length === 1}
                    >
                      {t('exam.profile.section.remove')}
                    </Button>
                  </div>
                  <TextField
                    label={t('exam.profile.field.sectionNameEn')}
                    value={section.nameEn}
                    dir="ltr"
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        draft: {
                          ...editing.draft,
                          config: {
                            ...editing.draft.config,
                            sections: editing.draft.config.sections.map((s) =>
                              s.id === section.id ? { ...s, nameEn: e.target.value } : s,
                            ),
                          },
                        },
                      })
                    }
                  />
                  <TextField
                    label={t('exam.profile.field.sectionNameAr')}
                    value={section.nameAr}
                    dir="rtl"
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        draft: {
                          ...editing.draft,
                          config: {
                            ...editing.draft.config,
                            sections: editing.draft.config.sections.map((s) =>
                              s.id === section.id ? { ...s, nameAr: e.target.value } : s,
                            ),
                          },
                        },
                      })
                    }
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label={t('exam.profile.field.count')}
                      type="number"
                      min={1}
                      value={sectionCountBounds(section.count).min}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          draft: {
                            ...editing.draft,
                            config: {
                              ...editing.draft.config,
                              sections: editing.draft.config.sections.map((s) =>
                                s.id === section.id ? { ...s, count: Number(e.target.value) } : s,
                              ),
                            },
                          },
                        })
                      }
                    />
                    <TextField
                      label={t('exam.profile.field.minutes')}
                      hint={t('exam.profile.field.minutesHint')}
                      type="number"
                      min={1}
                      value={section.minutes ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          draft: {
                            ...editing.draft,
                            config: {
                              ...editing.draft.config,
                              sections: editing.draft.config.sections.map((s) =>
                                s.id === section.id
                                  ? {
                                      ...s,
                                      minutes:
                                        e.target.value === '' ? null : Number(e.target.value),
                                    }
                                  : s,
                              ),
                            },
                          },
                        })
                      }
                    />
                  </div>
                  <SelectField
                    label={t('exam.profile.field.mix')}
                    value={section.mix[0]?.type ?? 'mcq'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        draft: {
                          ...editing.draft,
                          config: {
                            ...editing.draft.config,
                            sections: editing.draft.config.sections.map((s) =>
                              s.id === section.id
                                ? { ...s, mix: [{ type: e.target.value, weight: 1 }] }
                                : s,
                            ),
                          },
                        },
                      })
                    }
                  >
                    {QUESTION_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </SelectField>
                  <Toggle
                    label={t('exam.profile.field.lockOnLeave')}
                    checked={section.lockOnLeave}
                    onChange={(next) =>
                      setEditing({
                        ...editing,
                        draft: {
                          ...editing.draft,
                          config: {
                            ...editing.draft.config,
                            sections: editing.draft.config.sections.map((s) =>
                              s.id === section.id ? { ...s, lockOnLeave: next } : s,
                            ),
                          },
                        },
                      })
                    }
                  />
                </Panel>
              ))}
              <Button
                variant="secondary"
                onClick={() =>
                  setEditing({
                    ...editing,
                    draft: {
                      ...editing.draft,
                      config: {
                        ...editing.draft.config,
                        sections: [
                          ...editing.draft.config.sections,
                          {
                            id: `section-${editing.draft.config.sections.length + 1}-${Date.now()}`,
                            nameEn: `Section ${editing.draft.config.sections.length + 1}`,
                            nameAr: `القسم ${editing.draft.config.sections.length + 1}`,
                            count: 10,
                            minutes: null,
                            mix: [{ type: 'mcq', weight: 1 }],
                            lockOnLeave: false,
                          },
                        ],
                      },
                    },
                  })
                }
              >
                {t('exam.profile.section.add')}
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      <Sheet
        open={starting !== null}
        onClose={() => setStarting(null)}
        title={t('exam.profiles.start')}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => setStarting(null)}>
              {t('exam.profile.cancel')}
            </Button>
            <Button
              onClick={() => starting && start.mutate({ profileId: starting.id, deckIds })}
              disabled={deckIds.length === 0 || start.isPending}
            >
              {t('exam.sitting.start')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => starting && downloadPack.mutate({ profileId: starting.id, deckIds })}
              disabled={deckIds.length === 0 || downloadPack.isPending}
              title={t('exam.packs.offlineNote')}
            >
              <Download className="me-1 size-4" aria-hidden /> {t('exam.packs.download')}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-sm font-medium">{t('exam.sitting.pickDecks')}</p>
          <p className="text-xs text-tertiary">{t('exam.sitting.pickDecksHint')}</p>
          {/* A failed decks read is not "no decks": with nothing to pick, Start and Download stay
              disabled, so the person must be told the list did not load and be able to retry (#2575). */}
          {decksQ.isError && (
            <LocalizedLoadFailure
              error={decksQ.error}
              what={t('failure.what.deckList')}
              onRetry={() => void decksQ.refetch()}
            />
          )}
          {decksQ.data && decksQ.data.decks.length === 0 && (
            <Callout tone="warning">{t('exam.sitting.noDecks')}</Callout>
          )}
          <ul className="space-y-2">
            {decksQ.data?.decks.map((deck) => (
              <li key={deck.id}>
                <Toggle
                  label={deck.name}
                  checked={deckIds.includes(deck.id)}
                  onChange={(next) =>
                    setDeckIds((prev) =>
                      next ? [...prev, deck.id] : prev.filter((id) => id !== deck.id),
                    )
                  }
                />
              </li>
            ))}
          </ul>
          <ExamSelfCheck />
          {startError && <Callout tone="warning">{startError}</Callout>}
        </div>
      </Sheet>
    </div>
  )
}
