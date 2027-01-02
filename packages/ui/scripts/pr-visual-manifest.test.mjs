import { describe, expect, it } from 'vitest'
import { buildManifest, seatFailure } from './pr-visual-manifest.mjs'

const run = { repo: 'owner/repo', pr: 7, baseSha: 'b'.repeat(40), headSha: 'h'.repeat(40) }
const selected = { storyIds: ['pill--default'], reason: '1 stories reached' }

describe('pr-visual manifest selected stories (TP-4774)', () => {
  const selection = {
    storyIds: ['pill--default', 'pill--tone'],
    selected: [
      { story: 'pill--default', paths: ['packages/ui/src/Pill.tsx'] },
      { story: 'pill--tone', paths: ['packages/ui/src/Pill.tsx'] },
    ],
    reason: '2 stories reached',
  }

  it('lists each selected story with the paths that selected it', () => {
    const files = ['pill--default@1280.png']
    const manifest = buildManifest({ ...run, selection, before: files, after: files })
    expect(manifest.selected).toEqual(selection.selected)
    expect(manifest.broad).toBeUndefined()
  })

  it('keeps a story whose capture threw in selected and out of shots', () => {
    const files = ['pill--default@1280.png']
    const manifest = buildManifest({ ...run, selection, before: files, after: files })
    expect(manifest.selected.map((item) => item.story)).toContain('pill--tone')
    expect(manifest.shots.map((shot) => shot.story)).toEqual(['pill--default'])
  })

  it('names the reason when the selection went broad', () => {
    const broad = {
      broad: true,
      storyIds: [],
      selected: [],
      reason: 'x.css maps to no catalog entry',
    }
    const manifest = buildManifest({ ...run, selection: broad, before: [], after: [] })
    expect(manifest).toMatchObject({
      rendered: false,
      selected: [],
      broad: { reason: 'x.css maps to no catalog entry' },
    })
  })
})

describe('pr-visual manifest (TP-1697)', () => {
  it('pairs each shot captured on both sides', () => {
    const files = ['pill--default@1280.png', 'pill--default@390.png']
    const manifest = buildManifest({ ...run, selection: selected, before: files, after: files })
    expect(manifest).toEqual({
      v: 1,
      ...run,
      selected: [],
      rendered: true,
      shots: [
        {
          story: 'pill--default',
          width: '1280',
          before: 'before/pill--default@1280.png',
          after: 'after/pill--default@1280.png',
        },
        {
          story: 'pill--default',
          width: '390',
          before: 'before/pill--default@390.png',
          after: 'after/pill--default@390.png',
        },
      ],
    })
  })

  it('records a selection truncated at the cap in the reason of a rendered manifest', () => {
    const truncated = {
      ...selected,
      truncated: { reached: 41, cap: 40 },
      reason: '41 stories reached, over the cap of 40; capturing the first 40',
    }
    const files = ['pill--default@1280.png']
    const manifest = buildManifest({ ...run, selection: truncated, before: files, after: files })
    expect(manifest).toMatchObject({ rendered: true, reason: truncated.reason })
  })

  it('drops a one-sided shot and names it in the reason', () => {
    const manifest = buildManifest({
      ...run,
      selection: selected,
      before: ['pill--default@1280.png'],
      after: ['pill--default@1280.png', 'pill--new@1280.png'],
    })
    expect(manifest.rendered).toBe(true)
    expect(manifest.shots.map((shot) => shot.story)).toEqual(['pill--default'])
    expect(manifest.reason).toBe('dropped one-sided shots: pill--new@1280.png (after only)')
  })

  it('says nothing rendered when no story was selected', () => {
    const selection = { storyIds: [], reason: 'none of 3 changed paths renders a story' }
    const manifest = buildManifest({ ...run, selection, before: [], after: [] })
    expect(manifest).toMatchObject({ rendered: false, reason: selection.reason, shots: [] })
  })

  it('says nothing rendered when every shot is one-sided', () => {
    const manifest = buildManifest({
      ...run,
      selection: selected,
      before: [],
      after: ['pill--default@390.png'],
    })
    expect(manifest.rendered).toBe(false)
    expect(manifest.reason).toContain('no story rendered on both sides')
  })

  it('says selection never ran when there is no selection', () => {
    expect(buildManifest({ ...run, before: [], after: [] })).toMatchObject({
      rendered: false,
      reason: 'story selection did not run',
    })
  })
})

describe('pr-visual run outcome for the seat (TP-6766)', () => {
  const broad = {
    broad: true,
    storyIds: [],
    selected: [],
    changesStories: true,
    reason: 'packages/ui/src/hooks/useThing.ts maps to no catalog entry',
  }

  it('fails a UI change whose selection went broad, naming the reason', () => {
    const manifest = buildManifest({ ...run, selection: broad, before: [], after: [] })
    expect(seatFailure(manifest, broad)).toBe(
      'pr-visual rendered nothing for a change to rendered UI: packages/ui/src/hooks/useThing.ts maps to no catalog entry'
    )
  })

  it('fails a UI change whose selected stories captured on neither side', () => {
    const selection = { ...selected, changesStories: true }
    const manifest = buildManifest({ ...run, selection, before: [], after: [] })
    expect(seatFailure(manifest, selection)).toContain('no story rendered on both sides')
  })

  it('fails when selection never ran', () => {
    const manifest = buildManifest({ ...run, before: [], after: [] })
    expect(seatFailure(manifest, undefined)).toContain('story selection did not run')
  })

  it('fails closed on a selection that does not say whether UI changed', () => {
    const selection = { storyIds: [], reason: 'none of 1 changed paths renders a story' }
    const manifest = buildManifest({ ...run, selection, before: [], after: [] })
    expect(seatFailure(manifest, selection)).toBeDefined()
  })

  it('passes a change that touches no rendered UI', () => {
    const selection = {
      storyIds: [],
      changesStories: false,
      reason: 'none of 1 changed paths renders a story',
    }
    const manifest = buildManifest({ ...run, selection, before: [], after: [] })
    expect(seatFailure(manifest, selection)).toBeUndefined()
  })

  it('passes a broad selection that rendered pairs, keeping the broad reason', () => {
    const selection = { ...broad, storyIds: ['pill--default', 'pill--tone'] }
    const files = ['pill--default@1280.png', 'pill--tone@1280.png']
    const manifest = buildManifest({ ...run, selection, before: files, after: files })
    expect(manifest.rendered).toBe(true)
    expect(manifest.broad).toEqual({ reason: broad.reason })
    expect(manifest.shots.map((shot) => shot.story)).toEqual(['pill--default', 'pill--tone'])
    expect(seatFailure(manifest, selection)).toBeUndefined()
  })

  it('passes a run that rendered pairs', () => {
    const selection = { ...selected, changesStories: true }
    const files = ['pill--default@1280.png']
    const manifest = buildManifest({ ...run, selection, before: files, after: files })
    expect(seatFailure(manifest, selection)).toBeUndefined()
  })
})
