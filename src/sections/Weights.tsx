import { useEffect, useRef } from 'react'
import { PRACTICE, PRECISION_STEPS, STATEMENT, STATS } from '../content'
import { clamp, gsap, onFrame, useReducedMotion } from '../lib/motion'

const INK_RGB = '17,16,20'

/** The statement, re-rendered at increasing precision as it scrolls into view. */
function QuantizedStatement() {
  const reduced = useReducedMotion()
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let source: HTMLCanvasElement | null = null
    let alpha: Uint8ClampedArray | null = null
    let W = 0
    let H = 0
    let dpr = 1
    let stage = -1
    let fontsReady = false
    const cache = new Map<number, HTMLCanvasElement>()

    const build = () => {
      if (!fontsReady) return
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const cssW = wrap.clientWidth
      const probe = document.createElement('canvas').getContext('2d')!
      probe.font = `800 100px Archivo`
      const widest = Math.max(...STATEMENT.map((l) => probe.measureText(l.toUpperCase()).width))
      const fs = Math.floor((cssW / widest) * 100 * 0.995)
      const lh = fs * 0.9
      const cssH = Math.ceil(lh * STATEMENT.length + fs * 0.12)
      W = Math.round(cssW * dpr)
      H = Math.round(cssH * dpr)
      canvas.width = W
      canvas.height = H
      canvas.style.height = `${cssH}px`

      source = document.createElement('canvas')
      source.width = W
      source.height = H
      const sctx = source.getContext('2d', { willReadFrequently: true })!
      sctx.scale(dpr, dpr)
      sctx.fillStyle = `rgb(${INK_RGB})`
      sctx.font = `800 ${fs}px Archivo`
      sctx.textBaseline = 'alphabetic'
      STATEMENT.forEach((line, i) => sctx.fillText(line.toUpperCase(), 0, fs * 0.8 + i * lh))
      alpha = sctx.getImageData(0, 0, W, H).data
      cache.clear()
      stage = -1
    }

    const stageCanvas = (k: number) => {
      let out = cache.get(k)
      if (out || !source || !alpha) return out
      out = document.createElement('canvas')
      out.width = W
      out.height = H
      const o = out.getContext('2d')!
      const step = PRECISION_STEPS[k]
      if (step.block <= 1) {
        o.drawImage(source, 0, 0)
      } else {
        const b = Math.max(2, Math.round(step.block * dpr * (W / dpr / 1200)))
        const gap = Math.max(1, Math.round(dpr * 0.5))
        const L = step.levels - 1
        const img = o.createImageData(W, H)
        const d = img.data
        for (let y = 0; y < H; y += b) {
          for (let x = 0; x < W; x += b) {
            const y2 = Math.min(y + b, H)
            const x2 = Math.min(x + b, W)
            let sum = 0
            let cnt = 0
            for (let yy = y; yy < y2; yy += 2) for (let xx = x; xx < x2; xx += 2) {
              sum += alpha[(yy * W + xx) * 4 + 3]
              cnt++
            }
            const a = Math.round((sum / cnt / 255) * L) / L
            if (a <= 0) continue
            const A = Math.round(a * 255)
            for (let yy = y; yy < y2 - gap; yy++) {
              for (let xx = x; xx < x2 - gap; xx++) {
                const i = (yy * W + xx) * 4
                d[i] = 17
                d[i + 1] = 16
                d[i + 2] = 20
                d[i + 3] = A
              }
            }
          }
        }
        o.putImageData(img, 0, 0)
      }
      cache.set(k, out)
      return out
    }

    const render = (k: number) => {
      const out = stageCanvas(k)
      if (!out) return
      ctx.clearRect(0, 0, W, H)
      ctx.drawImage(out, 0, 0)
      if (labelRef.current) labelRef.current.textContent = PRECISION_STEPS[k].label
    }

    // Warm the cache off the scroll path.
    let warmId = 0
    const warm = (k = 0) => {
      if (k >= PRECISION_STEPS.length) return
      warmId = window.setTimeout(() => {
        stageCanvas(k)
        warm(k + 1)
      }, 60)
    }

    const fontLoad = document.fonts ? document.fonts.load('800 100px Archivo').then(() => document.fonts.ready) : Promise.resolve()
    fontLoad.then(() => {
      fontsReady = true
      build()
      if (reduced) render(PRECISION_STEPS.length - 1)
      else warm()
    })

    const ro = new ResizeObserver(() => {
      build()
      if (reduced) render(PRECISION_STEPS.length - 1)
    })
    ro.observe(wrap)

    const stop = onFrame(() => {
      if (reduced || !source) return
      const r = wrap.getBoundingClientRect()
      const vh = window.innerHeight
      if (r.bottom < -200 || r.top > vh + 200) return
      const p = clamp((vh * 0.92 - r.top) / (vh * 0.55))
      const k = Math.min(PRECISION_STEPS.length - 1, Math.floor(p * PRECISION_STEPS.length))
      if (k !== stage) {
        stage = k
        render(k)
      }
    })

    return () => {
      stop()
      ro.disconnect()
      window.clearTimeout(warmId)
    }
  }, [reduced])

  return (
    <div>
      <div className="mono mb-5 flex items-center justify-between text-ink/55">
        <span>04 — Weights</span>
        <span>
          Precision · <span ref={labelRef} className="text-ink">INT1</span>
        </span>
      </div>
      <div ref={wrapRef} className="w-full">
        <canvas ref={canvasRef} role="img" aria-label={STATEMENT.join(' ')} className="block w-full" />
      </div>
    </div>
  )
}

function Stat({ value, decimals, prefix = '', suffix, label }: (typeof STATS)[number] & { prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduced) {
      el.textContent = value.toFixed(decimals)
      return
    }
    const o = { v: 0 }
    el.textContent = (0).toFixed(decimals)
    const tween = gsap.to(o, {
      v: value,
      duration: 1.8,
      ease: 'expo.out',
      onUpdate: () => {
        el.textContent = o.v.toFixed(decimals)
      },
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
    })
    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
    }
  }, [value, decimals, reduced])
  return (
    <div className="border-t border-ink/20 pt-4">
      <span className="heavy block text-[clamp(2.4rem,4.4vw,4.2rem)] tabular-nums">
        {prefix && <span className="normal-case">{prefix}</span>}
        <span ref={ref} />
        <span className="normal-case">{suffix}</span>
      </span>
      <span className="mono mt-3 block text-ink/60">{label}</span>
    </div>
  )
}

export function Weights() {
  return (
    <section id="weights" aria-labelledby="weights-title" className="relative bg-paper px-5 pb-28 pt-24 text-ink sm:px-10 lg:px-16">
      <h2 id="weights-title" className="sr-only">
        How I build
      </h2>
      <QuantizedStatement />

      <div className="mt-20 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
        {STATS.map((s) => (
          <Stat key={s.label} {...s} />
        ))}
      </div>

      <div className="mt-24 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-4">
        {PRACTICE.map((p, i) => (
          <div key={p.title}>
            <div className="mono flex items-center justify-between text-ink/45">
              <span>{String(i + 1).padStart(2, '0')}</span>
              <span>{p.tools.length} tools</span>
            </div>
            <h3 className="heavy mt-5 text-[2.2rem]">{p.title}</h3>
            <p className="serif mt-3 text-[1.45rem] leading-[1.15] text-ink/75">{p.line}</p>
            <ul className="mono mt-5 space-y-1.5 text-ink/65">
              {p.tools.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="h-px w-3 bg-ink/30" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
