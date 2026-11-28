import { useState } from 'react'
import { ChartLegend } from './ChartLegend'
import { CHART_SURFACE, formatNumber, niceMax, seriesColor, SlotRef, SeriesDef, TEXT, useElementWidth, wrapLabel } from './shared'

export interface BarDatum {
  label: string
  value: number
  /** Colour slot for this bar (colour follows the category, not the row). Defaults to slot 0. */
  slot?: SlotRef
  /** Shown instead of the formatted value at the bar end (e.g. a range). The tooltip and table show the same text. */
  valueLabel?: string
}

interface Props {
  data: BarDatum[]
  /** Accessible title and the caption of the visually hidden data table. */
  title: string
  valueFormat?: (n: number) => string
  /** Legend for colour-by-category. Shown only with two or more entries. */
  legend?: SeriesDef[]
}

const ROW_H = 40
const BAR_H = 14 // thin mark, well under the 24px cap
const TOP = 8
const AXIS_H = 26
const LABEL_MAX_W = 200

/** Horizontal bars: values labelled at the bar end, recessive grid, wrapped category labels, keyboard + hover tooltip. */
export function BarChart({ data, title, valueFormat = formatNumber, legend }: Props) {
  const [ref, width] = useElementWidth<HTMLDivElement>(560)
  const [active, setActive] = useState<number | null>(null)

  const shown = (d: BarDatum) => d.valueLabel ?? valueFormat(d.value)
  const labelW = Math.min(LABEL_MAX_W, Math.round(width * 0.46))
  const x0 = labelW + 12
  const longest = Math.max(1, ...data.map((d) => shown(d).length))
  const valueGutter = Math.max(40, Math.ceil(longest * 7.2) + 10)
  const plotW = Math.max(40, width - x0 - valueGutter)
  const max = niceMax(Math.max(...data.map((d) => d.value), 0))
  const height = TOP + data.length * ROW_H + AXIS_H
  const maxChars = Math.max(8, Math.floor(labelW / 7.2))
  // Narrow plots keep three axis ticks so the labels do not run into each other.
  const ticks = plotW < 220 ? [0, 2, 4] : [0, 1, 2, 3, 4]

  return (
    <div ref={ref} className="relative w-full">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={title} className="block overflow-visible select-none" onPointerLeave={() => setActive(null)}>
        {ticks.map((t) => {
          const x = x0 + (t / 4) * plotW
          return (
            <g key={t}>
              <line x1={x} x2={x} y1={TOP} y2={TOP + data.length * ROW_H} stroke={TEXT.grid} strokeWidth={1} />
              <text x={x} y={height - 6} textAnchor={t === 0 ? 'start' : t === 4 ? 'end' : 'middle'} fill={TEXT.muted} fontSize={11}>
                {valueFormat((max * t) / 4)}
              </text>
            </g>
          )
        })}

        {data.map((d, i) => {
          const y = TOP + i * ROW_H
          const cy = y + ROW_H / 2
          const barY = y + (ROW_H - BAR_H) / 2
          const w = Math.max(0, (d.value / max) * plotW)
          const r = Math.min(4, BAR_H / 2, w)
          const isActive = active === i
          const color = seriesColor(d.slot ?? 0)
          const lines = wrapLabel(d.label, maxChars, 2)
          // Path with a 4px rounded data end (right) and a square baseline end (left).
          const bar =
            w > 0
              ? `M${x0},${barY} H${x0 + w - r} A${r},${r} 0 0 1 ${x0 + w},${barY + r} V${barY + BAR_H - r} A${r},${r} 0 0 1 ${x0 + w - r},${barY + BAR_H} H${x0} Z`
              : ''
          return (
            <g
              key={`${d.label}-${i}`}
              tabIndex={0}
              role="img"
              aria-label={`${d.label}: ${shown(d)}`}
              className="outline-none"
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              {/* Full-row hit target, larger than the painted mark. */}
              <rect x={0} y={y} width={width} height={ROW_H} fill="transparent" />
              <text fill={TEXT.primary} fontSize={13}>
                {lines.map((line, li) => (
                  <tspan key={li} x={0} y={lines.length === 1 ? cy + 4 : cy - 3 + li * 15}>
                    {line}
                  </tspan>
                ))}
              </text>
              {bar && <path d={bar} fill={color} stroke={isActive ? TEXT.primary : 'none'} strokeWidth={isActive ? 1 : 0} />}
              {w > 0 && (
                <text x={x0 + w + 8} y={cy + 4} fill={isActive ? TEXT.primary : TEXT.secondary} fontSize={12} className="tabular-nums">
                  {shown(d)}
                </text>
              )}
            </g>
          )
        })}
        <line x1={x0} x2={x0} y1={TOP} y2={TOP + data.length * ROW_H} stroke={TEXT.grid} strokeWidth={1} />
      </svg>

      {active !== null && data[active] && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-10 min-w-[9rem] -translate-y-full border border-paper/15 px-3 py-2"
          style={{
            background: CHART_SURFACE,
            left: Math.min(Math.max(0, x0 + (data[active].value / max) * plotW + 8), Math.max(0, width - 160)),
            top: TOP + active * ROW_H + (ROW_H - BAR_H) / 2 - 6,
          }}
        >
          <div className="mono text-[10px] text-paper/60">{data[active].label}</div>
          <div className="heavy text-[1.25rem] tabular-nums text-paper">{shown(data[active])}</div>
        </div>
      )}

      {legend && legend.length >= 2 && <ChartLegend items={legend} shape="bar" />}

      <div className="sr-only">
        <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={`${d.label}-${i}`}>
              <td>{d.label}</td>
              <td>{shown(d)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  )
}
