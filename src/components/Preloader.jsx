import { useLayoutEffect, useRef } from 'react'
import { gsap } from '../lib/motion'
import { prefersReducedMotion } from '../lib/device'

/**
 * "السبت سبعة إلا" — the clock runs 6:55 → 7:00 while fonts load, then the doors open.
 * onOpen fires the moment the doors start moving (3D lights + hero intro start together).
 */
export default function Preloader({ onOpen, onDone }) {
  const root = useRef(null)

  useLayoutEffect(() => {
    const el = root.current
    const reduced = prefersReducedMotion()
    const ctx = gsap.context(() => {
      const mm = el.querySelector('.pl-m')
      const hh = el.querySelector('.pl-h')
      const clock = el.querySelector('.pl-clock')
      const t = { v: 0 }
      let last = -1
      const tick = () => {
        const step = Math.round(t.v)
        if (step === last) return
        last = step
        const done = step >= 5
        hh.textContent = done ? '7' : '6'
        mm.textContent = done ? '00' : String(55 + step)
        clock.classList.toggle('is-seven', done)
        gsap.fromTo(clock, { scale: 1.035 }, { scale: 1, duration: 0.5, ease: 'expo.out' })
      }
      const count = gsap.to(t, { v: 5, duration: reduced ? 0.01 : 2.0, ease: 'none', onUpdate: tick, onComplete: tick })
      const fonts = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 4000))])
      Promise.all([fonts, count.then()]).then(() => {
        gsap.delayedCall(reduced ? 0 : 0.35, () => {
          onOpen?.()
          gsap
            .timeline({ onComplete: () => { el.style.display = 'none'; onDone?.() } })
            .to('.pl-clock, .pl-note', { opacity: 0, scale: 1.06, duration: reduced ? 0.01 : 0.5, ease: 'power3.in' })
            .to('.pl-top', { yPercent: -100, duration: reduced ? 0.01 : 1.3, ease: 'expo.inOut' }, 0.3)
            .to('.pl-bot', { yPercent: 100, duration: reduced ? 0.01 : 1.3, ease: 'expo.inOut' }, 0.3)
        })
      })
    }, root)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="pl" ref={root} role="status" aria-label="Loading">
      <div className="pl-half pl-top" />
      <div className="pl-half pl-bot" />
      <div className="pl-clock" dir="ltr" aria-hidden="true">
        <span className="pl-h">6</span>
        <span className="pl-c">:</span>
        <span className="pl-m">55</span>
        <span className="pl-pm">PM</span>
      </div>
      <p className="pl-note" aria-hidden="true">
        <span>السبت سبعة إلا…</span>
        <span className="fr">El sabt sab3a ella…</span>
      </p>
    </div>
  )
}
