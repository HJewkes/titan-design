import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import {
  THEME_MODES,
  isLoopbackUrl,
  isStoryVariant,
  type Manifest,
  type StoryVariant,
  type ThemeMode,
  type Variant,
} from '@titan-design/review-schema'
import { storyUrl, withArg } from './round.ts'
import { AUTO_FALLBACK_HEIGHT, frameHeight, isAuto } from './sections.ts'
import {
  openChromiumShooter,
  type FrameShooter,
  type OpenShooter,
  type ShotArea,
  type TargetBox,
  type Viewport,
} from './shooter.ts'

export const FRAMES_SCHEMA_ID = 'titan-review/frames@1'
export const FRAME_TARGETS_SCHEMA_ID = 'titan-review/frame-targets@1'
export const FRAMES_DIR = 'frames'
export const FRAMES_FILE = 'frames.json'

/** The console refuses a larger targets file, so a larger element map is not written. */
const MAX_TARGETS_BYTES = 256 * 1024

/** The Storybook global `withThemeByClassName` reads; light puts `.light` on <html>. */
const THEME_GLOBAL = 'theme'

const LAUNCH_HINT =
  'start one from titan-design/packages/ui: node scripts/storybook-launch.mjs --isolated'

export class FrameRenderError extends Error {}

/** One static frame: a story variant at one width, or one scale candidate, in the theme that applied. */
export interface FrameRecord {
  /** The file stem: a `frameKey`, or a `scaleCandidateKey` for a scale candidate. */
  key: string
  variant: string
  storyId: string
  theme: ThemeMode
  viewport: Viewport
  /** Relative to the round directory: `frames/<key>.png`. */
  file: string
  sha256: string
  /** The element map, `frames/<key>.targets.json`; absent when it would exceed 256 KiB. */
  targets?: { file: string; sha256: string }
}

export interface FramesIndex {
  schema: typeof FRAMES_SCHEMA_ID
  unit: string
  round: number
  storybookUrl: string
  /** The sha of the round.json these frames were rendered for, when the caller knows it. */
  manifestSha256?: string
  frames: FrameRecord[]
}

export interface RenderFramesOptions {
  roundsDir: string
  roundId: string
  manifestSha256?: string
  /** Opens the browser; the default is headless Chromium. */
  open?: OpenShooter
  /** The story ids the Storybook serves; the default reads its index.json. */
  storyIds?: (storybookUrl: string) => Promise<Set<string>>
}

interface Shot {
  variant: StoryVariant
  key: string
  viewport: Viewport
  area: ShotArea
  file: string
}

/** `<width>-<key>-<story name>`: the key keeps two variants of one story apart. */
export function frameKey(variant: StoryVariant, width: number): string {
  return `${width}-${variant.key}-${variant.storyId.split('--').pop()}`
}

/**
 * `<variant key>-<arg>-<candidate>`: the console looks a scale candidate up by exactly this, so it
 * carries no width or story name, unlike the post-submit `scaleCaptureFileName`.
 */
export function scaleCandidateKey(
  variantKey: string,
  arg: string,
  candidate: string | number | boolean
): string {
  return `${variantKey}-${arg}-${String(candidate).replace(/[^A-Za-z0-9_-]+/g, '_')}`
}

/** The canvas a story is rendered on; a per-width shot is cropped to `#storybook-root`. */
export function captureViewportHeight(manifest: Manifest, variant: Variant): number {
  const height = frameHeight(manifest, variant)
  return isAuto(height) ? AUTO_FALLBACK_HEIGHT : height
}

export function frameViewport(manifest: Manifest, variant: Variant, width: number): Viewport {
  return { width, height: captureViewportHeight(manifest, variant) }
}

/** The theme a variant asks for in its globals, or undefined when it takes the Storybook's default. */
export function declaredTheme(variant: Variant): ThemeMode | undefined {
  const theme = variant.globals?.[THEME_GLOBAL]
  return THEME_MODES.find((mode) => mode === theme)
}

export function framesDir(roundsDir: string, roundId: string): string {
  return join(roundsDir, roundId, FRAMES_DIR)
}

/** Defence in depth: the schema already constrains key/storyId, but never write outside the frames dir. */
function assertInside(file: string, dir: string): string {
  const resolvedDir = resolve(dir)
  const resolvedFile = resolve(file)
  if (!resolvedFile.startsWith(resolvedDir + sep))
    throw new FrameRenderError(`refusing to write a frame outside ${resolvedDir}: ${resolvedFile}`)
  return resolvedFile
}

function widthShots(manifest: Manifest, variant: StoryVariant): Omit<Shot, 'file'>[] {
  return manifest.widths.map((width) => ({
    variant,
    key: frameKey(variant, width),
    viewport: frameViewport(manifest, variant, width),
    area: 'root',
  }))
}

/** One whole-frame shot per scale candidate: the console refuses a PNG that is not `scale.frame` px. */
function scaleShots(variant: StoryVariant): Omit<Shot, 'file'>[] {
  if (!variant.scale) return []
  const { arg, frame, candidates } = variant.scale
  return candidates.map((candidate) => ({
    variant: withArg(variant, arg, candidate),
    key: scaleCandidateKey(variant.key, arg, candidate),
    viewport: frame,
    area: 'frame',
  }))
}

/** Two frames under one key would share a file, and the later would replace the earlier. */
function assertDistinctKeys(shots: Pick<Shot, 'key'>[]): void {
  const keys = shots.map((s) => s.key)
  const repeated = [...new Set(keys.filter((key, i) => keys.indexOf(key) !== i))]
  if (repeated.length)
    throw new FrameRenderError(`more than one frame would be written as: ${repeated.join(', ')}`)
}

/** Every frame's file, checked before a browser starts, so a refusal writes nothing. */
function plannedShots(manifest: Manifest, dir: string): Shot[] {
  const shots = manifest.variants
    .filter(isStoryVariant)
    .flatMap((variant) => [...widthShots(manifest, variant), ...scaleShots(variant)])
  assertDistinctKeys(shots)
  return shots.map((shot) => ({ ...shot, file: assertInside(join(dir, `${shot.key}.png`), dir) }))
}

async function servedStoryIds(storybookUrl: string): Promise<Set<string>> {
  const res = await fetch(`${storybookUrl}/index.json`).catch(() => null)
  if (!res?.ok) throw new FrameRenderError(`no Storybook at ${storybookUrl}; ${LAUNCH_HINT}`)
  const entries = ((await res.json()) as { entries?: Record<string, unknown> }).entries ?? {}
  return new Set(Object.keys(entries))
}

async function assertStoriesServed(
  shots: Shot[],
  storybookUrl: string,
  options: RenderFramesOptions
) {
  const served = await (options.storyIds ?? servedStoryIds)(storybookUrl)
  const missing = [...new Set(shots.map((s) => s.variant.storyId))].filter((id) => !served.has(id))
  if (missing.length)
    throw new FrameRenderError(
      `unknown story ids on ${storybookUrl} (wrong worktree's port?): ${missing.join(', ')}`
    )
}

/** A frame whose declared theme did not apply is an error, never a frame in the other theme. */
function assertDeclaredTheme(shot: Shot, applied: ThemeMode): ThemeMode {
  const declared = declaredTheme(shot.variant)
  if (declared !== undefined && declared !== applied)
    throw new FrameRenderError(`${shot.key}: the ${declared} theme did not apply (got ${applied})`)
  return applied
}

export async function sha256Of(file: string): Promise<string> {
  return createHash('sha256')
    .update(await readFile(file))
    .digest('hex')
}

/** Writes `<key>.targets.json` beside the frame's PNG, or nothing when the map is over the cap. */
async function writeTargets(shot: Shot, boxes: TargetBox[]): Promise<FrameRecord['targets']> {
  const json = `${JSON.stringify({ schema: FRAME_TARGETS_SCHEMA_ID, boxes })}\n`
  if (Buffer.byteLength(json) > MAX_TARGETS_BYTES) return undefined
  const name = `${shot.key}.targets.json`
  const file = join(dirname(shot.file), name)
  await writeFile(file, json)
  return { file: `${FRAMES_DIR}/${name}`, sha256: await sha256Of(file) }
}

async function shootFrame(
  shooter: FrameShooter,
  shot: Shot,
  storybookUrl: string
): Promise<FrameRecord> {
  const url = storyUrl(storybookUrl, shot.variant)
  const { theme, boxes } = await shooter.shoot(url, shot.viewport, shot.file, shot.area)
  const applied = assertDeclaredTheme(shot, theme)
  const targets = await writeTargets(shot, boxes)
  return {
    key: shot.key,
    variant: shot.variant.key,
    storyId: shot.variant.storyId,
    theme: applied,
    viewport: shot.viewport,
    file: `${FRAMES_DIR}/${shot.key}.png`,
    sha256: await sha256Of(shot.file),
    ...(targets ? { targets } : {}),
  }
}

async function shootAll(shots: Shot[], storybookUrl: string, open: OpenShooter) {
  const records: FrameRecord[] = []
  if (shots.length === 0) return records
  const shooter = await open()
  try {
    for (const shot of shots) records.push(await shootFrame(shooter, shot, storybookUrl))
  } finally {
    await shooter.close()
  }
  return records
}

/** Replaces the frames dir with the staged one, so a reader sees the old set or the new, never a mix. */
export async function swapIn(staging: string, dir: string): Promise<void> {
  await rm(dir, { recursive: true, force: true })
  await rename(staging, dir)
}

/** The index a frames directory carries, read back from its frames.json. */
export async function readFramesIndex(dir: string): Promise<FramesIndex> {
  return JSON.parse(await readFile(join(dir, FRAMES_FILE), 'utf8')) as FramesIndex
}

/** Shoots into a fresh sibling of the frames dir and writes the index there; the caller swaps it in. */
async function stageFrames(
  manifest: Manifest,
  staging: string,
  index: Omit<FramesIndex, 'frames'>,
  open: OpenShooter
): Promise<FramesIndex> {
  const frames = await shootAll(plannedShots(manifest, staging), index.storybookUrl, open)
  const staged: FramesIndex = { ...index, frames }
  await writeFile(join(staging, FRAMES_FILE), `${JSON.stringify(staged, null, 2)}\n`)
  return staged
}

/**
 * Renders every story frame the manifest names, at every width, and every scale candidate at its
 * scale's frame size, to static PNGs under
 * `<roundsDir>/<roundId>/frames/<key>.png`, each with its element map `<key>.targets.json`, and
 * writes `frames.json` beside them. No server: it needs only a running Storybook on loopback.
 * Image variants are already static files beside the round and are not copied. A story the Storybook does not serve, or a declared
 * theme that did not apply, rejects before (or instead of) writing the index. The render is
 * staged beside the frames dir and swapped in only on success, so a failed render leaves the
 * previous frames and index exactly as they were.
 */
export async function renderFrames(
  manifest: Manifest,
  storybookUrl: string,
  options: RenderFramesOptions
): Promise<FramesIndex> {
  const base = storybookUrl.replace(/\/$/, '')
  if (!isLoopbackUrl(base))
    throw new FrameRenderError(
      `only loopback Storybook hosts (127.0.0.1, localhost, [::1]) are allowed: ${storybookUrl}`
    )
  const dir = framesDir(options.roundsDir, options.roundId)
  const shots = plannedShots(manifest, dir)
  if (shots.length) await assertStoriesServed(shots, base, options)
  await mkdir(dirname(dir), { recursive: true })
  const staging = await mkdtemp(join(dirname(dir), `.${FRAMES_DIR}-`))
  try {
    const index = await stageFrames(
      manifest,
      staging,
      {
        schema: FRAMES_SCHEMA_ID,
        unit: manifest.unit,
        round: manifest.round,
        storybookUrl: base,
        ...(options.manifestSha256 ? { manifestSha256: options.manifestSha256 } : {}),
      },
      options.open ?? openChromiumShooter
    )
    await swapIn(staging, dir)
    return index
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
}
