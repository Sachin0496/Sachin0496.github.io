import { useCallback, useEffect, useState } from 'react'
import { SECTIONS, type SectionId, type Work } from './content'
import type { BlogPost } from './blog'
import { lockScroll, ScrollTrigger, startMotion } from './lib/motion'
import { Loader } from './components/Loader'
import { Hud } from './components/Hud'
import { IndexMenu } from './components/IndexMenu'
import { ProjectDrawer } from './components/ProjectDrawer'
import { BlogReader } from './components/BlogReader'
import { CursorLabel } from './components/CursorLabel'
import { Prompt } from './sections/Prompt'
import { Context } from './sections/Context'
import { Attention } from './sections/Attention'
import { Weights } from './sections/Weights'
import { Receipts } from './sections/Receipts'
import { NextToken } from './sections/NextToken'
import { Blogs } from './sections/Blogs'

function useActiveSection() {
  const [active, setActive] = useState<SectionId>('prompt')
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id as SectionId)
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])
  return active
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [work, setWork] = useState<Work | null>(null)
  const [post, setPost] = useState<BlogPost | null>(null)
  const active = useActiveSection()

  useEffect(() => {
    startMotion()
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    // Layout settles after fonts, canvases and measured cards; keep trigger positions honest.
    let id = 0
    const ro = new ResizeObserver(() => {
      window.clearTimeout(id)
      id = window.setTimeout(() => ScrollTrigger.refresh(), 150)
    })
    ro.observe(document.body)
    return () => {
      ro.disconnect()
      window.clearTimeout(id)
    }
  }, [])

  useEffect(() => {
    lockScroll(!ready || menuOpen || work !== null || post !== null)
  }, [ready, menuOpen, work, post])

  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const closeWork = useCallback(() => setWork(null), [])
  const closePost = useCallback(() => setPost(null), [])

  return (
    <>
      <a href="#context" className="mono sr-only z-[90] bg-paper px-3 py-2 text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip the intro
      </a>
      <Loader onDone={() => setReady(true)} />
      <Hud active={active} onMenu={() => setMenuOpen(true)} />
      <main>
        <Prompt ready={ready} />
        <Context />
        <Attention onOpen={setWork} />
        <Weights />
        <Receipts />
        <Blogs onOpen={setPost} />
        <NextToken />
      </main>
      <IndexMenu open={menuOpen} active={active} onClose={closeMenu} />
      <ProjectDrawer work={work} onClose={closeWork} />
      <BlogReader post={post} onClose={closePost} />
      <CursorLabel />
      <div className="grain" aria-hidden="true" />
    </>
  )
}
