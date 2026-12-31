import { useEffect } from 'react'

type ThemeMode = 'light' | 'dark' | 'knight'

interface SpotlightStop {
  c1: string
  c2: string
  c3: string
}

const PALETTES: Record<ThemeMode, SpotlightStop[]> = {
  light: [
    { c1: '#3B82F6', c2: '#FF6B2B', c3: '#8B5CF6' },
    { c1: '#8B5CF6', c2: '#EC4899', c3: '#06B6D4' },
    { c1: '#06B6D4', c2: '#3B82F6', c3: '#F59E0B' },
    { c1: '#FF6B2B', c2: '#F59E0B', c3: '#6366F1' },
    { c1: '#6366F1', c2: '#14B8A6', c3: '#EC4899' },
  ],
  dark: [
    { c1: '#4285F4', c2: '#9B72CB', c3: '#FF6B2B' },
    { c1: '#9B72CB', c2: '#D96570', c3: '#38BDF8' },
    { c1: '#06B6D4', c2: '#4285F4', c3: '#A855F7' },
    { c1: '#FF6B2B', c2: '#D96570', c3: '#4285F4' },
    { c1: '#38BDF8', c2: '#818CF8', c3: '#F59E0B' },
  ],
  knight: [
    { c1: '#22D3EE', c2: '#6366F1', c3: '#0EA5E9' },
    { c1: '#6366F1', c2: '#A855F7', c3: '#22D3EE' },
    { c1: '#14B8A6', c2: '#22D3EE', c3: '#818CF8' },
    { c1: '#818CF8', c2: '#38BDF8', c3: '#F59E0B' },
    { c1: '#0EA5E9', c2: '#2DD4BF', c3: '#6366F1' },
  ],
}

/** Drives a Gemini-style hovering spotlight that shifts color every second and reflects off glass panels. */
export function useLiveSpotlight(theme: ThemeMode) {
  useEffect(() => {
    const root = document.documentElement
    const stops = PALETTES[theme]
    let colorIdx = 0

    const applyStop = (idx: number) => {
      const stop = stops[idx % stops.length]
      root.style.setProperty('--spot-c1', stop.c1)
      root.style.setProperty('--spot-c2', stop.c2)
      root.style.setProperty('--spot-c3', stop.c3)
    }

    applyStop(0)

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      root.style.setProperty('--spot-x', '50%')
      root.style.setProperty('--spot-y', '24%')
      return
    }

    const colorTimer = window.setInterval(() => {
      colorIdx = (colorIdx + 1) % stops.length
      applyStop(colorIdx)
    }, 1000)

    let targetX = 50
    let targetY = 26
    let curX = 50
    let curY = 26
    let lastPointerAt = 0
    let frame = 0

    const onPointerMove = (e: PointerEvent) => {
      targetX = (e.clientX / Math.max(1, window.innerWidth)) * 100
      targetY = (e.clientY / Math.max(1, window.innerHeight)) * 100
      lastPointerAt = performance.now()
    }

    const tick = (now: number) => {
      // Smoothly orbit across the viewport when idle so the light always feels alive.
      if (now - lastPointerAt > 1800) {
        const t = now * 0.00055
        targetX = 50 + Math.sin(t) * 34
        targetY = 38 + Math.cos(t * 1.3) * 28
      }

      curX += (targetX - curX) * 0.08
      curY += (targetY - curY) * 0.08
      root.style.setProperty('--spot-x', `${curX.toFixed(2)}%`)
      root.style.setProperty('--spot-y', `${curY.toFixed(2)}%`)
      frame = window.requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    frame = window.requestAnimationFrame(tick)

    return () => {
      window.clearInterval(colorTimer)
      window.removeEventListener('pointermove', onPointerMove)
      window.cancelAnimationFrame(frame)
    }
  }, [theme])
}
