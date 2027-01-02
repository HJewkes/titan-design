import { Platform } from 'react-native'
import { darkThemeCSSVars } from './config'
import { inlineFont, type FontRole } from './inline-font'

const roles: FontRole[] = ['sans', 'body', 'heading', 'mono']

describe('inlineFont', () => {
  afterEach(() => vi.restoreAllMocks())

  it('gives the web the same CSS list the styles held before', () => {
    expect(roles.map((role) => inlineFont(role))).toEqual([
      'Inter, sans-serif',
      '"Nunito Sans", sans-serif',
      '"Space Grotesk", sans-serif',
      '"JetBrains Mono", monospace',
    ])
    expect(inlineFont('mono', 'monospace')).toBe('monospace')
  })

  it.each(roles)('gives native the one plain name of the %s theme variable', (role) => {
    vi.spyOn(Platform, 'OS', 'get').mockReturnValue('ios')
    const [name] = darkThemeCSSVars[`--font-family-${role}`].split(',')
    expect(inlineFont(role)).toBe(name.replace(/'/g, ''))
    expect(inlineFont(role, 'monospace')).toBe(inlineFont(role))
  })
})
