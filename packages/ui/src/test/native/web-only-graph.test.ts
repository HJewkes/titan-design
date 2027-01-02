// A native app loads titan's source, so web-only code anywhere under a workout piece breaks it
// there while every web test stays green. This follows each piece's imports as Metro would.
import fs from 'node:fs'
import path from 'node:path'
import { uiRoot } from '../tailwind-compile'
import manifest from './native-pieces.json'
import { FONT_LIST_USE, readFacts, resolveNative, webOnlyUsesFrom } from './web-only-graph'

const src = path.join(uiRoot, 'src')
const entries = manifest.pieces.map((piece) => path.join(src, piece))

const relative = (file: string) => path.relative(src, file).split(path.sep).join('/')

/** The source file behind each `react-native` condition in package.json. */
function nativeExports(): string[] {
  const { exports } = JSON.parse(fs.readFileSync(path.join(uiRoot, 'package.json'), 'utf8')) as {
    exports: Record<string, string | { 'react-native'?: string }>
  }
  return Object.values(exports).flatMap((entry) => {
    const source = typeof entry === 'string' ? undefined : entry['react-native']
    return source ? [path.join(uiRoot, source)] : []
  })
}

// Parsing every file under the exports takes seconds on a busy CI runner.
const PARSE_TIMEOUT = 60_000

describe('web-only code under the workout pieces', () => {
  let underExports: ReturnType<typeof webOnlyUsesFrom>
  beforeAll(() => {
    underExports = webOnlyUsesFrom(nativeExports())
  }, PARSE_TIMEOUT)

  it(
    'is only what native-pieces.json lists',
    () => {
      const found = [...webOnlyUsesFrom(entries)]
        .filter(([, uses]) => uses.length > 0)
        .map(([file, uses]) => [relative(file), uses])
      // Extra in `found`: draw it with react-native or `utils/svg`, or add a `.native` file. Use
      // `guarded` only for code behind a Platform or feature check. Extra in the list: delete it.
      expect(Object.fromEntries(found)).toEqual({ ...manifest.guarded, ...manifest.blocked })
    },
    PARSE_TIMEOUT
  )

  it('draws no web element under any native export beyond the ones listed', () => {
    const isElement = (use: string) => use.startsWith('<')
    const found = [...underExports]
      .map(([file, uses]) => [relative(file), uses.filter(isElement)] as const)
      .filter(([, uses]) => uses.length > 0)
    const known = Object.entries({ ...manifest.blocked, ...manifest.otherExports }).map(
      ([file, uses]) => [file, uses.filter(isElement)]
    )
    // Extra in `found`: an app that mounts this crashes. Draw it with `utils/svg`. Extra in the
    // list: it is converted, so delete it.
    expect(Object.fromEntries(found)).toEqual(Object.fromEntries(known))
  })

  it('names a font inline only through inlineFont, under any native export', () => {
    const found = [...underExports]
      .filter(([, uses]) => uses.includes(FONT_LIST_USE))
      .map(([file]) => relative(file))
    // Listed: the helper, and the values of CSS variables. Extra in `found`: use `inlineFont` from theme/inline-font, or a `font-*` class.
    expect(found.sort()).toEqual(manifest.fontLists)
  })
})

describe('readFacts', () => {
  const webOnly = (code: string) => readFacts('a.tsx', code).webOnly

  it.each([
    ['an element', 'const a = <div />', '<div>'],
    ['a portal import', "import { createPortal } from 'react-dom'", 'react-dom'],
    ['a portal require', "const p = require('react-dom')", 'react-dom'],
    ['a document call', "document.addEventListener('keydown', f)", 'document'],
    ['a DOM measurement', 'node.getBoundingClientRect()', 'getBoundingClientRect'],
    ['a font list', "const s = { fontFamily: 'Inter, sans-serif' }", 'css font list'],
    ['a CSS transition', "const s = { transition: 'opacity 1s' }", 'css transition'],
  ])('finds %s', (_name, code, use) => {
    expect(webOnly(code)).toEqual([use])
  })

  it('passes a list given to inlineFont for the web', () => {
    expect(webOnly("const f = inlineFont('mono', 'Menlo, monospace')")).toEqual([])
  })

  it('passes components, types and a typeof check', () => {
    expect(webOnly("const a = <Path d={d} />; const b = typeof document === 'undefined'")).toEqual(
      []
    )
    expect(readFacts('a.ts', "import type { A } from './a'").imports).toEqual([])
  })

  it('follows re-exports as well as imports', () => {
    expect(readFacts('a.ts', "export * from './a'; import { b } from './b'").imports).toEqual([
      './a',
      './b',
    ])
  })
})

it('resolves the native half of a split file', () => {
  const importer = path.join(src, 'utils/svg/index.ts')
  expect(path.basename(resolveNative(importer, './svg'))).toBe('svg.native.tsx')
})

it('gives every web svg element a native half', () => {
  const exported = (file: string) => {
    const code = fs.readFileSync(path.join(src, 'utils/svg', file), 'utf8')
    return [...code.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]).sort()
  }
  expect(exported('svg.tsx')).toContain('Path')
  expect(exported('svg.native.tsx')).toEqual(exported('svg.tsx'))
})
