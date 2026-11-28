import { useEffect, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { BLOG_POSTS, formatPostDate, type BlogPost } from '../blog'
import { SECTIONS } from '../content'
import { gsap, useReducedMotion } from '../lib/motion'

const INDEX = SECTIONS.find((s) => s.id === 'blogs')?.index ?? '06'

export function Blogs({ onOpen }: { onOpen: (post: BlogPost) => void }) {
  const reduced = useReducedMotion()
  const gridRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const grid = gridRef.current
    if (!grid || reduced) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        grid.querySelectorAll('[data-card]'),
        { y: 90, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.2,
          ease: 'expo.out',
          stagger: 0.1,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: grid, start: 'top 82%', once: true },
        },
      )
    }, grid)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section id="blogs" aria-labelledby="blogs-title" className="relative px-5 pb-32 pt-32 sm:px-10 lg:px-16">
      <div className="mono flex items-center justify-between text-paper/45">
        <span>{INDEX} — Blogs</span>
        <span>{BLOG_POSTS.length} {BLOG_POSTS.length === 1 ? 'post' : 'posts'}</span>
      </div>
      <h2 id="blogs-title" className="mt-10 text-[clamp(2.6rem,7.4vw,8.5rem)] leading-[0.92]">
        <span className="heavy block">Writing,</span>
        <span className="serif block text-paper/80">in the open.</span>
      </h2>

      {BLOG_POSTS.length === 0 ? (
        <p className="mono mt-16 text-paper/45">Posts coming soon.</p>
      ) : (
        <ul ref={gridRef} className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {BLOG_POSTS.map((post, i) => {
            const light = i % 2 === 0
            return (
              <li key={post.slug} data-card className="group">
                <button
                  type="button"
                  data-cursor="Read"
                  onClick={() => onOpen(post)}
                  className={`flex h-full w-full flex-col p-6 text-left transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 hover:shadow-[0_30px_60px_-24px_rgba(0,0,0,.7)] focus-visible:-translate-y-1 ${
                    light ? 'bg-paper text-ink' : 'border border-paper/12 bg-void-2 text-paper'
                  }`}
                >
                  <span className="mono flex w-full items-center justify-between opacity-60">
                    <span>{formatPostDate(post.date)}</span>
                    <span>{post.readingMinutes} min read</span>
                  </span>

                  <span className="heavy mt-8 block text-[clamp(2rem,3vw,2.8rem)]">{post.title}</span>
                  <span className="serif mt-3 block text-[1.45rem] leading-[1.15] opacity-75">{post.subtitle}</span>
                  <span className="mt-6 block line-clamp-3 text-[0.95rem] leading-relaxed opacity-75">{post.summary}</span>

                  <span className="mono mt-auto flex w-full items-end justify-between gap-3 pt-8 opacity-60">
                    <span className="flex min-w-0 flex-wrap gap-x-3 gap-y-1">
                      {post.tags.map((t) => (
                        <span key={t}>#{t}</span>
                      ))}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
