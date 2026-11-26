import { useMemo, useRef } from 'react'
import { BIO, CONTEXT_LINES, PROFILE } from '../content'
import { smoothstep, stickyProgress, useFrame, useReducedMotion } from '../lib/motion'

const INDENTS = ['', 'md:pl-[8%]', 'md:pl-[22%]']

export function Context() {
  const reduced = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const wordRefs = useRef<HTMLSpanElement[]>([])
  const bioRef = useRef<HTMLDivElement>(null)
  const ctxRef = useRef<HTMLSpanElement>(null)
  const last = useRef({ head: -2, values: [] as number[], bio: -1, ctx: '' })

  const lines = useMemo(() => {
    let k = 0
    return CONTEXT_LINES.map((line) => line.split(' ').map((w) => ({ w, k: k++ })))
  }, [])
  const total = lines.reduce((n, l) => n + l.length, 0)

  useFrame(() => {
    const section = sectionRef.current
    if (!section) return
    const p = reduced ? 1 : stickyProgress(section)
    const revealed = smoothstep(0.04, 0.7, p) * total
    const head = p >= 0.72 ? -1 : Math.min(total - 1, Math.floor(revealed))
    const L = last.current

    wordRefs.current.forEach((el, k) => {
      if (!el) return
      const v = Math.max(0, Math.min(1, revealed - k))
      if (L.values[k] === v && L.head === head) return
      L.values[k] = v
      el.style.opacity = String(0.1 + 0.9 * v)
      el.style.transform = `translate3d(0, ${((1 - v) * 0.12).toFixed(3)}em, 0)`
      el.classList.toggle('is-head', k === head && v > 0)
    })
    L.head = head

    const bio = smoothstep(0.7, 0.88, p)
    if (bioRef.current && bio !== L.bio) {
      bioRef.current.style.opacity = String(bio)
      bioRef.current.style.transform = `translate3d(0, ${((1 - bio) * 24).toFixed(1)}px, 0)`
      L.bio = bio
    }
    const tokens = String(Math.round((revealed / total) * 64)).padStart(3, '0')
    if (ctxRef.current && tokens !== L.ctx) {
      ctxRef.current.textContent = tokens
      L.ctx = tokens
    }
  })

  return (
    <section id="context" ref={sectionRef} aria-labelledby="context-title" className="relative h-[230vh]">
      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden px-5 sm:px-10 lg:px-16">
        <div className="mono mb-8 flex items-center justify-between text-paper/45 sm:mb-12">
          <span>02 — Context</span>
          <span className="tabular-nums">
            <span ref={ctxRef}>000</span> / 200,000
          </span>
        </div>

        <h2 id="context-title" className="wide text-[clamp(1.75rem,4.6vw,5.6rem)] text-paper" aria-label={CONTEXT_LINES.join(' ')}>
          {lines.map((line, li) => (
            <span key={li} aria-hidden="true" className={`block sm:whitespace-nowrap ${INDENTS[li]}`}>
              {line.map(({ w, k }, wi) => (
                <span
                  key={k}
                  ref={(el) => {
                    if (el) wordRefs.current[k] = el
                  }}
                  className="ctx-word"
                >
                  {w}
                  {wi < line.length - 1 ? ' ' : ''}
                </span>
              ))}
            </span>
          ))}
        </h2>

        <div ref={bioRef} className="mt-12 grid gap-8 opacity-0 sm:mt-16 md:grid-cols-12" style={reduced ? { opacity: 1 } : undefined}>
          <p className="serif text-[clamp(1.35rem,2.1vw,2rem)] leading-[1.18] text-paper/85 md:col-span-7 md:col-start-6">{BIO}</p>
          <dl className="mono grid grid-cols-2 gap-x-6 gap-y-3 text-paper/45 md:col-span-4 md:col-start-1 md:row-start-1 md:self-end">
            <dt>Based</dt>
            <dd className="text-paper/80">{PROFILE.location}</dd>
            <dt>Focus</dt>
            <dd className="text-paper/80">Inference · Edge · Agents</dd>
            <dt>Writing</dt>
            <dd className="text-paper/80">IRIS ’27 paper</dd>
          </dl>
        </div>
      </div>
    </section>
  )
}
