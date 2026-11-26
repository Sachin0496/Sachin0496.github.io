import { useRef } from 'react'
import { PROFILE, SECTIONS, type SectionId } from '../content'
import { scrollToId, useFrame } from '../lib/motion'

/** Fixed corner labels. Difference-blended so they read on both void and paper. */
export function Hud({ active, onMenu }: { active: SectionId; onMenu: () => void }) {
  const ctxRef = useRef<HTMLSpanElement>(null)
  const last = useRef('')
  const section = SECTIONS.find((s) => s.id === active) ?? SECTIONS[0]

  useFrame(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
    const txt = Math.round(p * 200000).toLocaleString('en-US').padStart(7, '0')
    if (txt !== last.current && ctxRef.current) {
      ctxRef.current.textContent = txt
      last.current = txt
    }
  })

  return (
    <div className="mono pointer-events-none fixed inset-0 z-50 text-paper mix-blend-difference">
      <div className="absolute left-5 top-5 sm:left-8 sm:top-6">
        <button type="button" onClick={() => scrollToId('prompt')} className="pointer-events-auto text-left">
          {PROFILE.name} <span className="hidden opacity-55 sm:inline">— {PROFILE.role}</span>
        </button>
      </div>
      <div className="absolute right-5 top-5 flex items-center gap-6 sm:right-8 sm:top-6">
        <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="link-underline pointer-events-auto hidden sm:inline">
          GitHub ↗
        </a>
        <a href={`mailto:${PROFILE.email}`} className="link-underline pointer-events-auto hidden sm:inline">
          Email ↗
        </a>
        <button type="button" onClick={onMenu} className="pointer-events-auto flex items-center gap-2" aria-haspopup="dialog">
          <span className="grid grid-cols-2 gap-[3px]" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`h-[4px] w-[4px] ${i === 2 ? 'bg-transparent outline outline-1 outline-paper' : 'bg-paper'}`} />
            ))}
          </span>
          Index
        </button>
      </div>
      <div className="absolute bottom-5 left-5 sm:bottom-6 sm:left-8">
        <span className="opacity-55">{section.index} — </span>
        {section.label}
      </div>
      <div className="absolute bottom-5 right-5 tabular-nums sm:bottom-6 sm:right-8">
        <span className="opacity-55">ctx </span>
        <span ref={ctxRef}>0000000</span>
        <span className="hidden opacity-55 sm:inline"> / 200,000</span>
      </div>
    </div>
  )
}
