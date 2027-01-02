import { test, expect, type Page } from '@playwright/test'
import { domChecks, SMALL_TEXT_RANGE } from '../../scripts/audit-stories/checks.mjs'
import { loadFixture } from './load-fixture'

type Finding = { kind: string; selector: string; detail: string }

test.beforeEach(async ({ page }) => {
  await loadFixture(page, 'clipped-scroller.html')
})

async function clippedText(page: Page, id: string) {
  const args = { touch: false, spacingVars: [], smallText: SMALL_TEXT_RANGE }
  const { blockers } = (await page.evaluate(domChecks, args)) as { blockers: Finding[] }
  return blockers
    .filter((f) => f.kind === 'clipped-text' && f.selector.startsWith(`[data-testid="${id}"]`))
    .map((f) => f.detail.split('"')[1])
}

for (const id of ['scroller', 'scroller-both']) {
  test(`text scrolled out of the ${id} box is not clipped-text`, async ({ page }) => {
    expect(await clippedText(page, id)).toEqual([])
  })
}

const positives: [string, string, string[]][] = [
  ['hidden-x', 'a hidden box that cuts on x', ['Seventh item']],
  ['hidden-in-scroller', 'a hidden box inside a scroller', ['Eighth item']],
  ['cut-below', 'text cut below a horizontal scroller', ['Eleventh item']],
]

for (const [id, name, texts] of positives) {
  test(`${name} still reports clipped-text`, async ({ page }) => {
    expect(await clippedText(page, id)).toEqual(texts)
  })
}
