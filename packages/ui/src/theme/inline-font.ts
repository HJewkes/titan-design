import { Platform } from 'react-native'

const WEB_FONTS = {
  sans: 'Inter, sans-serif',
  body: '"Nunito Sans", sans-serif',
  heading: '"Space Grotesk", sans-serif',
  mono: '"JetBrains Mono", monospace',
} as const

export type FontRole = keyof typeof WEB_FONTS

/** React Native takes one plain name: a list, or a quoted name, matches no font it has loaded. */
const NATIVE_FONTS: Record<FontRole, string> = {
  sans: 'Inter',
  body: 'Nunito Sans',
  heading: 'Space Grotesk',
  mono: 'JetBrains Mono',
}

/**
 * The `fontFamily` for an inline style or an svg label where a `font-*` class can't apply: a CSS
 * list on **web**, the one plain font name on **native**, as the classes give. `web` keeps a list
 * of a component's own there.
 */
export function inlineFont(role: FontRole, web: string = WEB_FONTS[role]): string {
  return Platform.OS === 'web' ? web : NATIVE_FONTS[role]
}
