// Font mapping: font-heading=Space Grotesk, font-body=Nunito Sans (UI), font-sans=Inter (body)
/**
 * The SVG layer of {@link GoalTrajectoryChart} (VW-385). All maths comes from
 * `deriveTrajectoryGeometry`, so this file only paints.
 */
import { Svg, G, Path, Circle, Rect, Line, SvgText } from '../../../utils/svg'
import { roundWeight } from '../../../utils/workout-format'
import { ICON_VIEWBOX, STAR_ICON_BOX, STAR_ICON_PATH } from '../../icons'
import type { RuleLabelSpec } from './goalTrajectoryRuleLabels'
import type {
  ActualCoord,
  GoalTrajectoryGeometry,
  GoalTrajectoryWeek,
} from './GoalTrajectoryChartGeometry'
import { CHART_FONT, type BandCurve } from './GoalTrajectoryChartGeometry'
import { BandLayer, type BandFade } from './GoalTrajectoryBand'
import { CalibratingHatch, type CalibratingMarks } from './GoalTrajectoryCalibrating'
import {
  ENTRANCE,
  drawStyle,
  fadeStyle,
  popStyle,
  type EntranceState,
} from './goalTrajectoryMotion'
import { PlotDefs, planeBox, useDefIds, type PlaneBox } from './GoalTrajectoryPlotDefs'
import { PLANE_RADIUS, type TrajectoryPalette } from './goalTrajectoryPlotTokens'

export {
  CURRENT_WEEK_TINT,
  DELOAD_WASH,
  LEFT_LABEL_INSET,
  PLANE_RADIUS,
  ruleLabelX,
  STATUS_TOKEN,
  trajectoryPalette,
  type ReferenceLabelSide,
  type TrajectoryPalette,
} from './goalTrajectoryPlotTokens'
import { inlineFont } from '../../../theme/inline-font'

export const DEFAULT_LEFT_SHADOW_SPREAD = 0.04
const FONT_FAMILY = inlineFont('sans')
const LABEL_GAP = 8
export const DOT_RADIUS = 4
export const DOT_RING = 2

/**
 * What sits on the plane's bottom edge: `lip` (locked) drops the floor gridline
 * for the card rim light; `inset-rule` (not chosen) keeps it, clear of the corners.
 */
export type PlotBaseline = 'inset-rule' | 'lip'

export interface PlotStyle {
  stroke: number
  star: number
  leftShadowSpread: number
  baseline: PlotBaseline
  bandFade: BandFade
  bandCurve: BandCurve
}

export interface LayerProps {
  geometry: GoalTrajectoryGeometry
  palette: TrajectoryPalette
}

/** The floor gridline lands on the plane's bottom edge, where it reads as the lip. */
function isBaseline(tickY: number, plotBottom: number): boolean {
  return Math.abs(tickY - plotBottom) < 0.5
}

function Gridline({
  geometry,
  palette,
  y,
  baseline,
}: LayerProps & { y: number; baseline: PlotBaseline | null }) {
  if (baseline === 'lip') return null
  const inset = baseline === 'inset-rule' ? PLANE_RADIUS : 0
  return (
    <Line
      data-testid={baseline ? 'goal-trajectory-chart-baseline' : 'goal-trajectory-chart-gridline'}
      x1={geometry.plot.left + inset}
      x2={geometry.plot.right - inset}
      y1={y}
      y2={y}
      stroke={palette.grid}
      strokeWidth={1}
    />
  )
}

function Gridlines({
  geometry,
  palette,
  showLabels,
  baseline,
}: LayerProps & { showLabels: boolean; baseline: PlotBaseline }) {
  const { plot, yTicks } = geometry
  return (
    <G data-testid="goal-trajectory-chart-gridlines">
      {yTicks.map((tick) => (
        <G key={tick.value}>
          <Gridline
            geometry={geometry}
            palette={palette}
            y={tick.y}
            baseline={isBaseline(tick.y, plot.bottom) ? baseline : null}
          />
          {showLabels && (
            <SvgText
              data-testid="goal-trajectory-chart-y-label"
              x={plot.left - LABEL_GAP}
              y={tick.y + 4}
              fill={palette.axis}
              fontSize={CHART_FONT}
              fontFamily={FONT_FAMILY}
              textAnchor="end"
            >
              {String(roundWeight(tick.value))}
            </SvgText>
          )}
        </G>
      ))}
    </G>
  )
}

function roundedRectPath({ x, y, width, height }: PlaneBox, r: number): string {
  return (
    `M${x + r},${y}H${x + width - r}A${r},${r} 0 0 1 ${x + width},${y + r}` +
    `V${y + height - r}A${r},${r} 0 0 1 ${x + width - r},${y + height}` +
    `H${x + r}A${r},${r} 0 0 1 ${x},${y + height - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`
  )
}

/**
 * The inset well's bottom lip: the plane minus itself shifted up 1px, which
 * leaves a 1px sliver that follows the rounded corners (CSS `inset 0 -1px 0`).
 */
export function PlaneLip({ geometry, palette }: LayerProps) {
  const box = planeBox(geometry.plane)
  const d =
    roundedRectPath(box, PLANE_RADIUS) + roundedRectPath({ ...box, y: box.y - 1 }, PLANE_RADIUS)
  return (
    <Path data-testid="goal-trajectory-chart-lip" d={d} fill={palette.lip} fillRule="evenodd" />
  )
}

function DeloadAndBoundaries({ geometry, palette, height }: LayerProps & { height: number }) {
  const { plane } = geometry
  return (
    <>
      {geometry.deloadRects.map((rect) => (
        <Rect
          key={`deload-${rect.weekIndex}`}
          data-testid="goal-trajectory-chart-deload"
          x={rect.x}
          y={plane.y}
          width={rect.width}
          height={plane.height}
          fill={palette.deload}
        />
      ))}
      {geometry.boundaries.map((boundary) => (
        <Line
          key={`boundary-${boundary.weekIndex}`}
          data-testid="goal-trajectory-chart-meso-boundary"
          x1={boundary.x}
          x2={boundary.x}
          y1={0}
          y2={height}
          stroke={palette.boundary}
          strokeWidth={1}
          strokeDasharray="3 3"
        />
      ))}
    </>
  )
}

/** The current week's column, lit behind the marks; one week's span wide, the plane's height. */
export function CurrentWeekColumn({ geometry, palette, week }: LayerProps & { week: number }) {
  const span = geometry.toX(2) - geometry.toX(1)
  const { plane } = geometry
  return (
    <Rect
      data-testid="goal-trajectory-chart-current-week"
      x={geometry.toX(week) - span / 2}
      y={plane.y}
      width={span}
      height={plane.height}
      fill={palette.currentWeek}
    />
  )
}

/** Committed solid, stretch dashed, both neutral: status lives on the line and the pill. */
function TargetRules({ geometry, palette }: LayerProps) {
  const { plot, committedY, stretchY } = geometry
  return (
    <>
      <Line
        data-testid="goal-trajectory-chart-committed-line"
        x1={plot.left}
        x2={plot.right}
        y1={committedY}
        y2={committedY}
        stroke={palette.rule}
        strokeWidth={1.5}
      />
      <Line
        data-testid="goal-trajectory-chart-stretch-line"
        x1={plot.left}
        x2={plot.right}
        y1={stretchY}
        y2={stretchY}
        stroke={palette.rule}
        strokeWidth={1}
        strokeDasharray="3 4"
      />
    </>
  )
}

/** Text marks laid out by `ruleLabelSpecs` or `gridLabelSpecs`, in one fill. */
function PlacedLabels({ fill, labels }: { fill: string; labels: RuleLabelSpec[] }) {
  return (
    <>
      {labels.map((label) => (
        <SvgText
          key={label.id}
          data-testid={`goal-trajectory-chart-${label.id}`}
          x={label.x}
          y={label.y}
          fill={fill}
          fontSize={CHART_FONT}
          fontFamily={FONT_FAMILY}
          textAnchor={label.anchor}
        >
          {label.text}
        </SvgText>
      ))}
    </>
  )
}

function ActualLine({
  geometry,
  palette,
  stroke,
  shadowId,
  entrance,
}: LayerProps & { stroke: number; shadowId: string; entrance: EntranceState }) {
  if (!geometry.linePath) return null
  const common = {
    d: geometry.linePath,
    fill: 'none',
    stroke: palette.status,
    strokeWidth: stroke,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  }
  return (
    <>
      <Path
        data-testid="goal-trajectory-chart-actual-shadow"
        {...common}
        filter={`url(#${shadowId})`}
        style={fadeStyle(entrance, ENTRANCE.shadow)}
      />
      <Path
        data-testid="goal-trajectory-chart-actual-line"
        {...common}
        pathLength={1}
        style={drawStyle(entrance)}
      />
    </>
  )
}

/**
 * The PR star, drawn from the icon's own path so the chart and the PR badge can never
 * diverge. `size` is the icon size the badge would be given, so a chart star and a badge
 * star of the same size render identically; the glyph is centred on (cx, cy).
 */
export function starMark(cx: number, cy: number, size: number) {
  const box = STAR_ICON_BOX
  const scale = size / ICON_VIEWBOX
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  return {
    d: STAR_ICON_PATH,
    transform:
      `translate(${String(cx)} ${String(cy)}) scale(${String(scale)}) ` +
      `translate(${String(-centre.x)} ${String(-centre.y)})`,
  }
}

function ActualPoint({
  coord,
  palette,
  star,
}: {
  coord: ActualCoord
  palette: TrajectoryPalette
  star: number
}) {
  if (coord.isPR) {
    return (
      <Path
        data-testid="goal-trajectory-chart-pr-star"
        {...starMark(coord.x, coord.y, star)}
        fill={palette.star}
      />
    )
  }
  return (
    <Circle
      data-testid="goal-trajectory-chart-actual-dot"
      cx={coord.x}
      cy={coord.y}
      r={DOT_RADIUS}
      fill={coord.matched ? palette.status : palette.plane}
      stroke={coord.matched ? palette.plane : palette.status}
      strokeWidth={DOT_RING}
    />
  )
}

/**
 * The next planned waypoint: a dashed run out of the latest reading to a hollow
 * dot. Hollow and dashed because nothing has been measured there yet — the
 * filled dots and the solid line are readings, this is the ask.
 */
function NextTargetMark({ geometry, palette, stroke }: LayerProps & { stroke: number }) {
  const next = geometry.nextTarget
  if (!next) return null
  return (
    <>
      {next.leadPath && (
        <Path
          data-testid="goal-trajectory-chart-next-target-lead"
          d={next.leadPath}
          fill="none"
          stroke={palette.status}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray="6 5"
        />
      )}
      <Circle
        data-testid="goal-trajectory-chart-next-target-dot"
        cx={next.x}
        cy={next.y}
        r={DOT_RADIUS}
        fill="none"
        stroke={palette.status}
        strokeWidth={DOT_RING}
      />
    </>
  )
}

/** The hollow current-week point's words, said in the chart's summary: the plot is aria-hidden. */
export const CURRENT_WEEK_NO_READING = 'Current week, no reading yet'

/**
 * "Now" on a week with no reading yet (VW-422): a hollow dot on the dashed lead,
 * at the value the lead passes through, so the current week is never a gap.
 */
function CurrentWeekMark({ geometry, palette }: LayerProps) {
  const point = geometry.currentWeekPoint
  if (!point) return null
  return (
    <Circle
      data-testid="goal-trajectory-chart-current-week-point"
      cx={point.x}
      cy={point.y}
      r={DOT_RADIUS}
      fill="none"
      stroke={palette.status}
      strokeWidth={DOT_RING}
    />
  )
}

function WeekAxis({
  geometry,
  palette,
  weeks,
  stride,
}: LayerProps & { weeks: GoalTrajectoryWeek[]; stride: number }) {
  const y = geometry.plot.bottom + CHART_FONT + 4
  return (
    <>
      {weeks.map((week, i) =>
        i % stride === 0 || i === weeks.length - 1 ? (
          <SvgText
            key={`week-${week.index}`}
            data-testid="goal-trajectory-chart-week-label"
            x={geometry.toX(week.index)}
            y={y}
            fill={palette.axis}
            fontSize={CHART_FONT}
            fontFamily={FONT_FAMILY}
            textAnchor="middle"
          >
            {`w${String(week.index)}`}
          </SvgText>
        ) : null
      )}
    </>
  )
}

export interface GoalTrajectoryPlotProps extends LayerProps {
  width: number
  height: number
  /** The committed and stretch labels, from `ruleLabelSpecs`. */
  ruleLabels: RuleLabelSpec[]
  /** In-plot gridline values, from `gridLabelSpecs`; empty when the y axis is shown. */
  gridLabels: RuleLabelSpec[]
  weeks: GoalTrajectoryWeek[]
  weekStride: number
  showYLabels: boolean
  style: PlotStyle
  entrance: EntranceState
  /** A calibrating goal's hatch; null for every other status. */
  calibrating?: CalibratingMarks | null
  /** 1-based; this week's column is lit behind the marks. */
  currentWeek?: number
}

export function GoalTrajectoryPlot(props: GoalTrajectoryPlotProps) {
  const { geometry, palette, width, height, style } = props
  const ids = useDefIds()
  const layer = { geometry, palette }
  const box = planeBox(geometry.plane)
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <PlotDefs ids={ids} {...layer} leftShadowSpread={style.leftShadowSpread} />
      <Rect
        data-testid="goal-trajectory-chart-plane"
        {...box}
        rx={PLANE_RADIUS}
        fill={palette.plane}
      />
      <Gridlines {...layer} showLabels={props.showYLabels} baseline={style.baseline} />
      <G clipPath={`url(#${ids.clip})`}>
        <DeloadAndBoundaries {...layer} height={height} />
        {props.currentWeek !== undefined && (
          <CurrentWeekColumn {...layer} week={props.currentWeek} />
        )}
        {props.calibrating && <CalibratingHatch marks={props.calibrating} {...layer} />}
        <BandLayer
          geometry={geometry}
          hue={palette.bandHue}
          fade={style.bandFade}
          curve={style.bandCurve}
          dashed={Boolean(props.calibrating)}
        />
        <TargetRules {...layer} />
        <ActualLine
          {...layer}
          stroke={style.stroke}
          shadowId={ids.shadow}
          entrance={props.entrance}
        />
        <G style={popStyle(props.entrance)}>
          <NextTargetMark {...layer} stroke={style.stroke} />
          <CurrentWeekMark {...layer} />
        </G>
        {geometry.actuals.map((coord) => (
          <G key={coord.index} style={popStyle(props.entrance)}>
            <ActualPoint coord={coord} palette={palette} star={style.star} />
          </G>
        ))}
        <Rect data-testid="goal-trajectory-chart-inner-top" {...box} fill={`url(#${ids.top})`} />
        <Rect data-testid="goal-trajectory-chart-inner-left" {...box} fill={`url(#${ids.left})`} />
        {style.baseline === 'lip' && <PlaneLip {...layer} />}
      </G>
      <PlacedLabels fill={palette.gridLabel} labels={props.gridLabels} />
      <PlacedLabels fill={palette.rule} labels={props.ruleLabels} />
      <WeekAxis {...layer} weeks={props.weeks} stride={props.weekStride} />
    </Svg>
  )
}
