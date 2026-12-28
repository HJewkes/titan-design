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

function keptInBar<T>(items: readonly T[], places: number, isPinned: (item: T) => boolean) {
  const kept = new Set<T>(items.filter(isPinned).slice(0, places))
  for (const item of items) {
    if (kept.size >= places) break
    kept.add(item)
  }
  return kept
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
  const kept = keptInBar(items, Math.max(0, capacity - 1), isPinned)
  return {
    inBar: items.filter((item) => kept.has(item)),
    inMore: items.filter((item) => !kept.has(item)),
  }
}

/**
 * Lays the overflow out as rows of the bar: at most the bar's own item count (capacity less
 * the More cell) per row, rows split evenly so seven at five-a-row is 4 + 3, never 5 + 2.
 * `columns` is the first row's length; later rows line up under it.
 */
export function overflowRows<T>(
  items: readonly T[],
  width: number,
  minItemWidth = BAR_MIN_ITEM_WIDTH
): { rows: T[][]; columns: number } {
  if (items.length === 0) return { rows: [], columns: 0 }
  const perRowMax = Math.max(1, barCapacity(width, minItemWidth) - 1)
  const rowCount = Math.ceil(items.length / perRowMax)
  const columns = Math.ceil(items.length / rowCount)
  const rows = Array.from({ length: rowCount }, (_, r) =>
    items.slice(r * columns, (r + 1) * columns)
  )
  return { rows, columns }
}
