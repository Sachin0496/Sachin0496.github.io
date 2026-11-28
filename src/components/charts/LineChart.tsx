import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ChartLegend } from './ChartLegend'
import { CHART_SURFACE, formatNumber, niceMax, seriesColor, SlotRef, TEXT, useElementWidth } from './shared'

export interface LineSeries {
  name: string
  /** Colour slot for this series. */
  slot?: SlotRef
  /** One value per x label. `null` means not measured: the line breaks there and no marker is drawn. */
  values: (number | null)[]
}

export interface ReferenceLine {
  value: number
  label: string
}

interface Props {
  /** One label per x position, shared by every series. */
  xLabels: string[]
  /** Caption under the x labels (e.g. the unit of the x axis). */
  xTitle?: string
  series: LineSeries[]
  /** Fixed top of the y axis. Defaults to a clean value above the largest point. */
  yMax?: number
  /** Horizontal threshold lines, labelled at the left. */
  referenceLines?: ReferenceLine[]
  /** Accessible title and the caption of the visually hidden data table. */
  title: string
  valueFormat?: (n: number) => string
}

const HEIGHT = 262
const PAD = { top: 16, right: 16, bottom: 50, left: 44 }

/** Multi-series line chart: 2px lines, 8px markers with a surface ring, legend, crosshair tooltip with keyboard focus. */
export function LineChart({ xLabels, xTitle, series, yMax, referenceLines = [], title, valueFormat = formatNumber }: Props) {
  const [ref, width] = useElementWidth<HTMLDivElement>(560)
  const [active, setActive] = useState<number | null>(null)

  const n = xLabels.length
  const plotL = PAD.left
  const plotR = Math.max(plotL + 40, width - PAD.right)
  const plotT = PAD.top
  const plotB = HEIGHT - PAD.bottom
  const plotW = plotR - plotL
  const plotH = plotB - plotT
  const max = yMax ?? niceMax(Math.max(...series.flatMap((s) => s.values.map((v) => v ?? 0)), 0))

  const px = (i: number) => (n <= 1 ? (plotL + plotR) / 2 : plotL + (i / (n - 1)) * plotW)
  const py = (v: number) => plotB - (v / max) * plotH
  const ticks = [0, 1, 2, 3, 4]
  // Keep x labels from colliding: show every k-th one.
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(plotW / 64))))

  const clampIndex = (i: number) => Math.min(n - 1, Math.max(0, i))
  const nearestIndex = (clientX: number, left: number) => {
    if (n <= 1) return 0
    const x = clientX - left - plotL
    return clampIndex(Math.round((x / plotW) * (n - 1)))
  }

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setActive(nearestIndex(e.clientX, box.left))
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const cur = active ?? n - 1
    if (e.key === 'ArrowRight') setActive(clampIndex(cur + 1))
    else if (e.key === 'ArrowLeft') setActive(clampIndex(cur - 1))
    else if (e.key === 'Home') setActive(0)
    else if (e.key === 'End') setActive(n - 1)
    else return
    e.preventDefault()
  }

  const shownValue = (v: number | null | undefined) => (v === null || v === undefined ? '—' : valueFormat(v))
  /** Last measured point of a series, with its index and screen y. */
  const endpoint = (values: (number | null)[]) => {
    let i = -1
    values.forEach((v, j) => {
      if (v !== null) i = j
    })
    return i < 0 ? null : { i, y: py(values[i] as number) }
  }
  const endsArr = series.map((s) => endpoint(s.values))
  const tipLeft = active !== null ? Math.min(Math.max(8, px(active) + 12), Math.max(8, width - 176)) : 0

  return (
    <div ref={ref} className="relative w-full">
      <div
        tabIndex={0}
        role="group"
        aria-label={`${title}. Use the left and right arrow keys to move through the data.`}
        onKeyDown={onKeyDown}
        onFocus={() => setActive((a) => a ?? n - 1)}
        onBlur={() => setActive(null)}
        className="outline-none"
      >
        <svg
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          className="block overflow-visible select-none"
          onPointerMove={onPointerMove}
          onPointerLeave={() => setActive(null)}
          aria-hidden="true"
        >
          {ticks.map((t) => {
            const v = (max * t) / 4
            const y = py(v)
            return (
              <g key={t}>
                <line x1={plotL} x2={plotR} y1={y} y2={y} stroke={TEXT.grid} strokeWidth={1} />
                <text x={plotL - 8} y={y + 4} textAnchor="end" fill={TEXT.muted} fontSize={11} className="tabular-nums">
                  {valueFormat(v)}
                </text>
              </g>
            )
          })}

          {referenceLines.map((r) => (
            <g key={r.label}>
              <line x1={plotL} x2={plotR} y1={py(r.value)} y2={py(r.value)} stroke={TEXT.secondary} strokeWidth={1} />
              <text x={plotL + 6} y={py(r.value) - 5} fill={TEXT.secondary} fontSize={11}>
                {r.label}
              </text>
            </g>
          ))}

          {xLabels.map((label, i) =>
            i % every === 0 || i === n - 1 ? (
              <text key={`${label}-${i}`} x={px(i)} y={plotB + 16} textAnchor="middle" fill={TEXT.muted} fontSize={11}>
                {label}
              </text>
            ) : null,
          )}
          {xTitle && (
            <text x={(plotL + plotR) / 2} y={HEIGHT - 4} textAnchor="middle" fill={TEXT.secondary} fontSize={11}>
              {xTitle}
            </text>
          )}

          {active !== null && (
            <line x1={px(active)} x2={px(active)} y1={plotT} y2={plotB} stroke={TEXT.secondary} strokeWidth={1} />
          )}

          {series.map((s, si) => {
            const color = seriesColor(s.slot ?? 0)
            // Break the path at each missing value so a gap is drawn as a gap.
            let pen = false
            let d = ''
            s.values.forEach((v, i) => {
              if (v === null) {
                pen = false
                return
              }
              d += `${pen ? 'L' : 'M'}${px(i)},${py(v)} `
              pen = true
            })
            const end = endsArr[si]
            // Endpoint labels sit above their point; when another series ends just above, this one goes below.
            const crowded =
              end !== null && endsArr.some((o, j) => j !== si && o !== null && o.i === end.i && o.y < end.y && end.y - o.y < 24)
            return (
              <g key={s.name}>
                <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                {s.values.map((v, i) =>
                  v === null ? null : (
                    <circle key={i} cx={px(i)} cy={py(v)} r={active === i ? 6 : 4} fill={color} stroke={CHART_SURFACE} strokeWidth={2} />
                  ),
                )}
                {/* Direct label on the last measured point only. */}
                {end !== null && (
                  <text
                    x={px(end.i)}
                    y={end.y + (crowded ? 18 : -12)}
                    textAnchor="end"
                    fill={TEXT.primary}
                    fontSize={12}
                    className="tabular-nums"
                    stroke={CHART_SURFACE}
                    strokeWidth={4}
                    paintOrder="stroke"
                  >
                    {shownValue(s.values[end.i])}
                  </text>
                )}
              </g>
            )
          })}
        </svg>

        {active !== null && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 w-44 border border-paper/15 px-3 py-2"
            style={{ background: CHART_SURFACE, left: tipLeft, top: 8 }}
          >
            <div className="mono text-[10px] text-paper/60">{xLabels[active]}</div>
            <ul className="mt-1 space-y-1">
              {series.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="flex min-w-0 items-center gap-2 text-paper/75">
                    <span aria-hidden="true" className="h-[2px] w-3 shrink-0" style={{ background: seriesColor(s.slot ?? 0) }} />
                    <span className="truncate">{s.name}</span>
                  </span>
                  <span className="heavy tabular-nums text-paper">{shownValue(s.values[active])}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {series.length >= 2 && <ChartLegend items={series.map((s) => ({ name: s.name, slot: s.slot ?? 0 }))} shape="line" />}

      <div className="sr-only">
        <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{xTitle ?? 'Point'}</th>
            {series.map((s) => (
              <th key={s.name} scope="col">
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {xLabels.map((label, i) => (
            <tr key={`${label}-${i}`}>
              <th scope="row">{label}</th>
              {series.map((s) => (
                <td key={s.name}>{shownValue(s.values[i])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  )
}
