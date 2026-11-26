import { useEffect, useRef } from 'react'
import { RECEIPTS } from '../content'
import { gsap, useReducedMotion } from '../lib/motion'

export function Receipts() {
  const reduced = useReducedMotion()
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list || reduced) return
    const ctx = gsap.context(() => {
      list.querySelectorAll('li').forEach((li) => {
        const line = li.querySelector('[data-line]')
        const cells = li.querySelectorAll('[data-cell]')
        const tl = gsap.timeline({ scrollTrigger: { trigger: li, start: 'top 92%', once: true } })
        if (line) tl.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.out' }, 0)
        tl.fromTo(cells, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.06 }, 0.1)
      })
    }, list)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section id="receipts" aria-labelledby="receipts-title" className="relative px-5 pb-32 pt-32 sm:px-10 lg:px-16">
      <div className="mono flex items-center justify-between text-paper/45">
        <span>05 — Receipts</span>
        <span>{RECEIPTS.length} entries</span>
      </div>
      <h2 id="receipts-title" className="mt-10 text-[clamp(2.6rem,7.4vw,8.5rem)] leading-[0.92]">
        <span className="heavy block">Receipts,</span>
        <span className="serif block text-paper/80">kept in order.</span>
      </h2>

      <ol ref={listRef} className="group/list mt-16">
        {RECEIPTS.map((r) => (
          <li key={r.title + r.event} className="group relative overflow-hidden transition-opacity duration-300 group-hover/list:opacity-40 hover:!opacity-100">
            <span data-line className="absolute inset-x-0 top-0 h-px origin-left bg-paper/18" />
            <div className="grid grid-cols-[4.5rem_1fr] items-baseline gap-x-4 gap-y-1 py-5 md:grid-cols-[6rem_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.2fr)] md:gap-x-8 md:py-6">
              <span data-cell className="mono text-paper/40">
                {r.year}
              </span>
              <span data-cell className="heavy relative text-[clamp(1.3rem,2vw,1.9rem)]">
                <span className="absolute -left-4 top-[0.32em] h-2 w-2 scale-0 rounded-full bg-ember transition-transform duration-300 group-hover:scale-100" />
                {r.title}
              </span>
              <span data-cell className="serif col-start-2 text-[1.35rem] leading-tight text-paper/85 md:col-start-auto">
                {r.event}
              </span>
              <span data-cell className="mono col-start-2 text-paper/45 md:col-start-auto">
                {r.note}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
