import { seriesColor, type SeriesDef } from './shared'

/** Legend for two or more series. Each key mirrors its mark: a square for bars, a stroke for lines, a dot for points. */
export function ChartLegend({ items, shape }: { items: SeriesDef[]; shape: 'bar' | 'line' | 'dot' }) {
  const keyClass = shape === 'line' ? 'h-[2px] w-4' : shape === 'dot' ? 'h-2.5 w-2.5 rounded-full' : 'h-2.5 w-2.5'
  return (
    <ul className="mono mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-paper/75" aria-label="Legend">
      {items.map((s) => (
        <li key={s.name} className="flex items-center gap-2">
          <span aria-hidden="true" className={`shrink-0 ${keyClass}`} style={{ background: seriesColor(s.slot) }} />
          {s.name}
        </li>
      ))}
    </ul>
  )
}

/** Unit, source and any caveat, printed under each chart so the numbers carry their provenance. */
export function ChartNotes({ units, source, annotation }: { units: string; source: string; annotation?: string }) {
  return (
    <div className="mono mt-5 space-y-1.5 border-t border-paper/12 pt-3 text-[11px] leading-relaxed text-paper/55">
      <p>Unit: {units}</p>
      <p>Source: {source}</p>
      {annotation && <p className="text-paper/70">Note: {annotation}</p>}
    </div>
  )
}
