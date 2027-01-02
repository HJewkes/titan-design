import type { Manifest, StoryVariant } from './schema.ts'

// Storybook drops URL arg keys and values outside these (docs: writing-stories/args).
const URL_SAFE_VALUE = /^[A-Za-z0-9 _-]*$/
const URL_SAFE_NUMBER = /^-?[0-9]+(\.[0-9]+)?$/
const URL_SAFE_KEY = /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/

type ArgMap = Record<string, string | number | boolean>

function encodeValue(value: string | number | boolean): string {
  return typeof value === 'boolean' ? `!${value}` : String(value)
}

function encodeArgMap(map: ArgMap): string {
  return Object.entries(map)
    .map(([k, v]) => `${k}:${encodeValue(v)}`)
    .join(';')
}

/** The iframe URL that renders one story variant, with its args and globals, on a Storybook at `base`. */
export function storyUrl(base: string, variant: StoryVariant): string {
  const params = new URLSearchParams({
    id: variant.storyId,
    viewMode: 'story',
    shortcuts: 'false',
    singleStory: 'true',
  })
  if (variant.args) params.set('args', encodeArgMap(variant.args))
  if (variant.globals) params.set('globals', encodeArgMap(variant.globals))
  return `${base.replace(/\/$/, '')}/iframe.html?${params.toString()}`
}

function argMapProblems(where: string, map: ArgMap | undefined): string[] {
  return Object.entries(map ?? {}).flatMap(([key, value]) => {
    const problems: string[] = []
    if (!URL_SAFE_KEY.test(key)) problems.push(`${where} key "${key}"`)
    const text = String(value)
    const safe =
      typeof value !== 'string' || URL_SAFE_VALUE.test(text) || URL_SAFE_NUMBER.test(text)
    if (!safe) problems.push(`${where}.${key} = "${text}"`)
    return problems
  })
}

/** Args Storybook would silently strip from the URL; each such variant needs its own story. */
export function urlParamProblems(manifest: Manifest): string[] {
  return manifest.variants.flatMap((v) => [
    ...argMapProblems(`variant ${v.key} args`, v.args),
    ...argMapProblems(`variant ${v.key} globals`, v.globals),
    ...(v.scale?.candidates ?? []).flatMap((candidate) =>
      argMapProblems(`variant ${v.key} scale`, { [v.scale!.arg]: candidate })
    ),
  ])
}
