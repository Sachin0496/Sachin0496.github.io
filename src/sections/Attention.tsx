import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { ARCHIVE, WORKS, type Work } from '../content'
import { DitherCanvas } from '../components/DitherCanvas'
import { gsap, ScrollTrigger, softmax, useMediaQuery, useReducedMotion } from '../lib/motion'

/** How strongly each piece of work relates to every other (shared tags → softmax). */
function relations(works: Work[]) {
  return works.map((a, i) => {
    const others = works.map((b, j) => (i === j ? -Infinity : b.tags.filter((t) => a.tags.includes(t)).length + (a.kicker.split(' ')[0] === b.kicker.split(' ')[0] ? 0.6 : 0)))
    const finite = others.map((s) => (Number.isFinite(s) ? s : -1e9))
    return softmax(finite, 0.75).map((p, j) => (i === j ? 0 : p))
  })
}

const PAPER = '#ece7dc'
const INK = '#111014'

interface CardProps {
  work: Work
  i: number
  dim: number
  lifted: boolean
  onOpen: (w: Work) => void
  onHover: (i: number | null) => void
  style?: CSSProperties
  cardRef?: (el: HTMLButtonElement | null) => void
}

function Card({ work, i, dim, lifted, onOpen, onHover, style, cardRef }: CardProps) {
  const light = i % 2 === 0
  return (
    <button
      ref={cardRef}
      type="button"
      data-cursor="Open"
      onClick={() => onOpen(work)}
      onPointerEnter={() => onHover(i)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(i)}
      onBlur={() => onHover(null)}
      aria-label={`${work.title} — ${work.subtitle}`}
      className={`work-card group relative flex flex-col overflow-hidden text-left transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${
        light ? 'bg-paper text-ink' : 'border border-paper/12 bg-void-2 text-paper'
      }`}
      style={{
        ...style,
        transform: lifted ? 'translate3d(0,-14px,0)' : undefined,
        boxShadow: lifted ? '0 30px 60px -20px rgba(0,0,0,.7)' : '0 10px 40px -24px rgba(0,0,0,.8)',
        zIndex: lifted ? 30 : style?.zIndex,
      }}
    >
      <div className="mono flex items-center justify-between px-3.5 pt-3 text-[10px] opacity-60">
        <span>{work.index}</span>
        <span>{work.kicker}</span>
      </div>
      <div className="relative mx-3.5 mt-3 aspect-[4/3]">
        <DitherCanvas
          pattern={work.pattern}
          src={work.image}
          ink={light ? INK : PAPER}
          cell={lifted ? 2.5 : 3.5}
          className="absolute inset-0 h-full w-full"
        />
      </div>
      <div className="mt-auto px-3.5 pb-3.5 pt-4">
        <div className="serif text-[clamp(1.5rem,2.1vw,2.1rem)] leading-none">{work.title}</div>
        <div className="mono mt-2.5 flex items-center justify-between gap-2 text-[10px] opacity-60">
          <span className="truncate">{work.badge}</span>
          <span className="flex items-center gap-1">
            {work.year}
            <ArrowUpRight className="h-3 w-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.5} />
          </span>
        </div>
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-void transition-opacity duration-500"
        style={{ opacity: dim }}
      />
    </button>
  )
}

export function Attention({ onOpen }: { onOpen: (w: Work) => void }) {
  const reduced = useReducedMotion()
  const wide = useMediaQuery('(min-width: 1024px)')
  const weights = useMemo(() => relations(WORKS), [])
  const [hover, setHover] = useState<number | null>(null)
  const [cw, setCw] = useState(1200)
  const stairRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const archiveRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const el = stairRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setCw(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [wide])

  // Geometry for the staircase.
  const n = WORKS.length
  const cardW = cw * 0.205
  const stepX = (cw - cardW) / (n - 1)
  const stepY = cw * 0.052
  const cardH = cardW * 1.38
  const stairH = cardH + stepY * (n - 1) + 40
  const pos = (i: number) => ({ x: i * stepX, y: 40 + i * stepY })

  // Reveal.
  useEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      const target = wide ? stairRef.current : listRef.current
      if (target) {
        gsap.fromTo(
          target.querySelectorAll('.work-card'),
          { y: 140, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1.3,
            ease: 'expo.out',
            stagger: 0.07,
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: target, start: 'top 78%', once: true },
          },
        )
      }
      if (archiveRef.current) {
        gsap.fromTo(
          archiveRef.current.children,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.04, scrollTrigger: { trigger: archiveRef.current, start: 'top 85%', once: true } },
        )
      }
    })
    ScrollTrigger.refresh()
    return () => ctx.revert()
  }, [wide, reduced])

  const row = hover !== null ? weights[hover] : null
  const maxW = row ? Math.max(...row) : 1
  const dimFor = (j: number) => (row && j !== hover ? (1 - row[j] / maxW) * 0.62 : 0)

  return (
    <section id="attention" aria-labelledby="attention-title" className="relative px-5 pb-28 pt-32 sm:px-10 lg:px-16">
      <div className="mono flex items-center justify-between text-paper/45">
        <span>03 — Attention</span>
        <span className="hidden sm:inline">Hover to relate · Click to open</span>
      </div>
      <h2 id="attention-title" className="mt-10 text-[clamp(2.6rem,7.4vw,8.5rem)] leading-[0.92]">
        <span className="serif block text-paper/80">Things I paid</span>
        <span className="heavy block">attention to.</span>
      </h2>

      {wide ? (
        <div ref={stairRef} className="relative mt-16" style={{ height: stairH }}>
          {WORKS.map((w, i) => {
            const p = pos(i)
            return (
              <Card
                key={w.id}
                work={w}
                i={i}
                dim={dimFor(i)}
                lifted={hover === i}
                onOpen={onOpen}
                onHover={setHover}
                style={{ position: 'absolute', left: p.x, top: p.y, width: cardW, height: cardH, zIndex: i + 1 }}
              />
            )
          })}

          <svg className="pointer-events-none absolute inset-0 z-40 h-full w-full overflow-visible" aria-hidden="true">
            {hover !== null &&
              WORKS.map((_, j) => {
                if (j === hover || !row) return null
                const a = pos(hover)
                const b = pos(j)
                const x1 = a.x + cardW / 2
                const y1 = a.y - 14
                const x2 = b.x + cardW / 2
                const y2 = b.y
                const lift = 46 + Math.abs(x2 - x1) * 0.2
                const cy = Math.min(y1, y2) - lift
                const wgt = row[j] / maxW
                return (
                  <g key={`${hover}-${j}`}>
                    <path
                      d={`M ${x1} ${y1} C ${x1} ${cy}, ${x2} ${cy}, ${x2} ${y2 - 6}`}
                      fill="none"
                      stroke="var(--color-ember)"
                      strokeWidth={0.6 + wgt * 2.2}
                      strokeOpacity={0.25 + wgt * 0.75}
                      pathLength={1}
                      className="arc-draw"
                      style={{ animationDelay: `${j * 25}ms` }}
                    />
                    <text x={x2} y={y2 - 14} textAnchor="middle" className="mono arc-label" fill="var(--color-paper)" style={{ fontSize: 10, animationDelay: `${200 + j * 25}ms` }}>
                      {row[j].toFixed(2)}
                    </text>
                  </g>
                )
              })}
            {hover !== null && <circle cx={pos(hover).x + cardW / 2} cy={pos(hover).y - 14} r={3.5} fill="var(--color-ember)" />}
          </svg>
        </div>
      ) : (
        <div ref={listRef} className="mt-14 grid gap-5 sm:grid-cols-2">
          {WORKS.map((w, i) => (
            <Card key={w.id} work={w} i={i} dim={0} lifted={false} onOpen={onOpen} onHover={() => {}} style={{ minHeight: 420 }} />
          ))}
        </div>
      )}

      <div className="mt-28">
        <div className="mono flex items-center justify-between border-b border-paper/15 pb-4 text-paper/45">
          <span>Also shipped</span>
          <span>{String(ARCHIVE.length).padStart(2, '0')}</span>
        </div>
        <ul ref={archiveRef}>
          {ARCHIVE.map((a) => {
            const inner = (
              <>
                <span className="mono w-16 shrink-0 text-paper/40">{a.year}</span>
                <span className="serif w-44 shrink-0 text-[1.45rem] leading-none text-paper transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-2 sm:w-56">
                  {a.name}
                </span>
                <span className="mono hidden flex-1 text-paper/60 md:block">{a.role}</span>
                <span className="mono hidden flex-1 text-paper/40 lg:block">{a.note}</span>
                <span className="mono ml-auto flex w-16 shrink-0 items-center justify-end gap-1 text-paper/40 group-hover:text-ember">
                  {a.url ? <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} /> : 'private'}
                </span>
              </>
            )
            return (
              <li key={a.name} className="border-b border-paper/10">
                {a.url ? (
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-4 py-4 transition-colors hover:bg-paper/[0.03]">
                    {inner}
                  </a>
                ) : (
                  <div className="group flex items-center gap-4 py-4">{inner}</div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
