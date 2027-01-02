import { createRequire } from 'node:module'
import path from 'node:path'
import { uiRoot } from '../test/tailwind-compile'
import { darkThemeCSSVars } from './config'

const require = createRequire(path.join(uiRoot, 'package.json'))
const ROLES = ['sans', 'body', 'heading', 'mono'] as const
const utilities = ROLES.map((role) => `font-${role}`)

// The config reads the platform once, as it loads, so each platform needs a fresh load.
async function compileFor(platform: string | undefined): Promise<string> {
  vi.stubEnv('NATIVEWIND_OS', platform)
  for (const file of Object.keys(require.cache)) {
    if (/tailwind\.config\.js$|[\\/]nativewind[\\/]/.test(file)) delete require.cache[file]
  }
  const entry = require.resolve('tailwindcss')
  const postcss = createRequire(entry)('postcss')
  const config = {
    ...require('./tailwind.config.js'),
    content: [{ raw: utilities.join(' '), extension: 'html' }],
  }
  const plugin = require(entry)(config)
  return (await postcss([plugin]).process('@tailwind utilities;', { from: undefined })).css
}

/** The font each class gives a React Native `Text`, through NativeWind's own compiler. */
function nativeFont(css: string, className: string): unknown {
  const interop = createRequire(require.resolve('nativewind'))
  const { cssToReactNativeRuntime } = interop('react-native-css-interop/css-to-rn')
  const [[declared]] = cssToReactNativeRuntime(css).rules[className].n[0].d
  return declared.fontFamily
}

const fontVariable = (role: (typeof ROLES)[number]) => darkThemeCSSVars[`--font-family-${role}`]

describe('font classes', () => {
  afterEach(() => vi.unstubAllEnvs())

  it.each(['ios', 'android'])('give %s the one plain name in the theme variable', async (os) => {
    const css = await compileFor(os)
    for (const role of ROLES) {
      const [name] = fontVariable(role).split(',')
      expect(nativeFont(css, `font-${role}`)).toBe(name.replace(/'/g, ''))
    }
  })

  it.each([undefined, '', 'web'])(
    'keep the variable and its fallbacks when the platform is %j',
    async (os) => {
      const css = await compileFor(os)
      const families = [...css.matchAll(/font-family: (.+?);?\n/g)].map((match) => match[1])
      expect(families.sort()).toEqual([
        'var(--font-family-body), sans-serif',
        'var(--font-family-heading), sans-serif',
        'var(--font-family-mono), monospace',
        'var(--font-family-sans), -apple-system, BlinkMacSystemFont, sans-serif',
      ])
    }
  )
})
