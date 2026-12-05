import React, { useEffect, useRef } from 'react'
import type { SnowStyle } from '../types/christmas'

interface SnowCanvasProps {
  styleMode: SnowStyle
}

interface Flake {
  x: number
  y: number
  radius: number
  speedY: number
  drift: number
  phase: number
  opacity: number
  isGold: boolean
}

export const SnowCanvas: React.FC<SnowCanvasProps> = ({ styleMode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || styleMode === 'off') return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    const isMobile = width < 768

    const setupSize = () => {
      width = window.innerWidth
      height = window.innerHeight
      // Cap DPR at 1.5 so high-DPI mobile screens stay cool and silky 60fps
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    setupSize()

    const count = isMobile ? 34 : Math.min(82, Math.max(48, Math.floor(width / 18)))
    const flakes: Flake[] = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1.0 + Math.random() * (isMobile ? 2.2 : 2.6),
      speedY: 0.4 + Math.random() * 1.05,
      drift: 0.22 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.3 + Math.random() * 0.58,
      isGold: styleMode === 'gold' && idx % 2 === 0,
    }))

    window.addEventListener('resize', setupSize, { passive: true })

    let animId = 0
    let tick = 0
    let paused = document.hidden

    const onVisibility = () => {
      paused = document.hidden
      if (!paused && animId === 0) {
        animId = requestAnimationFrame(render)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    const render = () => {
      if (paused) {
        animId = 0
        return
      }
      tick += 0.014
      ctx.clearRect(0, 0, width, height)

      for (const f of flakes) {
        f.y += f.speedY
        f.x += Math.sin(tick + f.phase) * f.drift

        if (f.y > height + 8) {
          f.y = -6
          f.x = Math.random() * width
        }
        if (f.x > width + 8) f.x = -8
        if (f.x < -8) f.x = width + 8

        if (f.isGold) {
          // GPU-friendly soft double-circle glow (avoids expensive ctx.shadowBlur on phones!)
          const twinkle = 0.62 + 0.38 * Math.sin(tick * 3.0 + f.phase)
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.radius * 2.3, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(255, 214, 92, ${f.opacity * 0.22 * twinkle})`
          ctx.fill()

          ctx.beginPath()
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(255, 232, 138, ${f.opacity * twinkle})`
          ctx.fill()
        } else {
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(255, 250, 240, ${f.opacity})`
          ctx.fill()
        }
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      if (animId) cancelAnimationFrame(animId)
      window.removeEventListener('resize', setupSize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [styleMode])

  if (styleMode === 'off') return null

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-10 pointer-events-none"
      aria-hidden="true"
    />
  )
}
