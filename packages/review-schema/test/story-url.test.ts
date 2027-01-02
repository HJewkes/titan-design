import { describe, expect, it } from 'vitest'
import {
  ManifestSchema,
  storyUrl,
  urlParamProblems,
  type ManifestInput,
  type StoryVariant,
} from '../src/index.ts'

const variant = (extra: Partial<StoryVariant> = {}): StoryVariant => ({
  key: 'a',
  label: 'A',
  storyId: 'example-card--default',
  ...extra,
})

const manifest = (variants: ManifestInput['variants']) =>
  ManifestSchema.parse({
    schema: 'titan-review/round@2',
    unit: 'example',
    round: 1,
    storybookUrl: 'http://127.0.0.1:6100',
    widths: [390],
    variants,
    questions: [],
  })

describe('storyUrl', () => {
  it('points at the story iframe with args and globals encoded for Storybook', () => {
    const url = new URL(
      storyUrl(
        'http://127.0.0.1:6100/',
        variant({ args: { size: 'lg', count: 2, isLoading: true }, globals: { theme: 'dark' } })
      )
    )
    expect(url.origin + url.pathname).toBe('http://127.0.0.1:6100/iframe.html')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      id: 'example-card--default',
      viewMode: 'story',
      shortcuts: 'false',
      singleStory: 'true',
      args: 'size:lg;count:2;isLoading:!true',
      globals: 'theme:dark',
    })
  })

  it('leaves args and globals out when the variant has none', () => {
    expect(storyUrl('', variant())).toBe(
      '/iframe.html?id=example-card--default&viewMode=story&shortcuts=false&singleStory=true'
    )
  })
})

describe('urlParamProblems', () => {
  it('passes values and dotted keys Storybook keeps', () => {
    const args = { 'card.title': 'Two words', ratio: '-1.5', count: 0.25, isOpen: false }
    expect(urlParamProblems(manifest([variant({ args })]))).toEqual([])
  })

  it('names each arg, global and scale candidate Storybook would strip', () => {
    const round = manifest([
      variant({ args: { 'bad key': 'ok', colour: '#fff' }, globals: { theme: 'a/b' } }),
      {
        ...variant({ key: 'b' }),
        scale: { arg: 'size', candidates: ['10%', 'lg'] },
      },
    ])
    expect(urlParamProblems(round)).toEqual([
      'variant a args key "bad key"',
      'variant a args.colour = "#fff"',
      'variant a globals.theme = "a/b"',
      'variant b scale.size = "10%"',
    ])
  })
})
