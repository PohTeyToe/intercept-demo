// A slow wave of dots behind the page title, after the AMD e-book's cover art. Still under reduced motion or when paused.
import { useEffect, useRef } from 'react'

export function DotField({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext('2d')
    if (!ctx) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let t = 0
    const draw = () => {
      const w = cv.clientWidth
      const h = cv.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (cv.width !== Math.round(w * dpr)) {
        cv.width = Math.round(w * dpr)
        cv.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const cols = 34
      const rows = 13
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const u = i / (cols - 1)
          const v = j / (rows - 1)
          const wave = Math.sin(u * 6 + t * 0.9) * 0.5 + Math.cos(v * 5 - t * 0.6 + u * 3) * 0.5
          const x = w * (0.42 + u * 0.6) + Math.sin(v * 4 + t * 0.5) * 10
          const y = h * v + wave * 12
          const r = 0.6 + (wave + 1) * 0.9 * u
          const a = Math.max(0, 0.08 + u * 0.55 * ((wave + 1) / 2))
          ctx.fillStyle = `oklch(72% 0.2 ${300 + u * 40} / ${a})`
          ctx.beginPath()
          ctx.arc(x, y, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      if (!pausedRef.current && !still) t += 0.016
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="dots" aria-hidden />
}
