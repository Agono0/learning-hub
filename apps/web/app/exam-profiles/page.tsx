'use client'

/**
 * /exam-profiles - the exam profile page (spec 24/01 ARE-001, ARE-007, ARE-009).
 *
 * The page that calls the profile API: it lists the profiles, offers the bundled
 * starting points with their "not an official format" note, creates a profile
 * from one, downloads a profile as a portable document, and reads one back from
 * a file. Import answers 400 with a list of violations, which is what the file
 * report shows instead of a bare "invalid".
 *
 * Page chrome is English for now: catalog entries for it would append to the
 * i18n lane index, which is frozen this cycle. Profile names render in both
 * languages from their own fields, which is the bilingual requirement here.
 */
import React, { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiSend } from '@/lib/transport'
import { Button, Callout, PageHeader, Panel, Skeleton } from '@/ui'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'

interface ExamProfileRow {
  id: number
  nameEn: string
  nameAr: string
  regionTag: string
  language: 'en' | 'ar'
  version: number
  origin: 'user' | 'preset'
  presetId: string | null
  archivedAt: string | null
}

interface PresetRow {
  id: string
  nameEn: string
  nameAr: string
  sourceNote: string
}

interface ProfilesResponse {
  profiles: ExamProfileRow[]
  presets: PresetRow[]
  disclaimerKey: string
}

interface ImportViolation {
  path: string
  code: string
  messageKey: string
}

const LIST_KEY = ['exam-profiles'] as const

export default function ExamProfilesPage() {
  const qc = useQueryClient()
  const fileInput = useRef<HTMLInputElement | null>(null)
  const [report, setReport] = useState<ImportViolation[] | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const list = useQuery<ProfilesResponse>({
    queryKey: LIST_KEY,
    queryFn: () => apiGet<ProfilesResponse>('/api/exam-profiles'),
  })

  const create = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.examProfile'),
    mutationFn: (presetId: string) =>
      apiSend<{ profile: ExamProfileRow }>('/api/exam-profiles', 'POST', { presetId }),
    onSuccess: () => {
      setMessage('Profile created. Edit it before you sit a paper against it.')
      void qc.invalidateQueries({ queryKey: LIST_KEY })
    },
  })

  const importFile = useMutation({
    mutationFn: async (file: File) => {
      const text = await file.text()
      const document = JSON.parse(text) as unknown
      return apiSend<{ profile: ExamProfileRow; presetLink: string | null }>(
        '/api/exam-profiles/import',
        'POST',
        document,
      )
    },
    onSuccess: (res) => {
      setReport(null)
      setMessage(
        res.presetLink
          ? `Imported as a copy of the bundled starting point ${res.presetLink}.`
          : 'Profile imported.',
      )
      void qc.invalidateQueries({ queryKey: LIST_KEY })
    },
    onError: (err: unknown) => {
      // The route answers 400 with the violations; the transport lifts `detail`
      // and the message, so a report arrives under `detail.violations`.
      const detail = (err as { detail?: { violations?: ImportViolation[] } }).detail
      const violations = detail?.violations
      setReport(Array.isArray(violations) ? violations : [])
      setMessage(writeFailureText(err, 'failure.what.change'))
    },
  })

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <PageHeader
        title="Exam profiles"
        subtitle="One description of a paper's sections, clocks and scoring, used by the simulator, the planner and the countdowns."
      />

      {message ? <Callout tone="info">{message}</Callout> : null}
      {report !== null ? (
        <Callout tone="danger">
          <p>Nothing was imported. The file breaks these rules:</p>
          <ul className="mt-2 list-disc ps-5">
            {report.length === 0 ? (
              <li>The file could not be read as a profile document.</li>
            ) : null}
            {report.map((v, i) => (
              <li key={`${v.path}-${i}`}>
                <code>{v.path}</code> - {v.messageKey}
              </li>
            ))}
          </ul>
        </Callout>
      ) : null}

      <Panel>
        <h2 className="text-lg font-semibold">Your profiles</h2>
        {list.isLoading ? <Skeleton className="h-16 w-full" /> : null}
        {list.isError ? <Callout tone="danger">Profiles could not be loaded.</Callout> : null}
        {list.data && (list.data.profiles?.length ?? 0) === 0 ? (
          <p className="mt-2 text-sm opacity-70">
            No profiles yet. Start from one of the bundled shapes below.
          </p>
        ) : null}
        <ul className="mt-3 flex flex-col gap-3">
          {(list.data?.profiles ?? []).map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3">
              <div dir={p.language === 'ar' ? 'rtl' : 'ltr'}>
                <p className="font-medium">{p.nameEn}</p>
                <p lang="ar">{p.nameAr}</p>
                <p className="text-xs opacity-70">
                  {p.regionTag} - version {p.version}
                  {p.origin === 'preset' && p.presetId ? ` - from ${p.presetId}` : ''}
                </p>
              </div>
              <a
                className="underline"
                href={`/api/exam-profiles/${p.id}/export`}
                download
                aria-label={`Download ${p.nameEn} as a profile file`}
              >
                Export
              </a>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <h2 className="text-lg font-semibold">Start from a bundled shape</h2>
        <p className="mt-1 text-sm opacity-70">
          Every one is an editable starting point, not an official exam format. Check the exam
          board&apos;s current published rules before relying on its numbers.
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          {(list.data?.presets ?? []).map((preset) => (
            <li key={preset.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{preset.nameEn}</p>
                <p lang="ar">{preset.nameAr}</p>
              </div>
              <Button
                onClick={() => create.mutate(preset.id)}
                disabled={create.isPending}
                aria-label={`Create a profile from ${preset.nameEn}`}
              >
                Use this
              </Button>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <h2 className="text-lg font-semibold">Import a profile file</h2>
        <p className="mt-1 text-sm opacity-70">
          A file exported from another workspace, or published by a colleague.
        </p>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          aria-label="Import a profile file"
          className="mt-3"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) importFile.mutate(file)
            e.target.value = ''
          }}
        />
      </Panel>
    </div>
  )
}
