import { describe, it, expect } from 'vitest'
import { barCapacity, overflowRows, splitNavOverflow } from './navOverflow'

const keys = (count: number) => Array.from({ length: count }, (_, i) => `k${i}`)
const lengths = (rows: string[][]) => rows.map((row) => row.length)

describe('splitNavOverflow', () => {
  // Mutations caught: `<=` → `<` (six at 390 grows a More), `capacity - 1` → `capacity`
  // (seven puts six in the bar and one in More).
  it.each([
    [1, 1, 0],
    [2, 2, 0],
    [5, 5, 0],
    [6, 6, 0],
    [7, 5, 2],
    [8, 5, 3],
    [9, 5, 4],
    [12, 5, 7],
  ])('at 390px puts %i items as %i in the bar and %i behind More', (count, inBar, inMore) => {
    const split = splitNavOverflow(keys(count), 390)
    expect(split.inBar).toHaveLength(inBar)
    expect(split.inMore).toHaveLength(inMore)
  })

  // Mutation caught: a minimum item width other than 60 moves every boundary.
  it.each([
    [320, 4],
    [359, 4],
    [360, 5],
    [390, 5],
    [500, 7],
  ])('at %ipx keeps %i of nine items in the bar', (width, inBar) => {
    expect(splitNavOverflow(keys(9), width).inBar).toHaveLength(inBar)
  })

  it('shows every item and no More once the width holds them all', () => {
    expect(splitNavOverflow(keys(9), 599).inMore).toEqual([])
  })

  // Mutation caught: dropping the cell More takes leaves a lone item behind it.
  it('never leaves a single item behind More at any width or count', () => {
    for (let width = 120; width <= 700; width += 10) {
      for (let count = 1; count <= 14; count += 1) {
        expect(splitNavOverflow(keys(count), width).inMore).not.toHaveLength(1)
      }
    }
  })

  it('keeps nav order on both sides of the split', () => {
    const split = splitNavOverflow(keys(8), 390)
    expect(split.inBar).toEqual(['k0', 'k1', 'k2', 'k3', 'k4'])
    expect(split.inMore).toEqual(['k5', 'k6', 'k7'])
  })

  // Mutation caught: ignoring `isPinned` sends the last item to More.
  it('keeps a pinned item in the bar whatever its position, in nav order', () => {
    const split = splitNavOverflow(keys(9), 390, (key) => key === 'k8')
    expect(split.inBar).toEqual(['k0', 'k1', 'k2', 'k3', 'k8'])
    expect(split.inMore).toEqual(['k4', 'k5', 'k6', 'k7'])
  })
})

describe('barCapacity', () => {
  it('counts whole 60px cells', () => {
    expect(barCapacity(360)).toBe(6)
    expect(barCapacity(359)).toBe(5)
  })
})

describe('overflowRows', () => {
  // Mutation caught: filling rows greedily gives 5 + 2 for seven and 5 + 1 for six.
  it.each([
    [2, [2]],
    [4, [4]],
    [5, [5]],
    [6, [3, 3]],
    [7, [4, 3]],
    [8, [4, 4]],
    [11, [4, 4, 3]],
  ])('at 390px lays %i items out as rows of %j', (count, rows) => {
    expect(lengths(overflowRows(keys(count), 390).rows)).toEqual(rows)
  })

  it('holds at most four a row at 320px, where the bar keeps four', () => {
    expect(lengths(overflowRows(keys(5), 320).rows)).toEqual([3, 2])
  })

  it('reports the first row as the column count, so a short last row lines up under it', () => {
    expect(overflowRows(keys(7), 390).columns).toBe(4)
  })
})
