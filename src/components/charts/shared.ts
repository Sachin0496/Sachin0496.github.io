import { useEffect, useRef, useState } from 'react'

/**
 * Chart palette. Validated with dataviz/scripts/validate_palette.js --mode dark
 * on the chart surface below. Slot 1 is ember, darkened into the dark-mode lightness band.
 * Three categorical slots are the most any chart here uses; no slot was added, so no re-validation was needed.
 */
export const SERIES_COLORS = ['#d9541f', '#14a6c4', '#8f7cf0'] as const

/** A series colour: an index into SERIES_COLORS, or 'ink' for neutral reference marks (primary text token). */
export type SlotRef = number | 'ink'

export interface SeriesDef {
  name: string
  slot: SlotRef
}

/** Charts sit on the ink card (`bg-ink`), so the surface for rings and contrast is ink. */
export const CHART_SURFACE = '#111014'

/** Text tokens: charts never colour text with a series hue. */
export const TEXT = {
  primary: '#ece7dc',
  secondary: 'rgba(236, 231, 220, 0.72)',
  muted: 'rgba(236, 231, 220, 0.45)',
  grid: 'rgba(236, 231, 220, 0.12)',
} as const

export function seriesColor(slot: SlotRef) {
  return slot === 'ink' ? TEXT.primary : SERIES_COLORS[slot % SERIES_COLORS.length]
}

export function formatNumber(n: number) {
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

/** Round a maximum up to a clean tick value (1, 2, 2.5, 5, 10 × 10^k). */
export function niceMax(v: number) {
  if (!Number.isFinite(v) || v <= 0) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(v)))
  const f = v / exp
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10
  return nice * exp
}

/** Word-wraps a label to at most `maxLines` lines of about `maxChars`; the last line ends with an ellipsis if text is cut. */
export function wrapLabel(text: string, maxChars: number, maxLines = 2): string[] {
  const lines: string[] = []
  let cur = ''
  for (const word of text.split(' ')) {
    const next = cur ? `${cur} ${word}` : word
    if (next.length <= maxChars || cur === '') cur = next
    else {
      lines.push(cur)
      cur = word
    }
  }
  if (cur) lines.push(cur)
  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  const last = kept[maxLines - 1]
  kept[maxLines - 1] = `${last.slice(0, Math.max(1, maxChars - 1))}…`
  return kept
}

/** Measures an element's CSS width so the SVG can be drawn at real pixel size (crisp text). */
export function useElementWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(0, Math.floor(entry.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}
