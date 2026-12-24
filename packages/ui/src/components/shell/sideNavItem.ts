import type { ReactNode } from 'react'

export interface SideNavItem {
  /** Stable category key — matches `activeKey` / `liveKey`. */
  key: string
  /** Micro-label shown under the glyph. */
  label: string
  /** The glyph node (rendered ~20px via `currentColor`). */
  icon: ReactNode
  /** Keeps the item in the phone bottom bar whatever its position, when the rest overflow to More. */
  pinned?: boolean
}
