// The capture loop: every story x width x theme in one browser, at most 3 pages at once.
// Each frame is audited by checks.mjs; the summary and the exit code are pure over the entries.
/* global document, scrollX, scrollY */
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { auditPage, fontSizeDrift, themeGeometryShift } from './checks.mjs'
import { loadFontConfig } from './font-config.mjs'
import { runInteraction } from './interaction.mjs'
import { ratchetLines } from './ratchet.mjs'
import { withRules } from './rules.mjs'
import { loadSpacingConfig } from './spacing-scale.mjs'
import { mergeWidthRanges } from './sweep.mjs'
import { TEXT_SPACING_LOSS, textSpacingPass } from './text-spacing.mjs'

export const EXIT_CLEAN = 0
export const EXIT_BLOCKERS = 1
export const EXIT_RENDER_ERROR = 2
export const EXIT_UNEXPECTED = 70

export const MAX_SUMMARY_LINES = 30
const VIEWPORT_HEIGHT = 900
const SETTLE_MS = 600
const RETRY_PAUSE_MS = 2000
const TOUCH_TARGET_PX = 44
const POINTER_TARGET_PX = 24

export function loadChromium(uiDir) {
  return createRequire(`${uiDir}/x.js`)('@playwright/test').chromium
}

/** axe-core as page-injectable source. It is jest-axe's dependency, so it resolves from there. */
export function loadAxeSource(uiDir) {
  const fromUi = createRequire(`${uiDir}/x.js`)
  const fromJestAxe = createRequire(fromUi.resolve('jest-axe'))
  return readFileSync(fromJestAxe.resolve('axe-core/axe.min.js'), 'utf8')
}

/**
 * One job per story and width; a job walks its themes on one page so they can be compared. Only
 * the widest width's job drives interactions (interaction.mjs), in every theme, to bound its cost.
 * `--text-spacing` runs drive none: the pressed, hovered page would skew the spaced re-audit.
 */
export function planJobs({ stories, widths, themes, touch = false, textSpacing = false, outDir }) {
  const widest = Math.max(...widths)
  return stories.flatMap((story) =>
    widths.map((width) => ({
      story,
      width,
      themes,
      touch,
      textSpacing,
      interact: width === widest && !textSpacing,
      shotDir: join(outDir, story.id),
    }))
  )
}

/** What every frame's audit shares, read from the tree once per run. */
export function captureContext({ url, uiDir, scale }) {
  return {
    url,
    scale,
    axeSource: loadAxeSource(uiDir),
    spacingConfig: loadSpacingConfig(uiDir),
    fonts: loadFontConfig(uiDir),
  }
}

/** Returns dom.json frame entries in job order. `launch` replaces the browser in tests. */
export async function captureAll({
  url,
  uiDir,
  jobs,
  concurrency = 3,
  scale = 2,
  launch = () => loadChromium(uiDir).launch(),
}) {
  const ctx = captureContext({ url, uiDir, scale })
  const browser = await launch()
  const results = new Array(jobs.length)
  let next = 0
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++
      results[i] = await captureJob(browser, ctx, jobs[i])
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, worker))
  } finally {
    await browser.close()
  }
  const entries = results.flat()
  addFontSizeDrift(entries)
  return entries.map((e) => withRules(withoutProbeData(e)))
}

async function captureJob(browser, ctx, job) {
  const context = await browser.newContext({
    viewport: { width: job.width, height: VIEWPORT_HEIGHT },
    deviceScaleFactor: ctx.scale,
    reducedMotion: 'reduce',
    hasTouch: Boolean(job.touch),
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => msg.type() === 'error' && errors.push(`console: ${msg.text()}`))
  const entries = []
  const attempt = (theme) => () => {
    errors.length = 0
    return captureTheme(page, ctx, job, theme, errors)
  }
  try {
    for (const theme of job.themes) {
      entries.push(await withOneRetry(attempt(theme), () => page.waitForTimeout(RETRY_PAUSE_MS)))
    }
  } finally {
    await context.close()
  }
  addThemeShift(entries)
  return entries
}

// Geometry and text sizes only feed the theme and width comparisons; too large for dom.json.
function withoutProbeData(entry) {
  const kept = { ...entry }
  delete kept.geometry
  delete kept.texts
  return kept
}

/** One retry: a dev server under load sometimes drops the story index fetch mid-navigation. */
export async function withOneRetry(attempt, pause) {
  const first = await attempt()
  if (first.rendered) return first
  await pause()
  return attempt()
}

async function openStory(page, url, storyId, theme) {
  const globals = theme === 'light' ? '&globals=theme:light' : ''
  await page.goto(`${url}/iframe.html?id=${storyId}&viewMode=story${globals}`, {
    waitUntil: 'networkidle',
    timeout: 60_000,
  })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(SETTLE_MS)
  return readStoryError(page)
}

async function shoot(job, entry, take) {
  const shot = join(job.shotDir, `${entry.width}-${entry.theme}.png`)
  mkdirSync(job.shotDir, { recursive: true })
  await take(shot)
  return shot
}

function frameBase({ story, width, touch }, theme) {
  const minTarget = touch ? TOUCH_TARGET_PX : POINTER_TARGET_PX
  return {
    id: story.id,
    title: story.title,
    width,
    theme,
    touch: { on: Boolean(touch), minTarget },
  }
}

async function captureTheme(page, ctx, job, theme, errors) {
  const base = frameBase(job, theme)
  try {
    const storyError = await openStory(page, ctx.url, job.story.id, theme)
    if (storyError) {
      const entry = { ...base, ...failedRender(storyError.slice(0, 500), [storyError]) }
      entry.shot = await shoot(job, entry, (path) => page.screenshot({ path }))
      return entry
    }
    const story = { id: job.story.id, title: job.story.title }
    const runAudit = () => auditPage(page, { ...ctx, story, touch: Boolean(job.touch) })
    const audit = await runAudit()
    const rendered = !errors.some((e) => e.startsWith('pageerror'))
    const blockers = [...renderErrorBlockers(errors), ...audit.blockers]
    const failure = rendered ? {} : { error: errors[0].slice(0, 500) }
    const entry = { ...base, rendered, ...failure, shot: null, ...audit, blockers }
    entry.shot = await shoot(job, entry, (path) => screenshotContent(page, path))
    if (job.textSpacing) await addSpacedLosses(page, entry, runAudit, audit)
    if (job.interact && rendered) await addInteraction(page, entry)
    return entry
  } catch (err) {
    const detail = err.message.split('\n')[0]
    return { ...base, ...failedRender(detail, [detail]) }
  }
}

// Last on the frame: the injected stylesheet stays until the next theme navigates. A failure here
// is a warning on the frame, since its unspaced audit already succeeded.
async function addSpacedLosses(page, entry, audit, base) {
  const settle = () => page.waitForTimeout(SETTLE_MS)
  try {
    const losses = await textSpacingPass(page, { audit, baseBlockers: base.blockers, settle })
    entry.warnings.push(...losses)
  } catch (err) {
    entry.warnings.push({
      kind: TEXT_SPACING_LOSS,
      selector: '#storybook-root',
      lost: 'audit-error',
      detail: `spaced re-audit failed: ${err.message.split('\n')[0].slice(0, 300)}`,
    })
  }
}

// Runs after the shot, since it leaves the page hovered, pressed and with transitions frozen. A
// driver failure is recorded on the frame and never fails it.
async function addInteraction(page, entry) {
  try {
    const { findings, targets, ms } = await runInteraction(page)
    entry.warnings.push(...findings)
    entry.metrics = { ...entry.metrics, interaction: { targets, ms } }
  } catch (err) {
    const error = err.message.split('\n')[0].slice(0, 300)
    entry.metrics = { ...entry.metrics, interaction: { error } }
  }
}

const renderErrorBlockers = (details) =>
  details.map((detail) => ({
    kind: 'render-error',
    selector: '#storybook-root',
    detail: detail.replace(/\s+/g, ' ').slice(0, 300),
  }))

const failedRender = (error, details) => ({
  rendered: false,
  error,
  shot: null,
  blockers: renderErrorBlockers(details),
  contrast_token: [],
  warnings: [],
  metrics: {},
  axe: { violations: [] },
  geometry: [],
  texts: [],
})

async function readStoryError(page) {
  return page.evaluate(() => {
    if (document.body.classList.contains('sb-show-errordisplay')) {
      const message = document.querySelector('#error-message')?.textContent || 'unknown'
      return `storybook error: ${message.trim()}`
    }
    const root = document.querySelector('#storybook-root')
    return root && root.children.length === 0 ? 'storybook error: story root is empty' : null
  })
}

// Shoots the union of every rendered box in the story root, not the empty viewport.
async function screenshotContent(page, path) {
  const clip = await page.evaluate(() => {
    const root = document.querySelector('#storybook-root')
    const rects = [root, ...root.querySelectorAll('*')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
    const docW = document.documentElement.scrollWidth
    const docH = document.documentElement.scrollHeight
    const pad = 8
    const left = Math.max(0, Math.min(...rects.map((r) => r.left + scrollX)) - pad)
    const top = Math.max(0, Math.min(...rects.map((r) => r.top + scrollY)) - pad)
    const right = Math.min(docW, Math.max(...rects.map((r) => r.right + scrollX)) + pad)
    const bottom = Math.min(docH, Math.max(...rects.map((r) => r.bottom + scrollY)) + pad)
    return { x: left, y: top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) }
  })
  await page.screenshot({ path, clip, fullPage: true, animations: 'disabled', caret: 'hide' })
}

function addThemeShift(entries) {
  const [first, ...rest] = entries
  for (const entry of rest) {
    if (!first?.rendered || !entry.rendered) continue
    entry.warnings.push(...themeGeometryShift(first.geometry, entry.geometry, first.theme))
  }
}

/**
 * Compares each story's text sizes across widths, on the first theme's frames, and puts each
 * drift once on the frame of the first width that differs. Frames that failed to render sit out.
 */
export function addFontSizeDrift(entries) {
  const byStory = new Map()
  for (const e of entries) {
    if (!e.rendered || e.theme !== entries.find((x) => x.id === e.id).theme) continue
    if (!byStory.has(e.id)) byStory.set(e.id, [])
    byStory.get(e.id).push(e)
  }
  for (const frames of byStory.values()) {
    for (const { width, ...finding } of fontSizeDrift(frames))
      frames.find((f) => f.width === width).warnings.push(finding)
  }
}

// Groups findings that repeat across frames, keeping every width and theme each appears at.
function groupFindings(entries, findingsOf) {
  const groups = new Map()
  for (const e of entries) {
    for (const f of findingsOf(e)) {
      const key = [e.id, f.kind, f.selector, f.detail].join('\u0000')
      if (!groups.has(key)) groups.set(key, { id: e.id, ...f, at: new Set() })
      groups.get(key).at.add(`${e.width}-${e.theme}`)
    }
  }
  return [...groups.values()]
}

function findingLine(label, g, where) {
  const detail = g.detail.replace(/\s+/g, ' ').slice(0, 160)
  return `${label} ${g.kind} ${g.id} [${where}] ${g.selector} :: ${detail}`
}

const blockerRank = (g) => (g.kind === 'render-error' ? 0 : g.ratchet === 'new' ? 1 : 3)
const textSpacingLosses = (e) => e.warnings.filter((w) => w.kind === TEXT_SPACING_LOSS)

/**
 * One line per distinct blocker, listing every width and theme it appears at. `--text-spacing`
 * losses are warnings, but they are what that mode is run for, so they rank after render errors
 * and ratchet failures and before every other blocker.
 */
function findingLines(entries, sweep = false) {
  const audited = entries.map((e) => e.width)
  const where = (g) => (sweep ? sweptWhere(g.at, audited) : [...g.at].join(' '))
  const blockers = groupFindings(entries, (e) => e.blockers)
  const ranked = [
    ...blockers.map((g) => ({ g, label: 'BLOCKER', rank: blockerRank(g) })),
    ...groupFindings(entries, textSpacingLosses).map((g) => ({ g, label: 'WARN', rank: 2 })),
  ].sort((a, b) => a.rank - b.rank)
  return {
    distinct: blockers.length,
    lines: ranked.map((r) => findingLine(r.label, r.g, where(r.g))),
  }
}

// `320-400 dark light` when every theme shares its widths, else `320-400 dark; 1200 light`.
function sweptWhere(at, audited) {
  const widths = new Map()
  for (const [width, theme] of [...at].map((f) => f.split('-'))) {
    if (!widths.has(theme)) widths.set(theme, [])
    widths.get(theme).push(Number(width))
  }
  const ranges = [...widths].map(([theme, w]) => [theme, mergeWidthRanges(w, audited)])
  if (new Set(ranges.map(([, r]) => r)).size === 1) {
    return `${ranges[0][1]} ${[...widths.keys()].join(' ')}`
  }
  return ranges.map(([theme, r]) => `${r} ${theme}`).join('; ')
}

const total = (entries, count) => entries.reduce((n, e) => n + count(e), 0)

function countsLine(entries, distinct) {
  const blockers = total(entries, (e) => e.blockers.length)
  const tokenContrast = total(entries, (e) => e.contrast_token?.length ?? 0)
  const warnings = total(entries, (e) => e.warnings.length)
  const failed = entries.filter((e) => !e.rendered).length
  const shots = entries.filter((e) => e.shot).length
  return (
    `${entries.length} frames audited, ${shots} shot, ${blockers} blockers (${distinct} distinct), ` +
    `${tokenContrast} contrast_token, ${warnings} warnings, ${failed} failed renders`
  )
}

/**
 * At most `maxLines` lines: grouped findings (render errors, ratchet failures, text-spacing
 * losses, other blockers), an overflow
 * pointer if any, the ratchet line per ratcheted kind when `ratchet` is given, then the counts.
 */
export function summarise(entries, maxLines = MAX_SUMMARY_LINES, ratchet = [], sweep = false) {
  const found = findingLines(entries, sweep)
  const tail = [...ratchetLines(ratchet), countsLine(entries, found.distinct)]
  const room = maxLines - 1 - tail.length
  const lines = found.lines.slice(0, room)
  if (found.lines.length > room) {
    lines.push(`... ${found.lines.length - room} more findings in dom.json`)
  }
  lines.push(...tail)
  return lines.join('\n')
}

/** 2 when any frame failed to render, 1 when blockers remain, 0 when clean (warnings allowed). */
export function exitCodeFor(entries) {
  if (entries.some((e) => !e.rendered)) return EXIT_RENDER_ERROR
  if (entries.some((e) => e.blockers.length > 0)) return EXIT_BLOCKERS
  return EXIT_CLEAN
}

/** The code an error carries (a refusal or a start failure); 70 for an unexpected one, never 0. */
export function exitCodeForError(err) {
  return Number.isInteger(err?.exitCode) && err.exitCode > 0 ? err.exitCode : EXIT_UNEXPECTED
}
