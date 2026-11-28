import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { CONTACT_TOKENS, PROFILE } from '../content'
import { gsap, scrollToId, softmax, useReducedMotion } from '../lib/motion'

function useClock(timeZone: string) {
  const fmt = useMemo(
    () => new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
    [timeZone],
  )
  const [now, setNow] = useState(() => fmt.format(new Date()))
  useEffect(() => {
    const id = window.setInterval(() => setNow(fmt.format(new Date())), 1000)
    return () => window.clearInterval(id)
  }, [fmt])
  return now
}

export function NextToken() {
  const reduced = useReducedMotion()
  const [focus, setFocus] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const [visible, setVisible] = useState(reduced)
  const headRef = useRef<HTMLHeadingElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const clock = useClock(PROFILE.timeZone)

  const probs = useMemo(() => {
    const logits = CONTACT_TOKENS.map((t, i) => t.logit + (focus === i ? 3 : 0))
    return softmax(logits, 1)
  }, [focus])

  useEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      if (headRef.current) {
        gsap.fromTo(
          headRef.current.querySelectorAll('[data-word]'),
          { yPercent: 110 },
          { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: headRef.current, start: 'top 80%', once: true } },
        )
      }
      if (panelRef.current) {
        gsap.from(panelRef.current, {
          opacity: 0,
          y: 30,
          duration: 1.2,
          ease: 'expo.out',
          scrollTrigger: { trigger: panelRef.current, start: 'top 88%', once: true, onEnter: () => setVisible(true) },
        })
      }
    })
    return () => ctx.revert()
  }, [reduced])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <section id="next" aria-labelledby="next-title" className="relative flex min-h-svh flex-col px-5 pb-16 pt-32 sm:px-10 sm:pb-20 lg:px-16">
      <div className="mono flex items-center justify-between text-paper/45">
        <span>07 — Next token</span>
        <span>{PROFILE.location}</span>
      </div>

      <h2 id="next-title" ref={headRef} className="heavy mt-12 text-[clamp(3.6rem,15vw,17rem)] leading-[0.84]" aria-label="What comes next?">
        {['What', 'comes', 'next?'].map((w, i) => (
          <span key={w} aria-hidden="true" className={`block overflow-hidden ${i === 1 ? 'pl-[12%]' : i === 2 ? 'pl-[34%]' : ''}`}>
            <span data-word className={`inline-block ${i === 2 ? 'caret caret-slim' : ''}`}>
              {w}
            </span>
          </span>
        ))}
      </h2>

      <div ref={panelRef} className="mt-20 grid gap-10 md:grid-cols-12">
        <p className="serif text-[clamp(1.5rem,2.4vw,2.3rem)] leading-[1.12] text-paper/80 md:col-span-4">
          Building something that has to run fast, small, or offline? I’d like to hear about it.
        </p>

        <ul className="md:col-span-7 md:col-start-6" onPointerLeave={() => setFocus(null)}>
          {CONTACT_TOKENS.map((t, i) => {
            const p = visible ? probs[i] : 0
            return (
              <li key={t.id} className="border-t border-paper/15 last:border-b">
                <div className="flex items-center gap-4 py-5">
                  <a
                    href={t.href}
                    target={t.id === 'email' ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    onPointerEnter={() => setFocus(i)}
                    onFocus={() => setFocus(i)}
                    onBlur={() => setFocus(null)}
                    className="group flex min-w-0 flex-1 items-center gap-4"
                  >
                    <span className="heavy w-28 shrink-0 text-[1.6rem] sm:w-36 sm:text-[2rem]">{t.label}</span>
                    <span className="relative hidden h-[3px] flex-1 bg-paper/10 sm:block">
                      <span
                        className="absolute inset-y-0 left-0 bg-ember transition-[width] duration-700 ease-[cubic-bezier(.16,1,.3,1)]"
                        style={{ width: `${(p * 100).toFixed(1)}%` }}
                      />
                    </span>
                    <span className="mono w-12 shrink-0 text-right tabular-nums text-paper/70">{p.toFixed(2)}</span>
                    <span className="mono hidden min-w-0 truncate text-paper/50 transition-colors group-hover:text-paper lg:block lg:w-56">{t.value}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-paper/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ember" strokeWidth={1.5} />
                  </a>
                  {t.id === 'email' && (
                    <button type="button" onClick={copy} className="mono shrink-0 border border-paper/20 px-2.5 py-1.5 text-paper/70 transition-colors hover:border-ember hover:text-ember">
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="min-h-32 flex-1" />
      <footer className="mono flex flex-col gap-4 border-t border-paper/15 pt-6 text-paper/45 sm:flex-row sm:items-center sm:justify-between">
        <span>© 2026 {PROFILE.name}</span>
        <span className="tabular-nums">
          {PROFILE.coords} · {clock} IST
        </span>
        <button type="button" onClick={() => scrollToId('prompt')} className="flex items-center gap-2 hover:text-paper">
          Back to the prompt <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      </footer>
    </section>
  )
}
