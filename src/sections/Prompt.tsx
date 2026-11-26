import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HERO_SLOTS, PROFILE } from '../content'
import { DotField } from '../components/DotField'
import { clamp, gsap, smoothstep, softmax, stickyProgress, useFrame, useReducedMotion } from '../lib/motion'

const T_MAX = 1.8
const T_REST = 0.9
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&$@'

type Slot = { final: string; alts: string[] }

function sampleWord(slot: Slot, T: number) {
  if (T < 0.04) return slot.final
  const words = [slot.final, ...slot.alts]
  const logits = [2.2, 1.45, 1.25, 1.05, 0.9, 0.8].slice(0, words.length)
  const p = softmax(logits, T)
  let r = Math.random()
  for (let i = 0; i < words.length; i++) {
    r -= p[i]
    if (r <= 0) return words[i]
  }
  return slot.final
}

function scramble(word: string, q: number) {
  if (q <= 0) return word
  let out = ''
  for (const ch of word) {
    out += ch !== ' ' && Math.random() < q ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : ch
  }
  return out
}

interface Sample {
  what: string
  where: string
  name: string
  whatShown: string
  whereShown: string
}

const FINAL: Sample = {
  what: HERO_SLOTS.what.final,
  where: HERO_SLOTS.where.final,
  name: PROFILE.name,
  whatShown: HERO_SLOTS.what.final,
  whereShown: HERO_SLOTS.where.final,
}

/* Temperature ruler: non-linear like a focus scale, expanded near zero. */
const RULER_W = 560
const rulerPos = (T: number) => (1 - Math.sqrt(clamp(T / 2, 0, 1))) * RULER_W
const MINOR = Array.from({ length: 41 }, (_, i) => +(2 - i * 0.05).toFixed(2))
const MAJOR = [2, 1.5, 1, 0.7, 0.5, 0.3, 0.1, 0]

export function Prompt({ ready }: { ready: boolean }) {
  const reduced = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const headRef = useRef<HTMLHeadingElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const readoutRef = useRef<HTMLSpanElement>(null)
  const metaRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const tempRef = useRef(reduced ? 0 : T_MAX)
  const intro = useRef({ t: T_MAX })
  const lastReadout = useRef('')

  const [sample, setSample] = useState<Sample>(() =>
    reduced
      ? FINAL
      : { ...FINAL, what: HERO_SLOTS.what.alts[0], where: HERO_SLOTS.where.alts[1], whatShown: HERO_SLOTS.what.alts[0], whereShown: HERO_SLOTS.where.alts[1] },
  )
  const [widths, setWidths] = useState<Record<string, number>>({})

  // Measure every candidate word so slots can glide between widths.
  useLayoutEffect(() => {
    const el = measureRef.current
    if (!el) return
    const measure = () => {
      const next: Record<string, number> = {}
      el.querySelectorAll<HTMLElement>('[data-w]').forEach((s) => {
        next[s.dataset.w!] = s.getBoundingClientRect().width
      })
      setWidths(next)
    }
    measure()
    document.fonts?.ready.then(measure)
    const ro = new ResizeObserver(measure)
    ro.observe(document.documentElement)
    return () => ro.disconnect()
  }, [])

  // Intro: anneal from hot to warm once the page is ready.
  useEffect(() => {
    if (!ready) return
    const lines = headRef.current?.querySelectorAll('.hero-line')
    if (reduced) {
      intro.current.t = 0
      return
    }
    const tl = gsap.timeline()
    tl.to(intro.current, { t: T_REST, duration: 2.8, ease: 'power3.out' }, 0)
    if (lines) tl.fromTo(lines, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.4, ease: 'expo.out', stagger: 0.12 }, 0)
    if (metaRef.current) tl.fromTo(metaRef.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out' }, 0.5)
    return () => {
      tl.kill()
    }
  }, [ready, reduced])

  // Sampling loop: ~12 Hz, cheap React updates only while hot.
  useEffect(() => {
    if (reduced) {
      setSample(FINAL)
      return
    }
    let tick = 0
    const id = window.setInterval(() => {
      tick++
      const T = tempRef.current
      setSample((prev) => {
        let what = prev.what
        let where = prev.where
        if (T < 0.04) {
          what = HERO_SLOTS.what.final
          where = HERO_SLOTS.where.final
        } else {
          if (tick % 5 === 0) what = sampleWord(HERO_SLOTS.what, T)
          if (tick % 5 === 2) where = sampleWord(HERO_SLOTS.where, T)
        }
        const qName = clamp((T - 1.0) / 0.8) * 0.55
        const qSlot = clamp((T - 1.05) / 0.75) * 0.3
        const next: Sample = {
          what,
          where,
          name: scramble(PROFILE.name, qName),
          whatShown: scramble(what, qSlot),
          whereShown: scramble(where, qSlot),
        }
        if (
          next.what === prev.what &&
          next.where === prev.where &&
          next.name === prev.name &&
          next.whatShown === prev.whatShown &&
          next.whereShown === prev.whereShown
        )
          return prev
        return next
      })
    }, 85)
    return () => window.clearInterval(id)
  }, [reduced])

  useFrame(() => {
    const section = sectionRef.current
    if (!section) return
    const p = stickyProgress(section)
    if (p >= 1 && tempRef.current === 0) return
    const cool = reduced ? 1 : smoothstep(0.02, 0.55, p)
    const T = intro.current.t * (1 - cool)
    tempRef.current = T

    const head = headRef.current
    if (head && !reduced) {
      const blur = Math.max(0, T - 0.95) * 2.6
      const e = smoothstep(0.7, 1, p)
      head.style.filter = blur > 0.01 ? `blur(${blur.toFixed(2)}px)` : 'none'
      head.style.transform = `translate3d(0, ${(-e * 7).toFixed(2)}vh, 0) scale(${(1 - e * 0.035).toFixed(4)})`
      head.style.opacity = String(1 - e * 0.55)
    }
    if (stripRef.current) {
      stripRef.current.style.transform = `translate3d(${(-rulerPos(T)).toFixed(1)}px, 0, 0)`
    }
    const label = T < 0.005 ? '0.00 · greedy' : T.toFixed(2)
    if (readoutRef.current && label !== lastReadout.current) {
      readoutRef.current.textContent = label
      lastReadout.current = label
    }
  })

  const allWords = Array.from(new Set([HERO_SLOTS.what.final, ...HERO_SLOTS.what.alts, HERO_SLOTS.where.final, ...HERO_SLOTS.where.alts]))

  return (
    <section id="prompt" ref={sectionRef} aria-label="Introduction" className="relative h-[230vh] sm:h-[260vh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <DotField tempRef={tempRef} hostRef={sectionRef} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(ellipse 60% 45% at 50% 50%, rgba(11,11,15,0.88) 0%, rgba(11,11,15,0.4) 50%, rgba(11,11,15,0) 85%)' }}
        />

        <div className="relative z-10 flex h-full flex-col items-center justify-center px-5 sm:px-10">
          <h1 ref={headRef} className="hero-head relative" aria-label={`I'm Sachin A S. I put models on silicon.`}>
            <span aria-hidden="true" className="hero-line">
              <span className="serif">I’m </span>
              <span className="heavy">{sample.name}</span>
              <span className="heavy">,</span>
            </span>
            <span aria-hidden="true" className="hero-line">
              <span className="serif">I put </span>
              <span className="slot heavy" style={{ width: widths[sample.what] ? `${widths[sample.what]}px` : undefined }}>
                <span key={sample.what} className="slot-word">
                  {sample.whatShown}
                </span>
              </span>
              <br className="sm:hidden" />
              <span className="serif"> on </span>
              <span className="slot heavy" style={{ width: widths[sample.where] ? `${widths[sample.where]}px` : undefined }}>
                <span key={sample.where} className="slot-word">
                  {sample.whereShown}
                </span>
              </span>
              <span className="heavy">.</span>
            </span>
            <span ref={measureRef} aria-hidden="true" className="heavy pointer-events-none invisible absolute left-0 top-0 whitespace-nowrap">
              {allWords.map((wd) => (
                <span key={wd} data-w={wd} className="inline-block">
                  {wd}
                </span>
              ))}
            </span>
          </h1>

          <div ref={metaRef} className="absolute inset-x-0 bottom-[11vh] flex flex-col items-center gap-3 opacity-0" style={reduced ? { opacity: 1 } : undefined}>
            <div
              className="relative h-[34px] w-[min(420px,80vw)] overflow-hidden"
              style={{
                maskImage: 'linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent)',
                WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent)',
              }}
              aria-hidden="true"
            >
              <div className="absolute left-1/2 top-0 h-full" ref={stripRef}>
                {MINOR.map((T) => {
                  const major = MAJOR.includes(T)
                  return (
                    <span
                      key={T}
                      className="absolute top-0 w-px bg-paper/40"
                      style={{ left: rulerPos(T), height: major ? 10 : 5, opacity: major ? 0.9 : 0.45 }}
                    />
                  )
                })}
                {MAJOR.map((T) => (
                  <span key={`l${T}`} className="mono absolute top-[15px] -translate-x-1/2 text-[10px] text-paper/55" style={{ left: rulerPos(T) }}>
                    {T === 0 ? '0' : T.toString().replace(/^0/, '')}
                  </span>
                ))}
              </div>
              <span className="absolute left-1/2 top-0 h-[13px] w-px -translate-x-1/2 bg-ember" />
            </div>
            <div className="mono flex items-center gap-3 text-paper/50">
              <span>Temperature</span>
              <span className="h-px w-6 bg-paper/25" />
              <span ref={readoutRef} className="tabular-nums text-paper/80" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
