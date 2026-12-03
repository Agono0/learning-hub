import { describe, expect, it } from 'vitest'
import {
  BODYLESS_METHODS,
  FROM_WORKER_TYPES,
  formBodyRebuildsFiles,
  ID_ONLY_REPLIES,
  methodCarriesBody,
  responseBodyKind,
  TO_WORKER_TYPES,
  transfersBinary,
} from '../src/platform-hub-protocol'

describe('PLAT-999 hub protocol message catalog', () => {
  it('rule 1: main-to-worker variants are all catalogued', () => {
    expect(TO_WORKER_TYPES).toEqual(['init', 'request', 'dispose', 'net-request', 'net-abort'])
  })

  it('rule 2: worker-to-main variants are all catalogued', () => {
    expect(FROM_WORKER_TYPES).toContain('ready')
    expect(FROM_WORKER_TYPES).toContain('ready-error')
    expect(FROM_WORKER_TYPES).toContain('stream-open')
    expect(FROM_WORKER_TYPES).toContain('stream-chunk')
    expect(FROM_WORKER_TYPES).toContain('stream-end')
    expect(ID_ONLY_REPLIES).toEqual(['response', 'error'])
  })

  it('rule 3: GET and HEAD carry no body, POST does', () => {
    expect(BODYLESS_METHODS).toEqual(['GET', 'HEAD'])
    expect(methodCarriesBody('GET')).toBe(false)
    expect(methodCarriesBody('head')).toBe(false)
    expect(methodCarriesBody('POST')).toBe(true)
    expect(methodCarriesBody('PATCH')).toBe(true)
  })

  it('rule 4: JSON and text serialize as text, everything else as bytes', () => {
    expect(responseBodyKind('application/json')).toBe('json')
    expect(responseBodyKind('application/json; charset=utf-8')).toBe('json')
    expect(responseBodyKind('text/plain')).toBe('json')
    expect(responseBodyKind('image/png')).toBe('bytes')
    expect(responseBodyKind('application/octet-stream')).toBe('bytes')
    expect(responseBodyKind(null)).toBe('bytes')
  })

  it('acceptance 2/3: binary is transferred and forms rebuild files', () => {
    expect(transfersBinary()).toBe(true)
    expect(formBodyRebuildsFiles()).toBe(true)
  })
})
