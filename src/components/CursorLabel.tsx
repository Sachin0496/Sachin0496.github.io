import { useEffect, useRef } from 'react'
import { onFrame } from '../lib/motion'

/** A small label that trails the pointer over elements with `data-cursor`. Native cursor stays. */
export function CursorLabel() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(pointer: coarse)').matches) return
    const target = { x: 0, y: 0 }
    const pos = { x: 0, y: 0 }
    let label = ''
    let visible = false

    const onMove = (e: PointerEvent) => {
      target.x = e.clientX
      target.y = e.clientY
      const hit = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-cursor]')
      const next = hit?.dataset.cursor ?? ''
      if (next !== label) {
        label = next
        if (next) el.textContent = `${next} ↗`
      }
      if (!!next !== visible) {
        visible = !!next
        if (visible) {
          pos.x = target.x
          pos.y = target.y
        }
        el.style.opacity = visible ? '1' : '0'
        el.style.scale = visible ? '1' : '0.6'
      }
    }
    const hide = () => {
      if (!visible) return
      visible = false
      label = ''
      el.style.opacity = '0'
      el.style.scale = '0.6'
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', hide)
    window.addEventListener('scroll', hide, { passive: true })
    const stop = onFrame(() => {
      if (!visible) return
      pos.x += (target.x - pos.x) * 0.22
      pos.y += (target.y - pos.y) * 0.22
      el.style.transform = `translate3d(${pos.x + 16}px, ${pos.y + 16}px, 0)`
    })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', hide)
      window.removeEventListener('scroll', hide)
      stop()
    }
  }, [])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="mono pointer-events-none fixed left-0 top-0 z-[75] bg-ember px-2 py-1 text-[10px] text-ink opacity-0 transition-[opacity,scale] duration-200"
    />
  )
}
