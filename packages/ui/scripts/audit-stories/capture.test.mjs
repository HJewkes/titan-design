// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { USAGE, UsageError, parseOptions, resolveOutDir } from '../audit-stories.mjs'
import {
  EXIT_BLOCKERS,
  EXIT_CLEAN,
  EXIT_RENDER_ERROR,
  EXIT_UNEXPECTED,
  MAX_SUMMARY_LINES,
  addFontSizeDrift,
  captureContext,
  exitCodeFor,
  exitCodeForError,
  loadAxeSource,
  planJobs,
  summarise,
  withOneRetry,
} from './capture.mjs'
import { StorybookError } from './storybook.mjs'
import { EXIT_NO_TARGETS, TargetError } from './targets.mjs'

const uiDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const blocker = (kind, selector, detail = 'by 12px') => ({ kind, selector, detail })
const frame = (overrides = {}) => ({
  id: 'components-molecules-button--default',
  width: 360,
  theme: 'dark',
  rendered: true,
  shot: '360-dark.png',
  blockers: [],
  contrast_token: [],
  warnings: [],
  ...overrides,
})
const thrown = (fn) => {
  try {
    fn()
  } catch (error) {
    return error
  }
  return null
}

describe('summarise grouping', () => {
  it('prints one line for a blocker repeated across widths and themes, listing each frame', () => {
    const overflow = blocker('page-overflow', 'html')
    const lines = summarise([
      frame({ blockers: [overflow] }),
      frame({ theme: 'light', blockers: [overflow] }),
      frame({ width: 768, blockers: [overflow] }),
    ]).split('\n')
    expect(lines).toHaveLength(2)
    expect(lines[0]).toBe(
      'BLOCKER page-overflow components-molecules-button--default [360-dark 360-light 768-dark] html :: by 12px'
    )
    expect(lines[1]).toContain('3 blockers (1 distinct)')
  })

  it('keeps blockers apart when the story, kind, selector or detail differs', () => {
    const lines = summarise([
      frame({ blockers: [blocker('clipped-text', '.a'), blocker('clipped-text', '.b')] }),
      frame({ blockers: [blocker('hit-target', '.a'), blocker('clipped-text', '.a', 'by 3px')] }),
      frame({ id: 'other--default', blockers: [blocker('clipped-text', '.a')] }),
    ]).split('\n')
    expect(lines.filter((l) => l.startsWith('BLOCKER'))).toHaveLength(5)
  })

  it('lists render errors before every other blocker', () => {
    const lines = summarise([
      frame({ blockers: [blocker('clipped-text', '.a')] }),
      frame({
        width: 768,
        rendered: false,
        blockers: [blocker('render-error', '#storybook-root')],
      }),
    ]).split('\n')
    expect(lines[0]).toMatch(/^BLOCKER render-error /)
    expect(lines[1]).toMatch(/^BLOCKER clipped-text /)
  })

  it('ends with the frame, shot, blocker, contrast, warning and failed-render counts', () => {
    const lines = summarise([
      frame({ warnings: [{}, {}], contrast_token: [{}] }),
      frame({
        rendered: false,
        shot: null,
        blockers: [blocker('render-error', '#storybook-root')],
      }),
    ]).split('\n')
    expect(lines.at(-1)).toBe(
      '2 frames audited, 1 shot, 1 blockers (1 distinct), 1 contrast_token, 2 warnings, 1 failed renders'
    )
  })
})

describe('summarise under --sweep', () => {
  it('prints one BLOCKER line whose widths merge neighbouring audited widths into ranges', () => {
    const overflow = blocker('page-overflow', 'html')
    const widths = [320, 360, 400, 440, 1199, 1200]
    const entries = widths.map((width) =>
      frame({ width, blockers: [320, 360, 400, 1200].includes(width) ? [overflow] : [] })
    )
    const lines = summarise(entries, 30, [], true).split('\n')
    expect(lines.filter((l) => l.startsWith('BLOCKER'))).toEqual([
      'BLOCKER page-overflow components-molecules-button--default [320-400,1200 dark] html :: by 12px',
    ])
  })

  const sweptLine = (widthsByTheme) => {
    const overflow = blocker('page-overflow', 'html')
    const entries = [320, 360, 400, 440, 1200].flatMap((width) =>
      Object.entries(widthsByTheme).map(([theme, widths]) =>
        frame({ width, theme, blockers: widths.includes(width) ? [overflow] : [] })
      )
    )
    return summarise(entries, 30, [], true).split('\n')[0]
  }

  it('prints each theme with its own width ranges when the themes differ', () => {
    const line = sweptLine({ dark: [320, 360, 400], light: [1200] })

    expect(line).toBe(
      'BLOCKER page-overflow components-molecules-button--default [320-400 dark; 1200 light] html :: by 12px'
    )
  })

  it('prints the ranges once when every theme shares them', () => {
    const line = sweptLine({ dark: [320, 360, 1200], light: [320, 360, 1200] })

    expect(line).toBe(
      'BLOCKER page-overflow components-molecules-button--default [320-360,1200 dark light] html :: by 12px'
    )
  })
})

describe('summarise line cap', () => {
  const many = (count) => [
    frame({ blockers: Array.from({ length: count }, (_, i) => blocker('clipped-text', `.n${i}`)) }),
  ]

  it('never prints more than 30 lines, and says how many blockers it left out', () => {
    const lines = summarise(many(100)).split('\n')
    expect(MAX_SUMMARY_LINES).toBe(30)
    expect(lines).toHaveLength(30)
    expect(lines[28]).toBe('... 72 more findings in dom.json')
    expect(lines[29]).toMatch(/^1 frames audited, .* 100 blockers \(100 distinct\)/)
  })

  it('prints every blocker when they fit, with no overflow line', () => {
    const lines = summarise(many(28)).split('\n')
    expect(lines).toHaveLength(29)
    expect(lines.some((l) => l.startsWith('...'))).toBe(false)
  })

  it('leaves the command one line for the dom.json path', () => {
    expect(summarise(many(100), MAX_SUMMARY_LINES - 1).split('\n')).toHaveLength(29)
  })

  it('keeps a ratchet failure and the ratchet line inside 30 lines among 100 blockers', () => {
    const ratcheted = { ...blocker('text-floor', 'span.tiny', '8px text'), ratchet: 'new' }
    const entries = [...many(100), frame({ id: 'other--default', blockers: [ratcheted] })]
    const report = [
      {
        kind: 'text-floor',
        added: ['other--default span.tiny'],
        baselined: 0,
        stale: [],
        unbaselinedFrames: 0,
      },
    ]

    const lines = summarise(entries, MAX_SUMMARY_LINES, report).split('\n')

    expect(lines).toHaveLength(30)
    expect(lines[0]).toMatch(/^BLOCKER text-floor other--default /)
    expect(lines[28]).toMatch(/^ratchet text-floor: 1 new \(fail\)/)
    expect(lines[29]).toMatch(/^2 frames audited/)
  })
})

describe('exit codes', () => {
  const blockedFrame = frame({ blockers: [blocker('hit-target', '.a')] })

  it('is 0 when every frame rendered without blockers, warnings allowed', () => {
    expect(exitCodeFor([frame({ warnings: [{}], contrast_token: [{}] })])).toBe(0)
  })

  it('is 1 when a blocker remains', () => {
    expect(exitCodeFor([frame(), frame({ blockers: [blocker('hit-target', '.a')] })])).toBe(1)
  })

  it('is 2 when a frame failed to render, even beside ordinary blockers', () => {
    const failed = frame({
      rendered: false,
      blockers: [blocker('render-error', '#storybook-root')],
    })
    expect(exitCodeFor([frame({ blockers: [blocker('hit-target', '.a')] }), failed])).toBe(2)
  })

  it('maps a targeting refusal to 64 and a diff that touches no story to EXIT_NO_TARGETS', () => {
    expect(exitCodeForError(new TargetError('refused'))).toBe(64)
    expect(exitCodeForError(new TargetError('nothing touched', EXIT_NO_TARGETS))).toBe(3)
  })

  it('maps a Storybook start failure and a usage error to 64', () => {
    expect(exitCodeForError(new StorybookError('no port'))).toBe(64)
    expect(exitCodeForError(new UsageError('bad flag'))).toBe(64)
  })

  it('is 70 for an unexpected error, apart from the code for blockers', () => {
    expect(exitCodeForError(new Error('boom'))).toBe(70)
    expect(exitCodeForError(new TypeError('boom'))).not.toBe(exitCodeFor([blockedFrame]))
  })

  it('never maps an unexpected error to 0', () => {
    expect(exitCodeForError(Object.assign(new Error('boom'), { exitCode: 0 }))).toBe(70)
    expect(exitCodeForError(undefined)).toBe(70)
  })

  it('names every exit code in the usage text', () => {
    for (const code of [
      EXIT_CLEAN,
      EXIT_BLOCKERS,
      EXIT_RENDER_ERROR,
      EXIT_NO_TARGETS,
      64,
      EXIT_UNEXPECTED,
      130,
    ])
      expect(USAGE).toMatch(new RegExp(`\\b${code} `))
  })
})

describe('font-size drift across widths', () => {
  const text = (path, size, words = 'Total') => [path, `.t${path}`, words, size]
  const at = (width, texts, overrides = {}) => frame({ width, texts, warnings: [], ...overrides })
  const drifts = (entries) =>
    entries.flatMap((e) => e.warnings.map((w) => ({ width: e.width, theme: e.theme, ...w })))

  it('reports a size change between two widths once, at the outermost path', () => {
    const entries = [
      at(360, [text('0', 14), text('0.1', 12, 'kg')]),
      at(360, [text('0', 14), text('0.1', 12, 'kg')], { theme: 'light' }),
      at(1280, [text('0', 16), text('0.1', 14, 'kg')]),
      at(1280, [text('0', 16), text('0.1', 14, 'kg')], { theme: 'light' }),
    ]
    addFontSizeDrift(entries)
    expect(drifts(entries)).toEqual([
      {
        width: 1280,
        theme: 'dark',
        kind: 'font-size-drift',
        selector: '.t0',
        detail: '"Total" is 14px at 360, 16px at 1280',
      },
    ])
  })

  it('names every width once, on the first width that differs', () => {
    const entries = [at(360, [text('0', 14)]), at(768, [text('0', 16)]), at(1280, [text('0', 16)])]
    addFontSizeDrift(entries)
    expect(drifts(entries)).toEqual([
      expect.objectContaining({
        width: 768,
        detail: '"Total" is 14px at 360, 16px at 768, 16px at 1280',
      }),
    ])
  })

  it('does not match text whose element path changes between widths', () => {
    const entries = [at(360, [text('0.0', 14)]), at(1280, [text('1.0', 16)])]
    addFontSizeDrift(entries)
    expect(drifts(entries)).toEqual([])
  })

  it('does not match a different text at the same path', () => {
    const entries = [at(360, [text('0', 14, 'Total')]), at(1280, [text('0', 16, 'Sum')])]
    addFontSizeDrift(entries)
    expect(drifts(entries)).toEqual([])
  })

  it('keeps stories apart and skips frames that failed to render', () => {
    const entries = [
      at(360, [text('0', 14)]),
      at(1280, [text('0', 14)], { id: 'other--default' }),
      at(1280, [text('0', 16)], { rendered: false }),
    ]
    addFontSizeDrift(entries)
    expect(drifts(entries)).toEqual([])
  })
})

describe('the retry on a failed render', () => {
  const attempts = (...results) => {
    const calls = { attempts: 0, pauses: 0 }
    const attempt = async () => results[calls.attempts++]
    const pause = async () => void calls.pauses++
    return { calls, attempt, pause }
  }

  it('returns the first render without retrying when it succeeded', async () => {
    const { calls, attempt, pause } = attempts({ rendered: true, n: 1 })
    expect(await withOneRetry(attempt, pause)).toEqual({ rendered: true, n: 1 })
    expect(calls).toEqual({ attempts: 1, pauses: 0 })
  })

  it('retries a failed render once, after a pause, and keeps the second result', async () => {
    const { calls, attempt, pause } = attempts({ rendered: false }, { rendered: true, n: 2 })
    expect(await withOneRetry(attempt, pause)).toEqual({ rendered: true, n: 2 })
    expect(calls).toEqual({ attempts: 2, pauses: 1 })
  })

  it('reports the failure when the retry fails too, without a third attempt', async () => {
    const { calls, attempt, pause } = attempts({ rendered: false, n: 1 }, { rendered: false, n: 2 })
    expect(await withOneRetry(attempt, pause)).toEqual({ rendered: false, n: 2 })
    expect(calls.attempts).toBe(2)
  })
})

describe('defaults and options', () => {
  it('audits 360, 768 and 1280 in dark and light against origin/main', () => {
    expect(parseOptions([])).toMatchObject({
      base: 'origin/main',
      widths: [360, 768, 1280],
      themes: ['dark', 'light'],
      touch: false,
      stories: [],
    })
  })

  it('adds the 320 width and 44px targets only with --touch', () => {
    const options = parseOptions(['--touch'])
    expect(options.widths).toEqual([320, 360, 768, 1280])
    const story = { id: 'a--default', title: 'A/Default' }
    const [job] = planJobs({ ...options, stories: [story], outDir: '/out' })
    expect(job).toEqual({
      story,
      width: 320,
      themes: ['dark', 'light'],
      touch: true,
      textSpacing: false,
      interact: false,
      shotDir: join('/out', 'a--default'),
    })
  })

  it('drives interactions only on the widest width, whatever order the widths come in', () => {
    const stories = [{ id: 'a--default' }]
    const jobs = planJobs({
      ...parseOptions(['--widths', '1280,360,768']),
      stories,
      outDir: '/out',
    })
    expect(jobs.filter((j) => j.interact).map((j) => j.width)).toEqual([1280])
  })

  it('drives no interactions in a text-spacing run, so the spaced re-audit sees a page at rest', () => {
    const stories = [{ id: 'a--default' }]
    const jobs = planJobs({ ...parseOptions(['--text-spacing']), stories, outDir: '/out' })
    expect(jobs.map((j) => [j.width, j.textSpacing, j.interact])).toEqual([
      [360, true, false],
      [1280, true, false],
    ])
  })

  it('plans one job per story and width', () => {
    const stories = [{ id: 'a--default' }, { id: 'b--default' }]
    const jobs = planJobs({ ...parseOptions([]), stories, outDir: '/out' })
    expect(jobs.map((j) => `${j.story.id}@${j.width}`)).toEqual([
      'a--default@360',
      'a--default@768',
      'a--default@1280',
      'b--default@360',
      'b--default@768',
      'b--default@1280',
    ])
  })

  it('reads story ids, widths and themes as comma lists', () => {
    const options = parseOptions(['--stories', 'a--x,b--y', '--widths', '400', '--themes', 'light'])
    expect(options).toMatchObject({ stories: ['a--x', 'b--y'], widths: [400], themes: ['light'] })
  })

  it.each([
    [['--nope']],
    [['stray']],
    [['--stories']],
    [['--stories', '--all']],
    [['--widths', '12,abc']],
    [['--themes', 'sepia']],
  ])('refuses %j with a usage error', (argv) => {
    const error = thrown(() => parseOptions(argv))
    expect(error).toBeInstanceOf(UsageError)
    expect(exitCodeForError(error)).toBe(64)
  })
})

describe('the output directory', () => {
  const where = { tmpDir: '/nonexistent-tmp', sha: 'abc1234', repoRoot: '/repo', cwd: '/repo' }

  it('defaults to the first run directory under TMPDIR, keyed by commit', () => {
    expect(resolveOutDir(where)).toBe('/nonexistent-tmp/titan-audit-stories/abc1234/run-1')
  })

  it('refuses when TMPDIR is unset and no --out is given', () => {
    expect(thrown(() => resolveOutDir({ ...where, tmpDir: undefined }))).toBeInstanceOf(UsageError)
  })

  it.each(['shots', '/repo', '/repo/packages/ui/out'])(
    'refuses --out %s inside the repo',
    (out) => {
      expect(thrown(() => resolveOutDir({ ...where, out }))).toBeInstanceOf(UsageError)
    }
  )

  it('accepts an --out outside the repo, including a sibling that shares its prefix', () => {
    expect(resolveOutDir({ ...where, out: '/repo-shots' })).toBe('/repo-shots')
  })
})

describe('the shared capture context', () => {
  it('reads the spacing config and the mono family once for every frame', () => {
    const ctx = captureContext({ url: 'http://127.0.0.1:6100', uiDir, scale: 2 })

    expect(ctx).toMatchObject({ url: 'http://127.0.0.1:6100', scale: 2 })
    expect(ctx.spacingConfig.vars.length).toBeGreaterThan(0)
    expect(ctx.fonts.mono).toEqual(expect.any(String))
  })
})

describe('the axe source', () => {
  it('loads axe-core through jest-axe, ready to inject into a page', () => {
    expect(loadAxeSource(uiDir)).toContain('axe.run')
  })
})
