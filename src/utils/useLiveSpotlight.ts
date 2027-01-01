import { useEffect } from 'react'

type ThemeMode = 'beige' | 'night'

interface SpotlightStop {
  c1: string
  c2: string
  c3: string
}

const PALETTES: Record<ThemeMode, SpotlightStop[]> = {
  beige: [
    { c1: '#191610', c2: '#756A57', c3: '#E8DDC7' },
    { c1: '#393328', c2: '#A99A7D', c3: '#F1E8D5' },
    { c1: '#5A5142', c2: '#191610', c3: '#D9CCB3' },
  ],
  night: [
    { c1: '#EEE5D2', c2: '#817763', c3: '#171717' },
    { c1: '#D8CCB6', c2: '#EEE5D2', c3: '#292929' },
    { c1: '#9F947D', c2: '#EEE5D2', c3: '#101010' },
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
