// Paints one frame of the turn chart through react-native-svg, so the same tree renders on web
// (react-native-svg's web build) and on native. Stateless and memoised: geometry comes from
// `frameAt`, colour from `turnPalette`. Ported from the prototype's DOM renderer.
import { memo, useId, type ReactNode } from 'react'
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
  TSpan,
} from 'react-native-svg'

import { toSvgPath } from './geometry/paths'
import type { BodyRun, Frame, SeriesFrame, ZoneKey } from './geometry/types'
import type { SeriesPaint, TurnPalette } from './turnChartPalette'

const MARKER_PLATE = 0.74
const MARKER_CORE = 0.36
const HALO_SCALE = 2.1
const HALO_OPACITY = 0.22
const LINE_WIDTH = 2
const EDGE_WIDTH = 1
/** chartText.tick: mono, 10 px. The single view's numbers use the heading face. */
const TICK_FONT = { fontFamily: 'JetBrains Mono', fontSize: 10 }
const LABEL_FONT = { fontFamily: 'JetBrains Mono', fontSize: 11 }
const VALUE_FONT = { fontFamily: 'Space Grotesk', fontSize: 13, fontWeight: '600' as const }

interface FadeProps {
  id: string
  colour: string
  fade: SeriesFrame['body']['fade']
  strength?: number
}

/** A fill that thins out towards the far end of the slab as it turns away. */
function FadeFill({ id, colour, fade, strength = 1 }: FadeProps) {
  return (
    <LinearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={fade.from.x}
      y1={fade.from.y}
      x2={fade.to.x}
      y2={fade.to.y}
    >
      <Stop offset="0" stopColor={colour} stopOpacity={fade.far * strength} />
      <Stop offset="1" stopColor={colour} stopOpacity={fade.near * strength} />
    </LinearGradient>
  )
}

/** One unbroken stretch of the slab: its walls, then its front, then the end it stops on. */
function Run({ run, id, shaded }: { run: BodyRun; id: string; shaded: boolean }) {
  const wallZones = [
    run.zones[0]?.zone ?? 'inner',
    run.zones[run.zones.length - 1]?.zone ?? 'inner',
  ]
  const walls = run.walls.map(toSvgPath)
  const zones = run.zones.map(({ zone, path }) => ({ zone, d: toSvgPath(path) }))
  const end = run.end.map(({ zone, path }) => ({ zone, d: toSvgPath(path) }))
  return (
    <>
      {walls.map((d, i) => (
        <G key={`wall-${String(i)}`}>
          <Path d={d} fill={`url(#${id}-${wallZones[i]!})`} />
          <Path d={d} fill={`url(#${id}-wall-shade)`} />
        </G>
      ))}
      {zones.map(({ zone, d }) => (
        <Path key={zone} d={d} fill={`url(#${id}-${zone})`} />
      ))}
      {!!shaded &&
        zones.map(({ zone, d }) => <Path key={`shade-${zone}`} d={d} fill={`url(#${id}-shade)`} />)}
      {end.map(({ zone, d }) => (
        <G key={`end-${zone}`}>
          <Path d={d} fill={`url(#${id}-${zone})`} />
          <Path d={d} fill={`url(#${id}-end-shade)`} />
        </G>
      ))}
    </>
  )
}

interface PaintedProps {
  paint: SeriesPaint
  shade: string
  /** Share of the geometry's shading painted. */
  dim: number
  id: string
}

function Body({
  body,
  zones,
  paint,
  shade,
  dim,
  id,
}: PaintedProps & { body: SeriesFrame['body']; zones: ZoneKey[] }) {
  if (body.fade.near <= 0 && body.fade.far <= 0) return null
  return (
    <G>
      <Defs>
        {zones.map((zone) => (
          <FadeFill key={zone} id={`${id}-${zone}`} colour={paint.zones[zone]} fade={body.fade} />
        ))}
        <FadeFill id={`${id}-shade`} colour={shade} fade={body.fade} strength={body.shade * dim} />
        <FadeFill
          id={`${id}-wall-shade`}
          colour={shade}
          fade={body.fade}
          strength={body.wallShade * dim}
        />
        <FadeFill
          id={`${id}-end-shade`}
          colour={shade}
          fade={body.fade}
          strength={body.endShade * dim}
        />
      </Defs>
      {body.runs.map((run, i) => (
        <Run key={i} run={run} id={id} shaded={body.shade > 0} />
      ))}
    </G>
  )
}

function Tail({ tail, paint }: { tail: SeriesFrame['tail']; paint: SeriesPaint }) {
  if (tail.opacity <= 0) return null
  return (
    <G opacity={tail.opacity}>
      {tail.zones.map(({ zone, path }, i) => (
        <Path key={i} d={toSvgPath(path)} fill={paint.zones[zone]} />
      ))}
    </G>
  )
}

function Edges({ edges, paint }: { edges: SeriesFrame['edges']; paint: SeriesPaint }) {
  if (edges.opacity <= 0) return null
  return (
    <G opacity={edges.opacity}>
      {edges.paths.map((path, i) => (
        <Path
          key={i}
          d={toSvgPath(path)}
          fill="none"
          stroke={paint.edge}
          strokeWidth={EDGE_WIDTH}
        />
      ))}
    </G>
  )
}

function Face({
  face,
  paint,
  shade,
  dim,
  track,
  id,
}: PaintedProps & { face: SeriesFrame['face']; track: string }) {
  if (!face.visible) return null
  const from = face.segments[0]?.from ?? 0
  const to = face.segments[face.segments.length - 1]?.to ?? 0
  const height = face.half * 2
  const rounding = face.radius * face.half
  return (
    <G transform={`matrix(${face.matrix.join(' ')})`}>
      <Defs>
        <ClipPath id={`${id}-face`}>
          <Rect
            x={from}
            y={-face.half}
            width={Math.max(0, to - from)}
            height={height}
            rx={rounding}
          />
        </ClipPath>
      </Defs>
      {face.capOpacity > 0 &&
        face.caps.map((cap, i) => (
          <Rect
            key={i}
            x={cap.from}
            y={-face.half}
            width={cap.to - cap.from}
            height={height}
            rx={face.half}
            fill={track}
            opacity={face.capOpacity}
          />
        ))}
      <G clipPath={`url(#${id}-face)`}>
        {face.segments.map(({ zone, from: start, to: end }) => (
          <Rect
            key={zone}
            x={start}
            y={-face.half}
            width={Math.max(0, end - start)}
            height={height}
            fill={paint.zones[zone]}
          />
        ))}
        {face.shade > 0 && (
          <Rect
            x={from}
            y={-face.half}
            width={Math.max(0, to - from)}
            height={height}
            fill={shade}
            opacity={face.shade * dim}
          />
        )}
      </G>
    </G>
  )
}

function Line({ line, paint }: { line: SeriesFrame['line']; paint: SeriesPaint }) {
  if (line.path.length === 0 && line.dots.length === 0) return null
  const inside = line.dots.filter((dot) => !dot.outside)
  const rings = line.dots.filter((dot) => dot.outside)
  return (
    <G>
      <Path
        d={toSvgPath(line.path)}
        fill="none"
        stroke={paint.line}
        strokeWidth={LINE_WIDTH}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {line.dotOpacity > 0 && (
        <G opacity={line.dotOpacity}>
          {inside.map((dot, i) => (
            <Circle key={i} cx={dot.x} cy={dot.y} r={dot.r} fill={paint.line} />
          ))}
        </G>
      )}
      {rings.map((dot, i) => (
        <Circle
          key={`ring-${String(i)}`}
          cx={dot.x}
          cy={dot.y}
          r={dot.r}
          fill={paint.ringFill}
          stroke={paint.line}
          strokeWidth={LINE_WIDTH}
        />
      ))}
    </G>
  )
}

function Marker({
  marker,
  paint,
  plane,
}: {
  marker: SeriesFrame['marker']
  paint: SeriesPaint
  plane: string
}) {
  if (marker.r <= 0) return null
  const plate = marker.r * (1 - (1 - MARKER_PLATE) * marker.grow)
  return (
    <G transform={`translate(${String(marker.x)} ${String(marker.y)})`}>
      <Circle r={marker.r * HALO_SCALE} fill={paint.line} opacity={marker.halo * HALO_OPACITY} />
      <Circle r={marker.r} fill={paint.markerRing} opacity={marker.grow} />
      <Circle r={plate} fill={plane} opacity={marker.grow} />
      <Circle r={plate} fill={paint.line} opacity={1 - marker.grow} />
      <Circle r={marker.r * MARKER_CORE} fill={paint.markerCore} opacity={marker.grow} />
    </G>
  )
}

function TickLabel({ tick, palette }: { tick: Frame['ticks'][number]; palette: TurnPalette }) {
  const lines = tick.label.split('\n')
  return (
    <SvgText
      {...TICK_FONT}
      fontWeight={tick.strong ? '600' : '400'}
      fill={tick.strong ? palette.tickStrong : palette.tick}
      x={tick.x}
      y={tick.y}
      textAnchor="middle"
      opacity={tick.opacity}
    >
      {lines.map((line, i) => (
        <TSpan key={i} x={tick.x} dy={i === 0 ? 0 : 13}>
          {line}
        </TSpan>
      ))}
    </SvgText>
  )
}

function labelInk(
  role: SeriesFrame['sliceLabels']['items'][number]['role'],
  paint: SeriesPaint,
  palette: TurnPalette
) {
  if (role === 'value') return { ...VALUE_FONT, fill: palette.labelStrong }
  if (role === 'name') return { ...VALUE_FONT, fill: palette.labelStrong }
  return { ...LABEL_FONT, fill: palette.label }
}

function SliceLabels({
  labels,
  paint,
  palette,
}: {
  labels: SeriesFrame['sliceLabels']
  paint: SeriesPaint
  palette: TurnPalette
}) {
  if (labels.opacity <= 0) return null
  return (
    <G opacity={labels.opacity}>
      {labels.items.map((item) => (
        <SvgText
          key={item.role}
          {...labelInk(item.role, paint, palette)}
          x={item.x}
          y={item.y}
          textAnchor={item.anchor}
        >
          {item.text}
        </SvgText>
      ))}
    </G>
  )
}

const zonesOf = (series: SeriesFrame): ZoneKey[] =>
  series.face.segments.length > 0
    ? series.face.segments.map((segment) => segment.zone)
    : [...new Set(series.body.runs.flatMap((run) => run.zones.map((shape) => shape.zone)))]

/** How solid each band is while several lie flat in one chart; a single band is always solid. */
const BAND_OPACITY = 0.72

interface SlabProps {
  series: SeriesFrame
  paint: SeriesPaint
  palette: TurnPalette
  id: string
  opacity: number
  withMarker: boolean
}

function Slab({ series, paint, palette, id, opacity, withMarker }: SlabProps) {
  const painted = { paint, shade: palette.shade, dim: palette.shadeStrength, id }
  return (
    <>
      <G opacity={opacity}>
        <Body {...painted} body={series.body} zones={zonesOf(series)} />
        <Tail tail={series.tail} paint={paint} />
        <Face {...painted} face={series.face} track={palette.track} />
      </G>
      {!!withMarker && <Marker marker={series.marker} paint={paint} plane={palette.plane} />}
    </>
  )
}

export interface TurnChartSvgProps {
  frame: Frame
  palette: TurnPalette
  showSliceLabels?: boolean
}

function BackToFront({
  frame,
  render,
}: {
  frame: Frame
  render: (series: SeriesFrame, index: number) => ReactNode
}) {
  const order = frame.series.map((series, index) => ({ series, index })).reverse()
  return (
    <>
      {order.map(({ series, index }) => (
        <G key={series.key}>{render(series, index)}</G>
      ))}
    </>
  )
}

/**
 * Series are painted back to front. While they lie flat every line and marker is over every band;
 * once several slabs turn, each marker belongs to its slab and a nearer slab covers it.
 */
export const TurnChartSvg = memo(function TurnChartSvg({
  frame,
  palette,
  showSliceLabels = true,
}: TurnChartSvgProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const stacked = frame.turning && frame.series.length > 1
  const opacity = frame.series.length < 2 ? 1 : BAND_OPACITY + (1 - BAND_OPACITY) * frame.solid
  const paintOf = (index: number) => palette.series[index] ?? palette.series[0]!
  return (
    <Svg
      width={frame.width}
      height={frame.height}
      viewBox={`0 0 ${String(frame.width)} ${String(frame.height)}`}
    >
      <BackToFront
        frame={frame}
        render={(series, index) => (
          <Slab
            series={series}
            paint={paintOf(index)}
            palette={palette}
            id={`${id}-${String(index)}`}
            opacity={opacity}
            withMarker={stacked}
          />
        )}
      />
      <BackToFront
        frame={frame}
        render={(series, index) => (
          <>
            <Edges edges={series.edges} paint={paintOf(index)} />
            <Line line={series.line} paint={paintOf(index)} />
          </>
        )}
      />
      {frame.ticks.map((tick, i) => (
        <TickLabel key={`${tick.label}-${String(i)}`} tick={tick} palette={palette} />
      ))}
      <BackToFront
        frame={frame}
        render={(series, index) => (
          <>
            {!stacked && (
              <Marker marker={series.marker} paint={paintOf(index)} plane={palette.plane} />
            )}
            {!!showSliceLabels && (
              <SliceLabels labels={series.sliceLabels} paint={paintOf(index)} palette={palette} />
            )}
          </>
        )}
      />
    </Svg>
  )
})
