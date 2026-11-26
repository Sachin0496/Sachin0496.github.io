import { useEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../lib/motion'

/** Short boot screen: waits for fonts (max ~1.6 s) so the hero never flashes fallback type. */
export function Loader({ onDone }: { onDone: () => void }) {
  const [gone, setGone] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const numRef = useRef<HTMLSpanElement>(null)
  const shardRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (prefersReducedMotion()) {
      onDone()
      setGone(true)
      return
    }
    const state = { p: 0 }
    const draw = () => {
      if (barRef.current) barRef.current.style.transform = `scaleX(${state.p})`
      if (numRef.current) numRef.current.textContent = (state.p * 4.21).toFixed(2)
      if (shardRef.current) shardRef.current.textContent = String(Math.min(4, 1 + Math.floor(state.p * 4)))
    }
    const fonts = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1600))])
    const fill = gsap.to(state, { p: 0.86, duration: 0.9, ease: 'power2.out', onUpdate: draw })
    let tl: gsap.core.Timeline | null = null
    let cancelled = false
    fonts.then(() => {
      if (cancelled) return
      tl = gsap.timeline()
      tl.to(state, { p: 1, duration: 0.35, ease: 'power2.inOut', onUpdate: draw, delay: Math.max(0, 0.9 - fill.time()) })
      tl.to(root.querySelectorAll('[data-fade]'), { opacity: 0, duration: 0.3 })
      tl.add(() => onDone())
      tl.to(root, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '<')
      tl.add(() => setGone(true))
    })
    return () => {
      cancelled = true
      fill.kill()
      tl?.kill()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (gone) return null
  return (
    <div ref={rootRef} className="mono fixed inset-0 z-[80] bg-void text-paper" style={{ clipPath: 'inset(0 0 0% 0)' }} aria-hidden="true">
      <div data-fade className="absolute left-5 top-5 sm:left-8 sm:top-6">
        Sachin A S
      </div>
      <div data-fade className="absolute left-1/2 top-1/2 w-[min(320px,70vw)] -translate-x-1/2 -translate-y-1/2">
        <div className="flex justify-between text-paper/50">
          <span>Loading weights</span>
          <span className="tabular-nums">
            <span ref={shardRef}>1</span> / 4
          </span>
        </div>
        <div className="mt-3 h-px w-full bg-paper/15">
          <span ref={barRef} className="block h-px origin-left bg-ember" style={{ transform: 'scaleX(0)' }} />
        </div>
      </div>
      <div data-fade className="absolute bottom-5 right-5 tabular-nums text-paper/50 sm:bottom-6 sm:right-8">
        <span ref={numRef}>0.00</span> / 4.21 GB
      </div>
    </div>
  )
}
