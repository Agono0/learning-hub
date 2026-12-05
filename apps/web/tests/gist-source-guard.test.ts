import { describe, expect, it } from 'vitest'
import { gistSource } from '@/server/gist-source'

const RAW = 'https://gist.githubusercontent.com/learner/abc123def456/raw/HEAD/stats.json'

describe('a friend stats source', () => {
  it('accepts a raw URL on the one raw host and keeps it', () => {
    expect(gistSource(RAW)).toEqual({ kind: 'raw', url: RAW })
  })

  it('accepts a share URL and rebuilds it as an API URL', () => {
    expect(gistSource('https://gist.github.com/learner/abc123def456')).toEqual({
      kind: 'api',
      url: 'https://api.github.com/gists/abc123def456',
    })
  })

  it('refuses a host that only mentions the raw host', () => {
    expect(gistSource('https://example.invalid/?gist.githubusercontent.com')).toBeNull()
    expect(
      gistSource(
        'https://gist.githubusercontent.com.example.invalid/learner/abc123def456/raw/HEAD/s.json',
      ),
    ).toBeNull()
  })

  it('refuses a non-https scheme and embedded credentials', () => {
    expect(
      gistSource('http://gist.githubusercontent.com/learner/abc123def456/raw/HEAD/s.json'),
    ).toBeNull()
    expect(
      gistSource('https://user:pass@gist.githubusercontent.com/learner/abc123def456/raw/HEAD/s.json'),
    ).toBeNull()
  })

  it('refuses a raw host path that is not a raw path', () => {
    expect(gistSource('https://gist.githubusercontent.com/learner/abc123def456')).toBeNull()
  })

  it('refuses anything that is not an https URL', () => {
    expect(gistSource('not a url')).toBeNull()
    expect(gistSource('file:///etc/passwd')).toBeNull()
    expect(gistSource('https://169.254.169.254/latest/meta-data/')).toBeNull()
  })
})
