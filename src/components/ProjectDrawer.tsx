import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import type { Work } from '../content'
import { DitherCanvas } from './DitherCanvas'
import { gsap, prefersReducedMotion } from '../lib/motion'

export function ProjectDrawer({ work, onClose }: { work: Work | null; onClose: () => void }) {
  const [shown, setShown] = useState<Work | null>(work)
  const panelRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  // Keep content mounted during the exit animation.
  useEffect(() => {
    if (work) {
      returnFocus.current = document.activeElement as HTMLElement
      setShown(work)
    }
  }, [work])

  useEffect(() => {
    const panel = panelRef.current
    const backdrop = backdropRef.current
    if (!panel || !backdrop || !shown) return
    const instant = prefersReducedMotion()
    if (work) {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: instant ? 0 : 0.5, ease: 'power2.out' })
      gsap.fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: instant ? 0 : 0.9, ease: 'expo.out' })
      gsap.fromTo(
        panel.querySelectorAll('[data-stagger]'),
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: instant ? 0 : 0.9, ease: 'expo.out', stagger: 0.05, delay: instant ? 0 : 0.15 },
      )
      closeRef.current?.focus({ preventScroll: true })
    } else {
      gsap.to(backdrop, { opacity: 0, duration: instant ? 0 : 0.4 })
      gsap.to(panel, {
        xPercent: 100,
        duration: instant ? 0 : 0.6,
        ease: 'expo.in',
        onComplete: () => {
          setShown(null)
          returnFocus.current?.focus({ preventScroll: true })
        },
      })
    }
  }, [work, shown])

  useEffect(() => {
    if (!work) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [work, onClose])

  if (!shown) return null
  const w = shown

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div ref={backdropRef} className="absolute inset-0 bg-void/70" onClick={onClose} />
      <div
        ref={panelRef}
        data-lenis-prevent
        className="absolute inset-y-0 right-0 flex w-full max-w-[640px] flex-col overflow-y-auto overscroll-contain bg-paper text-ink"
      >
        <div className="mono sticky top-0 z-10 flex items-center justify-between bg-paper/95 px-6 py-5 text-ink/55 backdrop-blur-sm sm:px-10">
          <span>
            {w.index} — {w.kicker}
          </span>
          <button ref={closeRef} type="button" onClick={onClose} className="flex items-center gap-2 text-ink hover:text-ember" aria-label="Close">
            Close <X className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="px-6 pb-16 sm:px-10">
          <h3 id="drawer-title" data-stagger className="heavy mt-6 text-[clamp(2.8rem,8vw,5.4rem)]">
            {w.title}
          </h3>
          <p data-stagger className="serif mt-4 text-[1.7rem] leading-[1.15] text-ink/80">
            {w.subtitle}
          </p>

          <div data-stagger className="relative mt-8 aspect-[16/9] bg-ink">
            <DitherCanvas pattern={w.pattern} src={w.image} ink="#ece7dc" cell={2.5} className="absolute inset-0 h-full w-full" />
          </div>

          <p data-stagger className="mono mt-6 border-l-2 border-ember pl-3 text-ink/70">
            {w.recognition}
          </p>

          <p data-stagger className="mt-8 text-[1.05rem] leading-relaxed text-ink/85">
            {w.summary}
          </p>

          <div data-stagger className="mt-10 grid grid-cols-1 border-t border-ink/15 sm:grid-cols-3">
            {w.numbers.map((n) => (
              <div key={n.label} className="border-b border-ink/15 py-5 sm:border-b-0 sm:border-r sm:px-4 sm:first:pl-0 sm:last:border-r-0">
                <div className="heavy text-[2rem] tabular-nums">{n.value}</div>
                <div className="mono mt-2 text-ink/70">{n.label}</div>
                {n.note && <div className="mono mt-0.5 text-ink/45">{n.note}</div>}
              </div>
            ))}
          </div>

          <div data-stagger className="mt-10">
            <div className="mono text-ink/50">How it works</div>
            <ol className="mt-4 space-y-3">
              {w.how.map((line, i) => (
                <li key={line} className="flex gap-4 text-[0.98rem] leading-relaxed text-ink/85">
                  <span className="mono pt-1 text-ink/40">{String(i + 1).padStart(2, '0')}</span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </div>

          <div data-stagger className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-ink/15 pt-6">
            <ul className="mono flex flex-wrap gap-x-4 gap-y-2 text-ink/60">
              {w.stack.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            {w.repo ? (
              <a
                href={w.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="mono inline-flex items-center gap-2 bg-ink px-4 py-3 text-paper transition-colors hover:bg-ember hover:text-ink"
              >
                Source <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </a>
            ) : (
              <span className="mono text-ink/45">Private repository</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
