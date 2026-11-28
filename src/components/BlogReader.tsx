import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { formatPostDate, type Block, type BlogPost } from '../blog'
import { SECTIONS } from '../content'
import { renderChart } from './charts'
import { gsap, prefersReducedMotion } from '../lib/motion'

const INDEX = SECTIONS.find((s) => s.id === 'blogs')?.index ?? '06'
const SAFE_HREF = /^(https?:\/\/|mailto:|\/|#)/i
const pad = (n: number) => String(n).padStart(2, '0')

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function headingId(slug: string, block: { text: string; id?: string }) {
  return `${slug}-${block.id ?? slugify(block.text)}`
}

/**
 * Inline renderer for **bold**, *italic* and [link](url). Plain string output, React escapes everything.
 * Links are limited to http(s), mailto, same-site paths and fragments; anything else renders as text.
 */
function renderInline(text: string): ReactNode[] {
  const re = new RegExp('\\[([^\\]]+)\\]\\(([^)\\s]+)\\)|\\*\\*([^*]+)\\*\\*|\\*([^*\\n]+)\\*', 'g')
  const out: ReactNode[] = []
  let last = 0
  let key = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const k = key++
    if (m[1] !== undefined) {
      const href = m[2]
      if (SAFE_HREF.test(href)) {
        const external = /^https?:/i.test(href)
        out.push(
          <a
            key={k}
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className="link-underline text-ink underline decoration-ember decoration-[1.5px] underline-offset-[3px] hover:text-ember"
          >
            {m[1]}
          </a>,
        )
      } else {
        out.push(m[1])
      }
    } else if (m[3] !== undefined) {
      out.push(
        <strong key={k} className="font-semibold text-ink">
          {m[3]}
        </strong>,
      )
    } else {
      out.push(<em key={k}>{m[4]}</em>)
    }
    last = re.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function BlockView({ block, slug }: { block: Block; slug: string }) {
  switch (block.type) {
    case 'p':
      return <p className="mt-6 text-[1.06rem] leading-[1.75] text-ink/85">{renderInline(block.text)}</p>

    case 'h2':
      return (
        <h2 id={headingId(slug, block)} className="heavy mt-16 text-[clamp(1.9rem,4.4vw,2.7rem)]">
          {block.text}
        </h2>
      )

    case 'h3':
      return (
        <h3 id={block.id ? headingId(slug, block) : undefined} className="heavy mt-12 text-[1.45rem] leading-[1.05]">
          {block.text}
        </h3>
      )

    case 'list':
      return block.ordered ? (
        <ol className="mt-6 space-y-3">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-4 text-[1.06rem] leading-[1.7] text-ink/85">
              <span className="mono pt-1.5 text-ink/40">{pad(i + 1)}</span>
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <ul className="mt-6 space-y-3">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-4 text-[1.06rem] leading-[1.7] text-ink/85">
              <span aria-hidden="true" className="mt-[0.8em] h-px w-3 shrink-0 bg-ink/40" />
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ul>
      )

    case 'quote':
      return (
        <blockquote className="mt-12 border-l-2 border-ember pl-6">
          <p className="serif text-[clamp(1.5rem,3vw,1.95rem)] leading-[1.2] text-ink/85">{renderInline(block.text)}</p>
          {block.cite && <footer className="mono mt-3 text-ink/55">— {block.cite}</footer>}
        </blockquote>
      )

    case 'callout':
      return (
        <aside className="mt-10 border-t-2 border-ink bg-paper-2 p-5 sm:p-6">
          <div className="mono text-ink/60">{block.label}</div>
          <p className="mt-2 text-[1rem] leading-relaxed text-ink/85">{renderInline(block.text)}</p>
        </aside>
      )

    case 'table':
      return (
        <figure className="mt-10">
          {/* Wide tables scroll sideways inside their own region instead of pushing the page. */}
          <div role="region" aria-label={block.caption ?? 'Table'} tabIndex={0} className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[28rem] border-collapse text-left text-[0.95rem]">
              <thead>
                <tr>
                  {block.columns.map((c) => (
                    <th key={c} scope="col" className="mono border-b border-ink/30 py-3 pr-4 font-normal text-ink/60">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, ri) => (
                  <tr key={ri} className="border-b border-ink/12">
                    {row.map((cell, ci) => (
                      <td key={ci} className="py-3 pr-4 align-top tabular-nums text-ink/85">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && <figcaption className="mono mt-3 text-ink/55">{block.caption}</figcaption>}
        </figure>
      )

    case 'chart':
      return (
        <figure className="mt-10">
          {/* Charts are drawn for a dark surface, so they sit on the ink card. */}
          <div className="overflow-x-auto bg-ink p-5 text-paper sm:p-6">{renderChart(block.chartId)}</div>
          {block.caption && <figcaption className="mono mt-3 text-ink/55">{block.caption}</figcaption>}
        </figure>
      )

    case 'stats':
      return (
        <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-ink/15 pt-8 sm:grid-cols-3">
          {block.items.map((s) => (
            <li key={s.label}>
              <div className="heavy text-[clamp(1.9rem,4vw,2.6rem)]">{s.value}</div>
              <div className="mono mt-2 text-ink/60">{s.label}</div>
            </li>
          ))}
        </ul>
      )

    case 'divider':
      return <hr className="mt-14 border-ink/15" />

    default: {
      const unreachable: never = block
      return unreachable
    }
  }
}

export function BlogReader({ post, onClose }: { post: BlogPost | null; onClose: () => void }) {
  const [shown, setShown] = useState<BlogPost | null>(post)
  const panelRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  // Keep content mounted during the exit animation.
  useEffect(() => {
    if (post) {
      returnFocus.current = document.activeElement as HTMLElement
      setShown(post)
    }
  }, [post])

  useEffect(() => {
    const panel = panelRef.current
    const backdrop = backdropRef.current
    if (!panel || !backdrop || !shown) return
    const instant = prefersReducedMotion()
    if (post) {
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
  }, [post, shown])

  useEffect(() => {
    if (!post) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [post, onClose])

  if (!shown) return null
  const w = shown
  const headings = w.blocks.flatMap((b) => (b.type === 'h2' ? [b] : []))

  const jumpTo = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    const panel = panelRef.current
    const el = document.getElementById(id)
    if (!panel || !el) return
    const top = el.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 96
    panel.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="reader-title">
      <div ref={backdropRef} className="absolute inset-0 bg-void/70" onClick={onClose} />
      <div
        ref={panelRef}
        data-lenis-prevent
        className="absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto overscroll-contain bg-paper text-ink lg:w-[calc(100%-2.5rem)]"
      >
        <div className="mono sticky top-0 z-10 flex items-center justify-between bg-paper/95 px-5 py-5 text-ink/55 backdrop-blur-sm sm:px-10 lg:px-16">
          <span>
            {INDEX} — Blogs
          </span>
          <button ref={closeRef} type="button" onClick={onClose} className="flex items-center gap-2 text-ink hover:text-ember" aria-label="Close">
            Close <X className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>

        <article className="px-5 pb-20 sm:px-10 lg:px-16">
          <div className="mx-auto max-w-[70ch]">
            <header>
              <div data-stagger className="mono flex flex-wrap items-center gap-x-4 gap-y-1 text-ink/55">
                <time dateTime={w.date}>{formatPostDate(w.date)}</time>
                <span aria-hidden="true">·</span>
                <span>{w.readingMinutes} min read</span>
              </div>
              <h1 id="reader-title" data-stagger className="heavy mt-6 break-words text-[clamp(2.6rem,8vw,5.6rem)]">
                {w.title}
              </h1>
              <p data-stagger className="serif mt-4 text-[clamp(1.5rem,3vw,1.9rem)] leading-[1.15] text-ink/80">{w.subtitle}</p>
              {w.cover && <img data-stagger src={w.cover} alt="" className="mt-10 aspect-[16/9] w-full object-cover" />}
              <p data-stagger className="mt-8 text-[1.1rem] leading-relaxed text-ink/80">
                {w.summary}
              </p>
              <ul data-stagger className="mono mt-6 flex flex-wrap gap-x-4 gap-y-2 text-ink/50">
                {w.tags.map((t) => (
                  <li key={t}>#{t}</li>
                ))}
              </ul>
            </header>

            {headings.length > 0 && (
              <nav aria-label="On this page" className="mt-12 border-t border-ink/15 pt-6">
                <div className="mono text-ink/50">On this page</div>
                <ol className="mt-4 space-y-2">
                  {headings.map((h, i) => {
                    const id = headingId(w.slug, h)
                    return (
                      <li key={id} className="flex gap-4 text-[1rem]">
                        <span className="mono pt-1 text-ink/40">{pad(i + 1)}</span>
                        <a href={`#${id}`} onClick={jumpTo(id)} className="link-underline text-ink/85 hover:text-ink">
                          {h.text}
                        </a>
                      </li>
                    )
                  })}
                </ol>
              </nav>
            )}

            <div className="mt-4">
              {w.blocks.map((b, i) => (
                <BlockView key={i} block={b} slug={w.slug} />
              ))}
            </div>

            <div className="mono mt-20 flex items-center justify-between border-t border-ink/15 pt-6 text-ink/55">
              <span>End of post</span>
              <button type="button" onClick={onClose} className="text-ink hover:text-ember">
                Back to Blogs
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  )
}
