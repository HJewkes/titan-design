import { test, expect, type Locator, type Page } from '@playwright/test'

// Playwright hides scrollbars in headless Chromium, which hid a clipped last row. Launch options
// apply to a whole worker, so the visible-scrollbar tests have a file of their own.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

const PLAYGROUND = 'components-organisms-dependencymatrix-interactions--playground'

async function openPlayground(page: Page, fixture: string) {
  await page.goto(`/iframe.html?id=${PLAYGROUND}&viewMode=story&args=fixture:${fixture}`)
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('grid')).toBeVisible()
  const barHeight = await page
    .getByTestId('matrix-scroll-x')
    .evaluate((element: HTMLElement) => element.offsetHeight - element.clientHeight)
  expect(barHeight, 'the horizontal scrollbar takes space').toBeGreaterThan(0)
}

const ALL_CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']

/** Corners of the cell a pointer can reach; a clipped or covered corner hits something else. */
function hittableCorners(cell: Locator) {
  return cell.evaluate((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect()
    const corners = { topLeft: [left, top], topRight: [right, top] }
    const lower = { bottomLeft: [left, bottom], bottomRight: [right, bottom] }
    const inset = (value: number, start: number) => value + (value === start ? 1.5 : -1.5)
    return Object.entries({ ...corners, ...lower })
      .filter(([, [x, y]]) => {
        const hit = document.elementFromPoint(inset(x, left), inset(y, top))
        return hit !== null && element.contains(hit)
      })
      .map(([name]) => name)
  })
}

for (const fixture of ['Default', 'Very large']) {
  test(`${fixture}: Control+End shows the whole last cell beside visible scrollbars`, async ({
    page,
  }) => {
    await openPlayground(page, fixture)
    await page.getByRole('button', { name: 'Before the grid' }).focus()
    await page.keyboard.press('Tab')

    await page.keyboard.press('Control+End')

    const lastIndex = await page.getByRole('grid').getAttribute('aria-rowcount')
    const focused = page.locator(':focus')
    await expect(focused).toHaveAttribute('aria-rowindex', String(lastIndex))
    await expect(focused).toHaveAttribute('aria-colindex', String(lastIndex))
    await expect.poll(() => hittableCorners(focused)).toEqual(ALL_CORNERS)
  })

  // No focus here: focusing a clipped cell makes the browser scroll the outer pane, hiding the clip.
  test(`${fixture}: scrolling both panes to the end shows the whole last cell`, async ({
    page,
  }) => {
    await openPlayground(page, fixture)
    const lastIndex = await page.getByRole('grid').getAttribute('aria-rowcount')

    // Each pane moves on its own axis only, as a user's scroll does.
    await page.getByTestId('matrix-scroll-y').evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await page.getByTestId('matrix-scroll-x').evaluate((element) => {
      element.scrollLeft = element.scrollWidth
    })

    const last = page.locator(
      `[role="gridcell"][aria-rowindex="${lastIndex}"][aria-colindex="${lastIndex}"]`
    )
    await expect.poll(() => hittableCorners(last)).toEqual(ALL_CORNERS)
  })
}

test('Page Down moves by the rows that fit above the scrollbar', async ({ page }) => {
  await openPlayground(page, 'Default')
  await page.getByRole('button', { name: 'Before the grid' }).focus()
  await page.keyboard.press('Tab')

  await page.keyboard.press('PageDown')

  // 320 px less the 96 px header and a 15 px scrollbar fits ten whole 20 px rows; without it, eleven.
  await expect(page.locator(':focus')).toHaveAttribute('aria-rowindex', '12')
})
