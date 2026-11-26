import { useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }

type FrameFn = (time: number, dt: number) => void

const frames = new Set<FrameFn>()
let lenis: Lenis | null = null
let started = false
let lastTime = 0

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** One Lenis instance and one rAF loop (GSAP's ticker) for the whole page. */
export function startMotion() {
  if (started) return
  started = true
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  window.scrollTo(0, 0)

  if (!prefersReducedMotion()) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, touchMultiplier: 1.2 })
    lenis.on('scroll', ScrollTrigger.update)
  }

  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000)
    const dt = lastTime ? time - lastTime : 1 / 60
    lastTime = time
    frames.forEach((fn) => fn(time, dt))
  })
  gsap.ticker.lagSmoothing(0)
}

export function onFrame(fn: FrameFn) {
  frames.add(fn)
  return () => {
    frames.delete(fn)
  }
}

export function useFrame(fn: FrameFn) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => onFrame((t, dt) => ref.current(t, dt)), [])
}

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) })
  else el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

export function lockScroll(lock: boolean) {
  if (lenis) {
    if (lock) lenis.stop()
    else lenis.start()
  }
  document.documentElement.style.overflow = lock ? 'hidden' : ''
}

/** Progress (0→1) of a tall section whose inner frame is `position: sticky`. */
export function stickyProgress(el: HTMLElement) {
  const r = el.getBoundingClientRect()
  const span = r.height - window.innerHeight
  if (span <= 0) return r.top <= 0 ? 1 : 0
  return clamp(-r.top / span, 0, 1)
}

export function isOnScreen(el: HTMLElement, margin = 0) {
  const r = el.getBoundingClientRect()
  return r.bottom > -margin && r.top < window.innerHeight + margin
}

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

export function softmax(logits: number[], temperature = 1) {
  const t = Math.max(temperature, 1e-4)
  const max = Math.max(...logits)
  const exps = logits.map((l) => Math.exp((l - max) / t))
  const sum = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / sum)
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatches(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return matches
}

/** Deterministic hash → [0, 1). */
export function hash01(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
