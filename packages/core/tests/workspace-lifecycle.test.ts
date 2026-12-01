import { describe, expect, it } from 'vitest'
import {
  WORKSPACE_RECOVERY_MS,
  checkWorkspaceEdit,
  deleteConfirmed,
  isRecoverable,
} from '../src/workspaces/lifecycle'

describe('workspace lifecycle rules (PGS-007)', () => {
  it('checks the name and icon', () => {
    expect(checkWorkspaceEdit({ name: '  ' })).toBe('invalid-name')
    expect(checkWorkspaceEdit({ name: 'x'.repeat(201) })).toBe('invalid-name')
    expect(checkWorkspaceEdit({ name: 'مجموعة الدراسة', icon: '📚' })).toBeNull()
    expect(checkWorkspaceEdit({ icon: '' })).toBe('invalid-icon')
    expect(checkWorkspaceEdit({ icon: null })).toBeNull()
  })
  it('needs the typed name, ignoring case and space', () => {
    expect(deleteConfirmed('Course 101', ' course 101 ')).toBe(true)
    expect(deleteConfirmed('Course 101', 'course')).toBe(false)
    expect(deleteConfirmed('', '')).toBe(false)
  })
  it('keeps a deleted workspace recoverable for 30 days', () => {
    expect(isRecoverable(null, 0)).toBe(false)
    expect(isRecoverable(1000, 1000 + WORKSPACE_RECOVERY_MS - 1)).toBe(true)
    expect(isRecoverable(1000, 1000 + WORKSPACE_RECOVERY_MS)).toBe(false)
  })
})
