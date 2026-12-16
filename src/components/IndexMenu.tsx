import { useEffect, useRef, useState } from 'react'
import { PROFILE, SECTIONS, type SectionId } from '../content'
import { gsap, prefersReducedMotion, scrollToId } from '../lib/motion'

export function IndexMenu({ open, active, onClose }: { open: boolean; active: SectionId; onClose: () => void }) {
  const [mounted, setMounted] = useState(open)
  const rootRef = useRef<HTMLDivElement>(null)
  const firstRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) setMounted(true)
  }, [open])

  useEffect(() => {
    const root = rootRef.current
    if (!root || !mounted) return
    const instant = prefersReducedMotion() ? 0 : 1
    const items = root.querySelectorAll('[data-item]')
    if (open) {
      gsap.fromTo(root, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.8 * instant, ease: 'expo.inOut' })
      gsap.fromTo(items, { yPercent: 100 }, { yPercent: 0, duration: 1 * instant, ease: 'expo.out', stagger: 0.05, delay: 0.25 * instant })
      firstRef.current?.focus({ preventScroll: true })
    } else {
      gsap.to(root, { clipPath: 'inset(100% 0 0% 0)', duration: 0.7 * instant, ease: 'expo.inOut', onComplete: () => setMounted(false) })
    }
  }, [open, mounted])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!mounted) return null

  const go = (id: string) => {
    onClose()
    window.setTimeout(() => scrollToId(id), 350)
  }

  return (
    <div ref={rootRef} role="dialog" aria-modal="true" aria-label="Index" className="fixed inset-0 z-[65] flex flex-col bg-void px-5 py-5 sm:px-8 sm:py-6">
      <div className="mono flex items-center justify-between text-paper">
        <span>{PROFILE.name}</span>
        <button type="button" onClick={onClose} className="hover:text-ember">
          Close
        </button>
      </div>
      <nav className="mt-auto" aria-label="Sections">
        <ul>
          {SECTIONS.map((s, i) => (
            <li key={s.id} className="overflow-hidden border-t border-paper/12">
              <button
                ref={i === 0 ? firstRef : undefined}
                type="button"
                data-item
                onClick={() => go(s.id)}
                className="group flex w-full items-baseline gap-4 py-2 text-left sm:gap-8"
              >
                <span className="mono w-10 shrink-0 text-paper/40">{s.index}</span>
                <span
                  className={`heavy text-[clamp(2.2rem,7vw,6rem)] transition-[color,transform] duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-3 ${
                    active === s.id ? 'text-ember' : 'text-paper'
                  }`}
                >
                  {s.label}
                </span>
                <span className="serif ml-auto hidden text-[1.6rem] text-paper/0 transition-colors duration-500 group-hover:text-paper/70 sm:block">{s.blurb}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mono mt-8 flex flex-wrap items-center justify-between gap-4 text-paper/45">
        <a href={`mailto:${PROFILE.email}`} className="link-underline hover:text-paper">
          {PROFILE.email}
        </a>
        <span className="flex flex-wrap gap-6">
          <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="link-underline hover:text-paper">
            GitHub ↗
          </a>
          <a href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" className="link-underline hover:text-paper">
            LinkedIn ↗
          </a>
          <a href={PROFILE.huggingface} target="_blank" rel="noopener noreferrer" className="link-underline hover:text-paper">
            Hugging Face ↗
          </a>
          <a href={PROFILE.kaggle} target="_blank" rel="noopener noreferrer" className="link-underline hover:text-paper">
            Kaggle ↗
          </a>
        </span>
      </div>
    </div>
  )
}
