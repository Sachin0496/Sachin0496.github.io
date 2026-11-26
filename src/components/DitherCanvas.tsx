import { useEffect, useRef } from 'react'
import type { Pattern } from '../content'
import { clamp } from '../lib/motion'

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

type Field = (u: number, v: number) => number

const FIELDS: Record<Exclude<Pattern, 'image'>, Field> = {
  rings: (u, v) => {
    const dx = (u - 0.55) * 1.35
    const dy = v - 0.5
    const r = Math.sqrt(dx * dx + dy * dy)
    let l = (0.5 + 0.5 * Math.cos(r * 46)) * Math.exp(-r * 2.4) * 0.9
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.4
      const nx = 0.55 + Math.cos(a) * 0.3
      const ny = 0.5 + Math.sin(a) * 0.36
      const d = Math.hypot((u - nx) * 1.35, v - ny)
      l += Math.exp(-(d * d) / 0.0018) * 0.95
    }
    return l
  },
  contours: (u, v) => {
    const f = Math.sin(u * 6.5 + Math.sin(v * 4.2) * 1.4) + Math.cos(v * 5.5 + Math.sin(u * 3.1) * 1.2) + Math.hypot(u - 0.62, v - 0.58) * 3.2
    const band = Math.abs(((f * 2.2) % 1 + 1) % 1 - 0.5)
    return Math.exp(-(band * band) / 0.006) * 0.9 + (1 - v) * 0.08
  },
  waves: (u, v) => {
    let l = 0
    for (let k = 0; k < 7; k++) {
      const y = 0.14 + k * 0.12 + 0.03 * Math.sin(u * (9 + k * 2.3) + k)
      const d = v - y
      const amp = 0.35 + 0.65 * Math.abs(Math.sin(u * 3 + k * 0.7))
      l += Math.exp(-(d * d) / 0.0006) * amp
    }
    return l
  },
  lattice: (u, v) => {
    const depth = 0.25 + v * 1.6
    const gx = (u - 0.5) / depth
    const gy = 1 / depth
    const lx = Math.abs(((gx * 3) % 1 + 1) % 1 - 0.5)
    const ly = Math.abs(((gy * 2.4) % 1 + 1) % 1 - 0.5)
    const line = Math.max(Math.exp(-(lx * lx) / 0.004), Math.exp(-(ly * ly) / 0.004))
    let l = line * clamp(v * 1.4) * 0.75
    const trucks = [
      [0.32, 0.62],
      [0.58, 0.48],
      [0.7, 0.78],
      [0.44, 0.86],
    ]
    for (const [tx, ty] of trucks) {
      const d = Math.max(Math.abs(u - tx) * 1.3, Math.abs(v - ty) * 1.8)
      if (d < 0.05) l = 1
    }
    return l
  },
}

const imageCache = new Map<string, Promise<HTMLImageElement>>()
function loadImage(src: string) {
  let p = imageCache.get(src)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
    imageCache.set(src, p)
  }
  return p
}

interface Props {
  pattern: Pattern
  src?: string
  ink: string
  cell?: number
  className?: string
}

/** 1-bit ordered dither of an image or a procedural field. */
export function DitherCanvas({ pattern, src, ink, cell = 3, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let cancelled = false
    let img: HTMLImageElement | null = null

    const draw = () => {
      if (cancelled) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      const cols = Math.max(1, Math.floor(w / cell))
      const rows = Math.max(1, Math.floor(h / cell))
      let lum: Float32Array

      if (pattern === 'image' && img) {
        const off = document.createElement('canvas')
        off.width = cols
        off.height = rows
        const octx = off.getContext('2d', { willReadFrequently: true })!
        const ir = img.width / img.height
        const cr = cols / rows
        let sw = img.width
        let sh = img.height
        if (ir > cr) sw = img.height * cr
        else sh = img.width / cr
        octx.imageSmoothingQuality = 'high'
        octx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, cols, rows)
        const data = octx.getImageData(0, 0, cols, rows).data
        lum = new Float32Array(cols * rows)
        for (let i = 0; i < cols * rows; i++) {
          const l = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255
          lum[i] = clamp((l - 0.06) * 1.9)
        }
      } else if (pattern !== 'image') {
        const f = FIELDS[pattern]
        lum = new Float32Array(cols * rows)
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) lum[y * cols + x] = clamp(f(x / cols, y / rows))
      } else {
        return
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = ink
      const ox = (w - cols * cell) / 2
      const oy = (h - rows * cell) / 2
      const dot = Math.max(1, cell * 0.72)
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const t = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16
          if (lum[y * cols + x] > t) ctx.fillRect(ox + x * cell, oy + y * cell, dot, dot)
        }
      }
    }

    if (pattern === 'image' && src) {
      loadImage(src)
        .then((i) => {
          img = i
          draw()
        })
        .catch(() => {})
    } else {
      draw()
    }
    const ro = new ResizeObserver(draw)
    ro.observe(canvas)
    return () => {
      cancelled = true
      ro.disconnect()
    }
  }, [pattern, src, ink, cell])

  return <canvas ref={ref} aria-hidden="true" className={className} />
}
