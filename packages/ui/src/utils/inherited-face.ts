import { Platform } from 'react-native'

/**
 * The face of a text that may sit alone or inside another text.
 *
 * On the web it names none: alone it gets `global.css`'s default body face, and inside another
 * text it inherits that one's. A native app has no default, so there it names the body face.
 */
export const inheritedFace = Platform.OS === 'web' ? '' : 'font-body'
