import type { ReactNode } from 'react'
import { BarChart } from './BarChart'
import { ChartNotes } from './ChartLegend'
import { LineChart } from './LineChart'
import { ScatterChart } from './ScatterChart'
import { CHARTS, type ChartSpec } from './data'

/**
 * Chart registry. Posts reference charts by id (`{ type: 'chart', chartId }`).
 * Charts with data live in `data.ts` and render from their spec; the placeholder id stays for the scaffold.
 * Charts draw on the ink card the reader places them in (see CHART_SURFACE).
 */
const PLACEHOLDERS = new Map<string, () => ReactNode>([
  [
    'draft-bars',
    () => (
      <BarChart
        title="Placeholder comparison of three models"
        data={[
          { label: 'Model A', value: 3.37 },
          { label: 'Model B', value: 3.71 },
          { label: 'Model C', value: 2.9 },
        ]}
        valueFormat={(n) => `${n.toFixed(2)} s`}
      />
    ),
  ],
])

function renderSpec(spec: ChartSpec): ReactNode {
  switch (spec.kind) {
    case 'bar':
      return (
        <>
          <BarChart title={spec.title} data={spec.bars} legend={spec.legend} />
          <ChartNotes units={spec.units} source={spec.source} annotation={spec.annotation} />
        </>
      )
    case 'line':
      return (
        <>
          <LineChart title={spec.title} xLabels={spec.xLabels} xTitle={spec.xTitle} series={spec.series} yMax={spec.yMax} referenceLines={spec.referenceLines} />
          <ChartNotes units={spec.units} source={spec.source} annotation={spec.annotation} />
        </>
      )
    case 'scatter':
      return (
        <>
          <ScatterChart spec={spec} />
          <ChartNotes units={spec.units} source={spec.source} annotation={spec.annotation} />
        </>
      )
  }
}

export function renderChart(chartId: string): ReactNode {
  if (Object.prototype.hasOwnProperty.call(CHARTS, chartId)) return renderSpec(CHARTS[chartId as keyof typeof CHARTS])
  const placeholder = PLACEHOLDERS.get(chartId)
  if (!placeholder) {
    if (import.meta.env.DEV) console.warn(`Unknown chart id: ${chartId}`)
    return null
  }
  return placeholder()
}

export { BarChart } from './BarChart'
export { LineChart } from './LineChart'
export { ScatterChart } from './ScatterChart'
export type { BarDatum } from './BarChart'
export type { LineSeries, ReferenceLine } from './LineChart'
export type { ChartId, ChartSpec } from './data'
