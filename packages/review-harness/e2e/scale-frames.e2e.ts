import { mkdtemp, readFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { ManifestSchema, frameSizeMismatch } from '@titan-design/review-schema'
import { PNG } from 'pngjs'
import { exampleManifest } from '../src/example.ts'
import { renderFrames, type FrameRecord } from '../src/frames.ts'
import type { TargetBox } from '../src/shooter.ts'

const FRAME = { width: 800, height: 450 }
const CANDIDATES = [40, 120]
const MARK = [255, 0, 0]

/** A centred story far smaller than the frame: one red square, `size` px a side. */
function storyHtml(url: string): string {
  const size = /size:(\d+)/.exec(new URL(url, 'http://x').searchParams.get('args') ?? '')?.[1] ?? 20
  return `<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#fff">
    <div id="storybook-root"><div data-testid="mark" style="width:${size}px;height:${size}px;background:rgb(${MARK})"></div></div></body>`
}

/** The two routes the renderer reads from a Storybook, serving the story above for every id. */
async function startStories(ids: string[]): Promise<{ server: Server; url: string }> {
  const index = JSON.stringify({ entries: Object.fromEntries(ids.map((id) => [id, {}])) })
  const server = createServer((req, res) => {
    const isIndex = req.url === '/index.json'
    res.setHeader('content-type', isIndex ? 'application/json' : 'text/html')
    res.end(isIndex ? index : storyHtml(req.url ?? '/'))
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}` }
}

/** The PNG's size and the box its red pixels fill, in the PNG's own px. */
async function measure(file: string) {
  const { width, height, data } = PNG.sync.read(await readFile(file))
  const red = Array.from({ length: width * height }, (_, i) => i).filter((i) =>
    MARK.every((channel, c) => data[i * 4 + c] === channel)
  )
  const xs = red.map((i) => i % width)
  const min = (values: number[]) => values.reduce((a, b) => Math.min(a, b), Infinity)
  const max = (values: number[]) => values.reduce((a, b) => Math.max(a, b), -Infinity)
  const [x, y] = [min(xs), Math.floor(red[0] / width)]
  const mark = { x, y, width: max(xs) - x + 1, height: Math.floor(red.at(-1)! / width) - y + 1 }
  return { size: { width, height }, mark }
}

async function markTarget(roundDir: string, frame: FrameRecord) {
  const map = JSON.parse(await readFile(join(roundDir, frame.targets!.file), 'utf8'))
  const { x, y, width, height } = (map.boxes as TargetBox[])[0]
  return { x, y, width, height }
}

test('a scale candidate PNG is the whole frame at true size; a per-width one stays the root at 2x', async () => {
  const example = exampleManifest('http://127.0.0.1:6100')
  const [first] = example.variants
  const { server, url } = await startStories([first.storyId!])
  const scale = { arg: 'size', candidates: CANDIDATES, frame: FRAME }
  const manifest = ManifestSchema.parse({
    ...example,
    widths: [1280],
    variants: [{ ...first, scale }],
  })
  const roundsDir = await mkdtemp(join(tmpdir(), 'titan-scale-frames-'))
  try {
    const { frames } = await renderFrames(manifest, url, { roundsDir, roundId: 'r1' })
    const [perWidth, ...candidates] = frames
    const roundDir = join(roundsDir, 'r1')

    expect((await measure(join(roundDir, perWidth.file))).size).toEqual({ width: 40, height: 40 })
    expect(candidates).toHaveLength(CANDIDATES.length)
    for (const [i, frame] of candidates.entries()) {
      const { size, mark } = await measure(join(roundDir, frame.file))
      expect(frameSizeMismatch(size, FRAME)).toBeNull()
      expect(mark).toMatchObject({ width: CANDIDATES[i], height: CANDIDATES[i] })
      expect(await markTarget(roundDir, frame)).toEqual(mark)
    }
  } finally {
    server.close()
  }
})
