import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ManifestSchema, RoundSchema, manifestJsonSchema } from '../src/index.ts'

const round = (extra: Record<string, unknown>): Record<string, unknown> => ({
  ...JSON.parse(
    readFileSync(new URL('./fixtures/round-gate2-batch-9.json', import.meta.url), 'utf8')
  ),
  ...extra,
})

const issues = (result: { error?: { issues: { path: PropertyKey[]; code: string }[] } }) =>
  result.error?.issues.map((i) => [i.path.join('.'), i.code]) ?? []

const ids = (count: number) => Array.from({ length: count }, (_, i) => `example-r${i + 1}`)

describe('manifest supersedes', () => {
  it.each([
    ['one id', ids(1)],
    ['50 ids', ids(50)],
    ['a 64-character id', ['r'.repeat(64)]],
  ])('accepts %s under the contract and the reader', (_, supersedes) => {
    for (const schema of [RoundSchema, ManifestSchema]) {
      const result = schema.safeParse(round({ supersedes }))
      expect(issues(result)).toEqual([])
      expect(result.data?.supersedes).toEqual(supersedes)
    }
  })

  it.each([
    ['an empty list', [], ['supersedes', 'too_small']],
    ['51 ids', ids(51), ['supersedes', 'too_big']],
    ['a 65-character id', ['r'.repeat(65)], ['supersedes.0', 'invalid_format']],
    ['a path', ['../example-r1'], ['supersedes.0', 'invalid_format']],
    ['an empty id', [''], ['supersedes.0', 'invalid_format']],
  ])('refuses %s', (_, supersedes, issue) => {
    expect(issues(RoundSchema.safeParse(round({ supersedes })))).toEqual([issue])
  })

  it('still refuses an unknown key beside it', () => {
    const result = RoundSchema.safeParse(round({ supersedes: ids(1), replaces: ids(1) }))
    expect(issues(result)).toEqual([['', 'unrecognized_keys']])
  })

  it('keeps names inside a round at 32 characters', () => {
    const variant = (key: string) => ({ key, label: 'Example', storyId: 'example--default' })
    const parse = (key: string) => ManifestSchema.safeParse(round({ variants: [variant(key)] }))
    const keyIssue = ['variants.0.key', 'invalid_format']
    expect(issues(parse('k'.repeat(32)))).not.toContainEqual(keyIssue)
    expect(issues(parse('k'.repeat(33)))).toContainEqual(keyIssue)
  })

  it('appears in the JSON Schema as an optional field', () => {
    const schema = manifestJsonSchema() as {
      required: string[]
      properties: { supersedes: object }
    }
    expect(schema.properties.supersedes).toEqual({
      type: 'array',
      minItems: 1,
      maxItems: 50,
      items: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,64}$' },
    })
    expect(schema.required).not.toContain('supersedes')
  })
})
