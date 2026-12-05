/**
 * /courses/course: a panel nobody opened must not cost its request (#2303).
 *
 * Every panel on the page fetches in its own mount effect, so thirteen panels mounted in one block
 * meant their requests on every visit. The three that read well behind a disclosure (the course
 * outline, the change log and "export everything you have") now sit in MountOnOpen. Two parts:
 * the component itself mounts nothing until opened and keeps it mounted after, and the page
 * source puts those three, and only those, behind it. Reverting the page to the bare panels
 * fails the second; reverting MountOnOpen to an eager render fails the first.
 */
import React, { useEffect } from 'react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MountOnOpen, useInDisclosure } from '../../src/components/MountOnOpen'

const fetches = vi.fn()

function Probe() {
  // The same shape as every course panel: one request in a mount effect.
  useEffect(() => {
    fetches()
  }, [])
  return <p>panel body</p>
}

afterEach(() => {
  cleanup()
  fetches.mockReset()
})

describe('MountOnOpen', () => {
  it('mounts nothing and requests nothing until it is opened', () => {
    render(
      <MountOnOpen label="Course outline">
        <Probe />
      </MountOnOpen>,
    )
    expect(screen.getByRole('button', { name: 'Course outline' }).getAttribute('aria-expanded')).toBe(
      'false',
    )
    expect(screen.queryByText('panel body')).toBeNull()
    expect(fetches).not.toHaveBeenCalled()
  })

  it('requests once on first open, and keeps the panel mounted when closed and reopened', () => {
    render(
      <MountOnOpen label="Course outline">
        <Probe />
      </MountOnOpen>,
    )
    const button = screen.getByRole('button', { name: 'Course outline' })
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('panel body')).toBeTruthy()
    fireEvent.click(button)
    fireEvent.click(button)
    expect(fetches).toHaveBeenCalledTimes(1)
  })
})

/** A panel shaped like the three: it prints its own title unless a disclosure already carries it. */
function Titled() {
  const inDisclosure = useInDisclosure()
  return <div>{inDisclosure ? null : <h2>Course outline</h2>}</div>
}

describe('the title is printed once', () => {
  it('a panel on its own keeps its heading', () => {
    render(<Titled />)
    expect(screen.getAllByText('Course outline')).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Course outline' })).toBeTruthy()
  })

  it('inside the disclosure the button carries it and the heading is gone', () => {
    render(
      <MountOnOpen label="Course outline">
        <Titled />
      </MountOnOpen>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Course outline' }))
    expect(screen.getAllByText('Course outline')).toHaveLength(1)
    expect(screen.queryByRole('heading', { name: 'Course outline' })).toBeNull()
  })

  it.each(['CourseOutlinePanel', 'LearnerExportPanel', 'AuthoringLogPanel'])(
    '%s drops its own title inside a disclosure',
    (name) => {
      const panel = readFileSync(join(__dirname, '../../src/components', `${name}.tsx`), 'utf8')
      expect(panel).toContain('useInDisclosure()')
      expect(panel).toMatch(/inDisclosure \? (undefined|null)/)
    },
  )
})

describe('the course page', () => {
  const src = readFileSync(join(__dirname, '../../app/courses/course/page.tsx'), 'utf8')

  const DEFERRED = ['CourseOutlinePanel', 'LearnerExportPanel', 'AuthoringLogSection']
  // Left eager on purpose: each renders something for every viewer or hides itself for a viewer who
  // is not staff, so a disclosure would either hide what a learner needs or leave an empty row.
  const EAGER = [
    'CourseAnnouncementsPanel',
    'ExamAttemptsPanel',
    'CourseBankPinPanel',
    'PassMarkPanel',
    'CompletionAuditPanel',
    'CertificatePanel',
    'RecertificationPanel',
    'LearnerRecordPanel',
    'CourseEnrolmentPanel',
    'CourseLifecyclePanel',
  ]

  it.each(DEFERRED)('%s mounts only inside MountOnOpen', (name) => {
    expect(src).toMatch(new RegExp(`<MountOnOpen[^>]*>\\s*<${name}\\b`))
  })

  it.each(EAGER)('%s is still mounted directly', (name) => {
    expect(src).toMatch(new RegExp(`\\n\\s*<${name}\\b`))
    expect(src).not.toMatch(new RegExp(`<MountOnOpen[^>]*>\\s*<${name}\\b`))
  })
})
