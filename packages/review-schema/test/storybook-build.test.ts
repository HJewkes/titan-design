import { describe, expect, it } from 'vitest'
import { STORYBOOK_BUILD_SCHEMA_ID, StorybookBuildSchema } from '../src/index.ts'

const sidecar = (extra: Record<string, unknown> = {}) => ({
  schema: 'titan-review/storybook@1',
  repo: 'example/widgets',
  sha: 'a'.repeat(40),
  dirty: false,
  builtAt: '2026-01-02T03:04:05.000Z',
  storybookVersion: '10.0.0',
  storyIds: 2,
  files: [{ path: 'assets/main.js', sha256: 'b'.repeat(64), bytes: 12 }],
  ...extra,
})

const file = (extra: Record<string, unknown>) => ({
  files: [{ path: 'index.json', sha256: 'b'.repeat(64), bytes: 1, ...extra }],
})

describe('StorybookBuildSchema', () => {
  it('parses a valid storybook@1 sidecar unchanged', () => {
    expect(StorybookBuildSchema.parse(sidecar())).toEqual(sidecar())
    expect(STORYBOOK_BUILD_SCHEMA_ID).toBe('titan-review/storybook@1')
  })

  it.each([
    ['another schema id', { schema: 'titan-review/storybook-set@1' }, 'schema'],
    ['a short sha', { sha: 'abc1234' }, 'sha'],
    ['an upper-case sha', { sha: 'A'.repeat(40) }, 'sha'],
    ['a bare repo name', { repo: 'widgets' }, 'repo'],
    ['a fractional story count', { storyIds: 1.5 }, 'storyIds'],
    ['a bad file hash', file({ sha256: 'b'.repeat(40) }), 'files.0.sha256'],
    ['an empty file path', file({ path: '' }), 'files.0.path'],
    ['a file path over 512 characters', file({ path: 'p'.repeat(513) }), 'files.0.path'],
    ['a negative file size', file({ bytes: -1 }), 'files.0.bytes'],
  ])('refuses %s', (_, extra, path) => {
    const result = StorybookBuildSchema.safeParse(sidecar(extra))
    expect(result.error?.issues.map((i) => i.path.join('.'))).toEqual([path])
  })
})
