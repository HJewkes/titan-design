import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { facelessText } from './text-face'
import { uiRoot } from './tailwind-compile'

const components = path.join(uiRoot, 'src/components')
const files = fs
  .readdirSync(components, { recursive: true, encoding: 'utf8' })
  .map((file) => file.split(path.sep).join('/'))
  .filter((file) => file.endsWith('.tsx') && !/\.(stories|test)\.tsx$/.test(file))

/** Text that another function always puts inside a Text that names the face, and how many. */
const INHERITS: Record<string, number> = {
  'custom/Prose/proseInline.tsx': 3,
  'custom/Workout/MesoStatusCard.parts.tsx': 1,
  'shell/workout/PinnedLiveStrip.tsx': 2,
}
/** #1065 names Metric's faces. */
const ELSEWHERE = new Set(['ui/metric/Metric.tsx'])

const RN = "import { Text, TextInput, View } from 'react-native'\n"
const scan = (code: string) => facelessText(path.join(components, 'Fixture.tsx'), RN + code)

describe('text face', () => {
  it('every react-native text in a component names a titan font', () => {
    const found = Object.fromEntries(
      files
        .filter((file) => !ELSEWHERE.has(file))
        .map((file) => [file, facelessText(path.join(components, file))] as const)
        .filter(([file, sites]) => sites.length !== (INHERITS[file] ?? 0))
    )
    expect(
      found,
      'Without a font class a native app draws the system font. Add font-body, font-heading, ' +
        'font-sans or font-mono; for text that always sits in another Text, count it in INHERITS.'
    ).toEqual({})
  })

  it.each([
    ['no class', 'const A = () => <Text>a</Text>'],
    ['a weight alone', 'const A = () => <Text className="font-bold text-sm">a</Text>'],
    ['a style with no font', 'const A = () => <Text style={{ fontSize: 12 }}>a</Text>'],
    ['a caller class alone', 'const A = ({ className }) => <Text className={className}>a</Text>'],
    ['an input', 'const A = () => <TextInput className="text-sm" />'],
    [
      'a text passed as a prop',
      'const A = () => <Text className="font-body" t={<Text>a</Text>} />',
    ],
  ])('finds %s', (_, code) => {
    expect(scan(code)).toHaveLength(1)
  })

  it.each([
    ['a class', 'const A = () => <Text className="font-body text-sm">a</Text>'],
    ['a class in cn()', "const A = () => <Text className={cn('font-mono', x)}>a</Text>"],
    ['a constant', "const BIG = 'font-heading'\nconst A = () => <Text className={BIG}>a</Text>"],
    ['an inline font', "const A = () => <Text style={{ fontFamily: 'x' }}>a</Text>"],
    ['a nested text', 'const A = () => <Text className="font-body"><Text>a</Text></Text>'],
  ])('accepts %s', (_, code) => {
    expect(scan(code)).toEqual([])
  })
})
