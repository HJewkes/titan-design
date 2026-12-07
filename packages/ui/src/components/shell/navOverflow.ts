/** The narrowest a bottom-bar cell may get: six cells on a 360px phone. */
export const BAR_MIN_ITEM_WIDTH = 60

export interface NavOverflowSplit<T> {
  /** Items drawn in the bar, in their given order. */
  inBar: T[]
  /** Items behind More, in their given order. Empty when everything fits; never one item. */
  inMore: T[]
}

/** How many cells a bar `width` holds at `minItemWidth` each. */
export function barCapacity(width: number, minItemWidth = BAR_MIN_ITEM_WIDTH): number {
  return Math.max(0, Math.floor(width / minItemWidth))
}

/**
 * Splits nav `items` between the bar and More. All fit → no More. Otherwise the bar shows
 * capacity less one (the cell More takes), so More always holds at least two. A pinned item
 * keeps its bar place whatever its position; the free places go to the rest in order.
 */
export function splitNavOverflow<T>(
  items: readonly T[],
  width: number,
  isPinned: (item: T) => boolean = () => false,
  minItemWidth = BAR_MIN_ITEM_WIDTH
): NavOverflowSplit<T> {
  const capacity = barCapacity(width, minItemWidth)
  if (items.length <= capacity) return { inBar: [...items], inMore: [] }
  const places = Math.max(0, capacity - 1)
  const pinned = items.filter(isPinned).slice(0, places)
  let free = places - pinned.length
  const kept = new Set<T>(pinned)
  for (const item of items) {
    if (free === 0) break
    if (!kept.has(item)) {
      kept.add(item)
      free -= 1
    }
  }
  return {
    inBar: items.filter((item) => kept.has(item)),
    inMore: items.filter((item) => !kept.has(item)),
  }
}
