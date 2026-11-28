import { useState } from 'react'
import { ChartLegend } from './ChartLegend'
import type { ScatterSpec } from './data'
import { CHART_SURFACE, formatNumber, seriesColor, TEXT, useElementWidth } from './shared'

/**
 * Scatter with a log x axis and a linear y axis, two labelled threshold lines, direct labels on the key points only.
 * Each point has a 24px hit area; hover and keyboard focus show the same tooltip.
 */
export function ScatterChart({ spec }: { spec: ScatterSpec }) {
  const [ref, width] = useElementWidth<HTMLDivElement>(560)
  const [active, setActive] = useState<number | null>(null)

  const { xAxis, yAxis, groups, points } = spec
  const height = width < 420 ? 300 : 340
  const PAD = { top: 16, right: 16, bottom: 58, left: 46 }
  const plotL = PAD.left
  const plotR = Math.max(plotL + 80, width - PAD.right)
  const plotT = PAD.top
  const plotB = height - PAD.bottom
  const plotW = plotR - plotL
  const plotH = plotB - plotT

  const lx0 = Math.log10(xAxis.min)
  const lx1 = Math.log10(xAxis.max)
  const px = (v: number) => plotL + ((Math.log10(v) - lx0) / (lx1 - lx0)) * plotW
  const py = (v: number) => plotB - ((v - yAxis.min) / (yAxis.max - yAxis.min)) * plotH

  const tipW = 180
  const tip = active !== null ? points[active] : null

  return (
    <div ref={ref} className="relative w-full">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={spec.title} className="block overflow-visible select-none" onPointerLeave={() => setActive(null)}>
        {yAxis.ticks.map((t, i) => (
          <g key={`y${t}`}>
            <line x1={plotL} x2={plotR} y1={py(t)} y2={py(t)} stroke={TEXT.grid} strokeWidth={1} />
            <text x={plotL - 8} y={py(t) + 4} textAnchor="end" fill={TEXT.muted} fontSize={11} className="tabular-nums">
              {yAxis.tickLabels[i]}
            </text>
          </g>
        ))}

        {xAxis.ticks.map((t, i) => (
          <text key={`x${t}`} x={px(t)} y={plotB + 16} textAnchor="middle" fill={TEXT.muted} fontSize={11} className="tabular-nums">
            {xAxis.tickLabels[i]}
          </text>
        ))}
        <text x={(plotL + plotR) / 2} y={plotB + 34} textAnchor="middle" fill={TEXT.secondary} fontSize={11}>
          {xAxis.title}
        </text>
        <text x={plotL} y={plotT - 4} fill={TEXT.secondary} fontSize={11}>
          {yAxis.title}
        </text>

        {spec.refX && (
          <g>
            <line x1={px(spec.refX.value)} x2={px(spec.refX.value)} y1={plotT} y2={plotB} stroke={TEXT.secondary} strokeWidth={1} />
            <text x={px(spec.refX.value) + 6} y={plotT + 12} fill={TEXT.secondary} fontSize={11}>
              {spec.refX.label}
            </text>
          </g>
        )}
        {spec.refY && (
          <g>
            <line x1={plotL} x2={plotR} y1={py(spec.refY.value)} y2={py(spec.refY.value)} stroke={TEXT.secondary} strokeWidth={1} />
            <text x={plotR - 2} y={py(spec.refY.value) - 6} textAnchor="end" fill={TEXT.secondary} fontSize={11} stroke={CHART_SURFACE} strokeWidth={4} paintOrder="stroke">
              {spec.refY.label}
            </text>
          </g>
        )}

        {points.map((p, i) => {
          const cx = px(p.x)
          const cy = py(p.y)
          const isActive = active === i
          const color = seriesColor(groups[p.group].slot)
          return (
            <g
              key={`${p.name}-${i}`}
              tabIndex={0}
              role="img"
              aria-label={`${p.name}: ${formatNumber(p.x)} bytes per token, KL ${p.y}`}
              className="outline-none"
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              {/* 24px hit area, larger than the 9px painted dot. */}
              <circle cx={cx} cy={cy} r={12} fill="transparent" />
              <circle cx={cx} cy={cy} r={isActive ? 6 : 4.5} fill={color} stroke={CHART_SURFACE} strokeWidth={2} />
              {p.label && (
                <text
                  x={cx + p.label.dx}
                  y={cy + p.label.dy}
                  textAnchor={p.label.anchor}
                  fill={TEXT.primary}
                  fontSize={12}
                  stroke={CHART_SURFACE}
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {p.label.text}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-10 border border-paper/15 px-3 py-2"
          style={{
            background: CHART_SURFACE,
            width: tipW,
            left: px(tip.x) < width / 2 ? Math.min(px(tip.x) + 14, width - tipW - 4) : Math.max(4, px(tip.x) - tipW - 14),
            top: Math.min(Math.max(4, py(tip.y) - 20), height - 80),
          }}
        >
          <div className="mono text-[10px] text-paper/60">{tip.name}</div>
          <div className="mt-1 text-[12px] text-paper/75">
            <span className="heavy tabular-nums text-paper">{formatNumber(tip.x)}</span> bytes per token
          </div>
          <div className="text-[12px] text-paper/75">
            KL <span className="heavy tabular-nums text-paper">{tip.y.toFixed(4)}</span>
          </div>
        </div>
      )}

      <ChartLegend items={groups} shape="dot" />

      <div className="sr-only">
        <table>
        <caption>{spec.title}</caption>
        <thead>
          <tr>
            <th scope="col">Variant</th>
            <th scope="col">Group</th>
            <th scope="col">KV bytes per token</th>
            <th scope="col">KL divergence</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p, i) => (
            <tr key={`${p.name}-${i}`}>
              <td>{p.name}</td>
              <td>{groups[p.group].name}</td>
              <td>{formatNumber(p.x)}</td>
              <td>{p.y.toFixed(4)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  )
}
