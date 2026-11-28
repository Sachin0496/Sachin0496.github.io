/**
 * Data for the blog charts. Every number here comes from the bonsai 2.5 blog data files
 * (bonsai25.json, inkling_predator.json, inklingloop.json and the matching .md notes, osaurus.md).
 * IDs are fixed: the article references them. Values are the data files' values, not rounded.
 */
import type { SeriesDef, SlotRef } from './shared'

interface ChartBase {
  /** Accessible title, and the caption of the hidden data table. */
  title: string
  /** What the numbers are, and their unit. */
  units: string
  /** Where the numbers come from (measured, reported, or estimated). */
  source: string
  /** A caveat or an excluded result, shown under the chart. */
  annotation?: string
}

export interface BarSpec extends ChartBase {
  kind: 'bar'
  bars: { label: string; value: number; slot?: SlotRef; valueLabel?: string }[]
  legend?: SeriesDef[]
}

export interface LineSpec extends ChartBase {
  kind: 'line'
  xLabels: string[]
  xTitle?: string
  series: { name: string; slot: SlotRef; values: (number | null)[] }[]
  yMax?: number
  referenceLines?: { value: number; label: string }[]
}

export interface ScatterPoint {
  name: string
  /** Index into `groups`. */
  group: number
  x: number
  y: number
  /** Direct label for the few key points. Everything else is read from the tooltip or the table. */
  label?: { text: string; dx: number; dy: number; anchor: 'start' | 'end' }
}

export interface ScatterSpec extends ChartBase {
  kind: 'scatter'
  xAxis: { title: string; min: number; max: number; log: true; ticks: number[]; tickLabels: string[] }
  yAxis: { title: string; min: number; max: number; ticks: number[]; tickLabels: string[] }
  groups: SeriesDef[]
  points: ScatterPoint[]
  refX?: { value: number; label: string }
  refY?: { value: number; label: string }
}

export type ChartSpec = BarSpec | LineSpec | ScatterSpec

export type ChartId =
  | 'bonsai-decode-depth'
  | 'kv-at-256k'
  | 'inkling-32k-engines'
  | 'inkling-drafters-cost'
  | 'inkling-depth'
  | 'inklingloop-engine-progress'
  | 'kv-compression-tradeoff'
  | 'expert-cache-miss'
  | 'osaurus-ram'

const MEASURED_LAPTOP = 'Measured on an RTX 4060 Laptop (8 GB), Nov 2026.'

export const CHARTS: Record<ChartId, ChartSpec> = {
  'bonsai-decode-depth': {
    kind: 'line',
    title: 'Ternary Bonsai 2.5 27B decode speed as the context fills, by KV cache type',
    units: 'decode tok/s (tokens generated per second), at 0, 8K, 16K and 32K tokens already in context',
    source: `${MEASURED_LAPTOP} PrismML llama.cpp fork, flash attention, all layers on the GPU, MTP off.`,
    annotation:
      'Several runs were flagged as possibly thermally affected (86 to 91 C), so absolute speeds may be a few percent low. 48K and 64K were not run.',
    xLabels: ['0', '8K', '16K', '32K'],
    xTitle: 'Tokens already in context',
    series: [
      { name: 'q8_0 KV', slot: 0, values: [36.88, 35.22, 33.68, 30.98] },
      { name: 'q4_0 KV', slot: 1, values: [36.76, 35.74, 34.56, 32.33] },
    ],
    yMax: 40,
  },

  'kv-at-256k': {
    kind: 'bar',
    title: 'KV cache size at 262,144 tokens, by model and cache type',
    units: 'GiB of KV cache at 262,144 tokens (KV only)',
    source:
      'Derived from each model’s architecture (bytes per token times 262,144). Bonsai f16 and q4_0 were cross-checked against a 4,096-token measurement; the Inkling values are estimates.',
    annotation: 'Model weights and Bonsai’s fixed recurrent state (about 150 MiB) are not included.',
    bars: [
      { label: 'Bonsai, f16', value: 16, slot: 0 },
      { label: 'Bonsai, q8_0', value: 8.5, slot: 0 },
      { label: 'Bonsai, q4_0', value: 4.5, slot: 0 },
      { label: 'Inkling, f16', value: 8, slot: 1 },
      { label: 'Inkling, q4_0', value: 2.25, slot: 1 },
    ],
    legend: [
      { name: 'Ternary Bonsai 2.5 27B', slot: 0 },
      { name: 'Inkling 2 Mini', slot: 1 },
    ],
  },

  'inkling-32k-engines': {
    kind: 'bar',
    title: 'Inkling 2 Mini decode speed at 32K context, by engine and routing',
    units: 'decode tok/s, short prompts, 256 tokens generated, 32K context',
    source: `${MEASURED_LAPTOP} Engines: llama.cpp b12815 and the Strata engine.`,
    annotation:
      'Not shown: a tail-skip rank 2 run at 66.9 tok/s. Its output is marked as garbled in the project ledger, so the rank 3 run is shown instead.',
    bars: [
      { label: 'Strata IQ3_S, tail-skip rank 3', value: 56.73, slot: 1 },
      { label: 'Strata SQ-10 + drafter + turbo-max', value: 47.74, slot: 1 },
      { label: 'llama.cpp Q2_K_XL', value: 45.16, slot: 0 },
      { label: 'Strata SQ-10 + drafter', value: 39.68, slot: 0 },
      { label: 'Strata IQ3_S', value: 33.1, slot: 0 },
    ],
    legend: [
      { name: 'Exact', slot: 0 },
      { name: 'Approximate routing (answers can change)', slot: 1 },
    ],
  },

  'inkling-drafters-cost': {
    kind: 'bar',
    title: 'Inkling 2 Mini on llama.cpp: decode speed with and without a drafter',
    units: 'decode tok/s, llama.cpp b12815, Q2_K_XL weights, KV q4_0',
    source: `${MEASURED_LAPTOP} Drafters: DSpark, DFlash2 and Intuit-DSpark.`,
    annotation:
      'Acceptance at 32K: DSpark 49%, DFlash2 39%, Intuit-DSpark 30%. Every drafter tested was slower than no drafter, at both contexts.',
    bars: [
      { label: '32K, no drafter', value: 45.16, slot: 0 },
      { label: '32K, DSpark', value: 14.65, slot: 0 },
      { label: '32K, DFlash2', value: 9.94, slot: 0 },
      { label: '32K, Intuit-DSpark', value: 9.66, slot: 0 },
      { label: '256K, no drafter', value: 9.17, slot: 1 },
      { label: '256K, DFlash2', value: 7.67, slot: 1 },
    ],
    legend: [
      { name: '32K context', slot: 0 },
      { name: '256K context', slot: 1 },
    ],
  },

  'inkling-depth': {
    kind: 'bar',
    title: 'Inkling 2 Mini decode speed on the Strata engine, by how full the context is',
    units: 'decode tok/s, IQ3_S weights, KV k8v4, no drafter',
    source: `${MEASURED_LAPTOP} Strata engine; the KV cache sits in GPU memory first, then host RAM.`,
    annotation:
      '200K: not measured. An earlier 46.5 tok/s run at about 200K reused 0 tokens and decoded at about 28 tokens of context, so it is left out.',
    bars: [
      { label: '32K filled (elastic KV)', value: 16.58, slot: 0 },
      { label: '128K filled (KV in RAM)', value: 3.74, slot: 0 },
      { label: '500K filled (KV in RAM)', value: 0.27, slot: 0 },
    ],
  },

  'inklingloop-engine-progress': {
    kind: 'line',
    title: 'InklingLoop custom engine decode speed across versions, chat workload',
    units: 'decode tok/s, chat workload, valid runs only',
    source:
      'Project ledger (InklingLoop). Two Kaggle Tesla T4 GPUs. The project’s own engine, not llama.cpp.',
    annotation:
      'The first two versions used bf16 weights; from v3 on, fp16. The 8 GB laptop track (3.7 to 15.8 tok/s on other workloads) is not plotted. At v15, int8 dense weights reached 33.8 tok/s plain and 42.1 with SDPA attention.',
    xLabels: ['v1', 'v2', 'v3', 'v4', 'v7', 'v8', 'v10', 'v11', 'v12', 'v14', 'v15'],
    xTitle: 'Engine version',
    series: [
      { name: 'Plain decoding', slot: 0, values: [15.23, 13.55, 19.15, 19.33, 20.55, null, 21.85, 27.13, null, null, 27.69] },
      { name: 'Speculative, 4-token drafter', slot: 1, values: [null, 7.19, null, 27.6, 28.98, 28.44, 30.33, 30.22, 30.7, 29.99, 32.17] },
    ],
    yMax: 40,
  },

  'kv-compression-tradeoff': {
    kind: 'scatter',
    title: 'KV cache compression: bytes per token against KL divergence, InklingLoop variants',
    units: 'KV bytes per token (log scale) against KL divergence from the f16 cache (lower is closer to the original)',
    source:
      'Measured in three eval runs: the zero-training bridge set, the latent codec runs, and the per-type GPU sweep. Compare points within a colour, not across colours.',
    annotation:
      'No measured variant is under 850 bytes with KL below 0.02. The two that pass the 0.02 gate are full FP4/FP4 (9,216 B) and resquant FP4/INT2 (7,168 B). Training-free PCA variants have no KL in the ledger and are not shown. Six FP4 stream variants errored and are not shown.',
    xAxis: {
      title: 'KV bytes per token (log scale)',
      min: 400,
      max: 40000,
      log: true,
      ticks: [500, 1000, 2000, 4000, 8000, 16000, 32000],
      tickLabels: ['500', '1K', '2K', '4K', '8K', '16K', '32K'],
    },
    yAxis: {
      title: 'KL divergence',
      min: 0,
      max: 0.3,
      ticks: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3],
      tickLabels: ['0', '0.05', '0.10', '0.15', '0.20', '0.25', '0.30'],
    },
    groups: [
      { name: 'Zero-training bridge', slot: 0 },
      { name: 'Trained or closed-form codec', slot: 1 },
      { name: 'Per-type GPU sweep', slot: 2 },
      { name: 'Reference (f16 or lossless)', slot: 'ink' },
    ],
    points: [
      { name: 'consensus 2x4 INT2', group: 0, x: 800, y: 0.040245 },
      { name: 'split WPCA K4V2', group: 0, x: 1004, y: 0.115841 },
      { name: 'split WPCA FP4', group: 0, x: 1008, y: 0.138988 },
      { name: 'consensus 2x4 FP4', group: 0, x: 1008, y: 0.049186 },
      { name: 'full INT2/INT2', group: 0, x: 5120, y: 0.024665 },
      { name: 'stream 85% FP16', group: 0, x: 5120, y: 0.057092 },
      { name: 'full INT3/INT2', group: 0, x: 6144, y: 0.010034 },
      { name: 'full FP4/INT2', group: 0, x: 7168, y: 0.00799 },
      { name: 'resquant FP4/INT2', group: 0, x: 7168, y: 0.004892 },
      { name: 'stream 75% FP16', group: 0, x: 8192, y: 0.0552 },
      { name: 'full FP4/FP4', group: 0, x: 9216, y: 0.003102 },
      { name: 'stream 50% FP16', group: 0, x: 16384, y: 0.038137 },
      { name: 'loop share P0 FP16', group: 0, x: 16384, y: 0.044228 },
      { name: 'loop share P2 FP16', group: 0, x: 16384, y: 0.021338 },
      { name: 'loop share P12 FP16', group: 0, x: 24576, y: 0.016861 },
      { name: 'WPCA B504', group: 1, x: 504, y: 0.2589 },
      { name: 'trained B504', group: 1, x: 504, y: 0.219 },
      { name: 'PCA B720', group: 1, x: 720, y: 0.2614 },
      { name: 'WPCA B720, no renorm', group: 1, x: 720, y: 0.1895 },
      { name: 'WPCA B720', group: 1, x: 720, y: 0.1723 },
      {
        name: 'trained B720',
        group: 1,
        x: 720,
        y: 0.164,
        label: { text: 'trained, 720 B: KL 0.164', dx: 10, dy: -6, anchor: 'start' },
      },
      { name: 'WPCA B1008', group: 1, x: 1008, y: 0.1054 },
      { name: 'trained B1008', group: 1, x: 1008, y: 0.1062 },
      { name: 'q8_0 / q8_0', group: 2, x: 17408, y: 0.001946 },
      { name: 'f8_e4m3 / f8_e4m3', group: 2, x: 16384, y: 0.002947 },
      { name: 'q8_0 / q4_0', group: 2, x: 13312, y: 0.004975 },
      { name: 'q5_0 / q4_0', group: 2, x: 10240, y: 0.005382 },
      { name: 'q4_0 / q4_0', group: 2, x: 9216, y: 0.007102 },
      { name: 'f16 / f16 baseline', group: 3, x: 32768, y: 0 },
      { name: 'lossless tiered offload', group: 3, x: 32768, y: 0.0015 },
    ],
    refX: { value: 850, label: '850 B target' },
    refY: { value: 0.02, label: 'KL 0.02 gate' },
  },

  'expert-cache-miss': {
    kind: 'line',
    title: 'Inkling 2 Mini expert cache miss rate against GPU cache size, by policy',
    units: 'miss rate (%): share of expert lookups not already in the GPU cache',
    source: 'Measured with a cache simulation over routing traces (g0_cache_sim). 14.6 GiB of expert weights in total.',
    annotation:
      'At 4.5 GiB, LRU misses 14.1% and passes the G0 gate (15%). An oracle that knows the future would miss 5.9% at the same size.',
    xLabels: ['2.5', '3.0', '3.5', '4.0', '4.5', '5.0'],
    xTitle: 'Expert cache size (GiB)',
    series: [
      { name: 'LRU', slot: 0, values: [26.37, 22.52, 19.34, 16.58, 14.13, 11.97] },
      { name: 'LFU', slot: 1, values: [36.36, 31.19, 26.82, 23.03, 19.76, 16.9] },
      { name: 'Static (per byte)', slot: 2, values: [51.63, 46.4, 41.83, 37.72, 33.69, 30.1] },
    ],
    yMax: 60,
    referenceLines: [{ value: 15, label: 'G0 gate, 15%' }],
  },

  'osaurus-ram': {
    kind: 'bar',
    title: 'Estimated RAM for Inkling 2 Mini at a 230K-token conversation, with and without saved prefixes in RAM',
    units: 'GB, estimated RAM for weights, live KV cache and saved prefixes',
    source:
      'Estimated from the model’s config and file listing. The 11 GB of saved prefixes is from the Osaurus test. Not run on this laptop: the quant only runs on Apple silicon.',
    annotation:
      'The Osaurus post reports 36 to 38 GB. Our recalculation is about 2 GB lower; the gap is not explained.',
    bars: [
      { label: 'Weights only (file size)', value: 15.64, slot: 0, valueLabel: '15.6' },
      { label: 'Weights + live KV at 230K', value: 23.3, slot: 0, valueLabel: '23.3' },
      { label: '+ 11 GB saved prefixes in RAM', value: 34.5, slot: 0, valueLabel: '34 to 35' },
    ],
  },
}
