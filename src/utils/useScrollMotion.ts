import { useEffect, useState } from 'react'

const SECTION_IDS = ['top', 'paste', 'review', 'ask', 'brief', 'faq']

export function useScrollMotion() {
  const [activeSection, setActiveSection] = useState('top')

  useEffect(() => {
    const progressBar = document.querySelector<HTMLElement>(
      '.scroll-progress-bar',
    )

    let frame = 0

    const updateScroll = () => {
      frame = 0

      const top = window.scrollY
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      )

      const progress = Math.min(1, Math.max(0, top / max))

      if (progressBar) {
        progressBar.style.transform = `scaleX(${progress})`
      }
    }

    const onScroll = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(updateScroll)
      }
    }

    updateScroll()

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)

      if (frame !== 0) {
        window.cancelAnimationFrame(frame)
      }
    }
  }, [])

  useEffect(() => {
    const elements = SECTION_IDS.map((id) =>
      document.getElementById(id),
    ).filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)

        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id)
        }
      },
      { rootMargin: '-22% 0px -48% 0px', threshold: [0.1, 0.35, 0.6] },
    )

    for (const el of elements) observer.observe(el)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal]'),
    )

    if (nodes.length === 0) return

    const reduce = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches

    if (reduce || typeof IntersectionObserver === 'undefined') {
      for (const node of nodes) node.classList.add('is-visible')
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )

    for (const node of nodes) observer.observe(node)

    return () => observer.disconnect()
  }, [])

  return { activeSection }
}
