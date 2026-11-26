import { useEffect, useRef, type RefObject } from 'react'
import { clamp, hash01, isOnScreen, onFrame } from '../lib/motion'

interface Props {
  tempRef: RefObject<number>
  hostRef: RefObject<HTMLElement | null>
}

const BUCKETS = 12

/**
 * A field of dots. Hot: brownian noise. Cold: they settle into a lower-triangular
 * lattice with a bright diagonal and a bright first column.
 */
export function DotField({ tempRef, hostRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0
    let h = 0
    let dpr = 1
    let n = 0
    let x0 = new Float32Array(0)
    let y0 = new Float32Array(0)
    let target = new Float32Array(0)
    let seedA = new Float32Array(0)
    let seedB = new Float32Array(0)
    let masked = new Uint8Array(0)
    let bx = new Float32Array(0)
    let by = new Float32Array(0)
    const counts = new Int32Array(BUCKETS)
    const styles = Array.from({ length: BUCKETS }, (_, b) => `rgba(236,231,220,${((b + 0.5) / BUCKETS).toFixed(3)})`)
    const pointer = { x: -9999, y: -9999, a: 0 }

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      const s = w < 640 ? 15 : 21
      const cols = Math.max(2, Math.floor(w / s))
      const rows = Math.max(2, Math.floor(h / s))
      const ox = (w - (cols - 1) * s) / 2
      const oy = (h - (rows - 1) * s) / 2
      n = cols * rows
      x0 = new Float32Array(n)
      y0 = new Float32Array(n)
      target = new Float32Array(n)
      seedA = new Float32Array(n)
      seedB = new Float32Array(n)
      masked = new Uint8Array(n)
      bx = new Float32Array(n * BUCKETS)
      by = new Float32Array(n * BUCKETS)
      let i = 0
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const u = c / (cols - 1)
          const v = r / (rows - 1)
          x0[i] = ox + c * s
          y0[i] = oy + r * s
          seedA[i] = 0.4 + hash01(i * 3.17) * 1.2
          seedB[i] = hash01(i * 7.91 + 1.3)
          const isMasked = u > v + 0.5 / cols
          masked[i] = isMasked ? 1 : 0
          let a: number
          if (isMasked) {
            a = 0.06
          } else {
            const d = v - u
            a = 0.17 + 0.6 * Math.exp(-(d * d) / 0.0035) + hash01(r * 131 + c * 17) * 0.1
            if (c === 0) a = 0.75
            else if (hash01(c * 9.7) < 0.07) a += 0.22 * hash01(c * 3.3 + r * 0.01)
          }
          target[i] = Math.min(a, 1)
          i++
        }
      }
    }

    build()
    const ro = new ResizeObserver(build)
    ro.observe(canvas)

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
    }
    const onLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)

    const stop = onFrame((t) => {
      const host = hostRef.current
      if (!host || !isOnScreen(host)) return
      const T = tempRef.current ?? 0
      const chaos = clamp(T / 1.25)
      const jitter = chaos * chaos * 30
      const fade = 0.85

      counts.fill(0)
      const R = 150
      const R2 = R * R
      for (let i = 0; i < n; i++) {
        const sa = seedA[i]
        const sb = seedB[i]
        const x = x0[i] + (Math.sin(t * 0.7 * sa + sb * 6.283) + 0.4 * Math.sin(t * 1.9 * sb + sa * 3)) * jitter
        const y = y0[i] + (Math.cos(t * 0.6 * sb + sa * 6.283) + 0.4 * Math.cos(t * 1.7 * sa + sb * 5)) * jitter
        const noise = 0.05 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.6 * sa + sb * 9))
        let a = target[i] * (1 - chaos) + noise * chaos
        const dx = x - pointer.x
        const dy = y - pointer.y
        const d2 = dx * dx + dy * dy
        if (d2 < R2) a += (1 - Math.sqrt(d2) / R) * (masked[i] ? 0.12 : 0.5)
        a *= fade
        if (a < 0.02) continue
        const b = Math.min(BUCKETS - 1, Math.floor(a * BUCKETS))
        const k = b * n + counts[b]++
        bx[k] = x
        by[k] = y
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      for (let b = 0; b < BUCKETS; b++) {
        const c = counts[b]
        if (!c) continue
        ctx.fillStyle = styles[b]
        const size = b > BUCKETS * 0.55 ? 2 : 1.5
        const half = size / 2
        const base = b * n
        for (let j = 0; j < c; j++) ctx.fillRect(bx[base + j] - half, by[base + j] - half, size, size)
      }
    })

    return () => {
      stop()
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [tempRef, hostRef])

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
}
