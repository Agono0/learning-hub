/**
 * `apprenticeship plan` and `apprenticeship evaluate` (spec 39.08 APT-806).
 *
 * The command prints to stdout and signals failure through `process.exitCode`, so the test captures
 * console output and reads the exit code. What matters: the plan shows the trace and prompt ids a
 * learner needs to answer, it does not leak the option alignment scores, and every unknown input
 * exits non-zero instead of printing a plausible answer.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apprenticeshipCommand } from '../src/commands/cognitive'

let out: string[]
let err: string[]

beforeEach(() => {
  out = []
  err = []
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    out.push(args.map(String).join(' '))
  })
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    err.push(args.map(String).join(' '))
  })
  process.exitCode = 0
})

afterEach(() => {
  vi.restoreAllMocks()
  process.exitCode = 0
})

describe('apprenticeship plan', () => {
  it('prints a suite with its trace ids and prompt ids', () => {
    apprenticeshipCommand(['plan', '--suite', 'distributed_consensus_raft'])
    const text = out.join('\n')
    expect(text).toContain('Cognitive Apprenticeship Suite')
    expect(text).toContain('trace_raft_step1_election')
    expect(text).toContain('prompt_raft_election_timeout')
    expect(text).toContain('opt_raft_p1_shatter')
    expect(process.exitCode).toBe(0)
  })

  it('withholds the option alignment scores, so the terminal is not an answer key', () => {
    apprenticeshipCommand(['plan', '--suite', 'distributed_consensus_raft'])
    const text = out.join('\n')
    expect(text).not.toContain('tacitAlignmentScore')
    expect(text).not.toMatch(/score:\s*1/)
  })

  it('lists every calibrated suite when no suite is named', () => {
    apprenticeshipCommand(['plan'])
    const text = out.join('\n')
    expect(text).toContain('distributed_consensus_raft')
    expect(text).toContain('zero_knowledge_snarks')
    expect(text).toContain('aerospace_fault_tolerant_gnc')
  })

  it('an unknown suite exits non-zero and names the available ones', () => {
    apprenticeshipCommand(['plan', '--suite', 'no_such_suite'])
    expect(process.exitCode).toBe(1)
    expect(err.join('\n')).toContain('Unknown suite "no_such_suite"')
    expect(err.join('\n')).toContain('distributed_consensus_raft')
  })

  it('an unknown subcommand exits non-zero', () => {
    apprenticeshipCommand(['grade'])
    expect(process.exitCode).toBe(1)
    expect(err.join('\n')).toContain('Unknown subcommand: grade')
  })
})

describe('apprenticeship evaluate', () => {
  it('scores answered pairs into the same metrics the web handler reports', () => {
    apprenticeshipCommand([
      'evaluate',
      '--suite',
      'distributed_consensus_raft',
      '--answers',
      'prompt_raft_election_timeout=opt_raft_p1_shatter,prompt_raft_figure8_commit=opt_raft_p3_figure8_safety',
    ])
    const text = out.join('\n')
    expect(text).toContain('Articulations answered: 2 of 2')
    expect(text).toContain('Mean alignment score: 1')
    expect(text).toContain('Principles extracted: 2 of 4')
    expect(text).toContain('Participation level:')
    expect(process.exitCode).toBe(0)
  })

  it('counts a wrong option as a low score and extracts no principle', () => {
    apprenticeshipCommand([
      'evaluate',
      '--suite',
      'distributed_consensus_raft',
      '--answers',
      'prompt_raft_election_timeout=opt_raft_p1_cpu',
    ])
    const text = out.join('\n')
    expect(text).toContain('Articulations answered: 1 of 2')
    expect(text).toContain('Principles extracted: 0 of 4')
    expect(process.exitCode).toBe(0)
  })

  it('an unknown prompt or option exits non-zero instead of scoring nothing', () => {
    apprenticeshipCommand([
      'evaluate',
      '--suite',
      'distributed_consensus_raft',
      '--answers',
      'prompt_that_does_not_exist=opt_raft_p1_shatter',
    ])
    expect(process.exitCode).toBe(1)
    expect(err.join('\n')).toContain('Unknown prompt "prompt_that_does_not_exist"')

    process.exitCode = 0
    err = []
    apprenticeshipCommand([
      'evaluate',
      '--suite',
      'distributed_consensus_raft',
      '--answers',
      'prompt_raft_election_timeout=opt_that_does_not_exist',
    ])
    expect(process.exitCode).toBe(1)
    expect(err.join('\n')).toContain('Unknown option "opt_that_does_not_exist"')
  })

  it('an unknown stage exits non-zero', () => {
    apprenticeshipCommand([
      'evaluate',
      '--suite',
      'distributed_consensus_raft',
      '--answers',
      'prompt_raft_election_timeout=opt_raft_p1_shatter',
      '--stage',
      'mastering',
    ])
    expect(process.exitCode).toBe(1)
    expect(err.join('\n')).toContain('Unknown stage "mastering"')
  })
})
