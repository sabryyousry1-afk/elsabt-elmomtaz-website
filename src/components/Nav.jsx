import { useEffect, useRef, useState } from 'react'
import { gsap, getLenis, scrollToTarget, magnetic } from '../lib/motion'
import { navLinks } from '../data/sections'
import { href } from '../data/links'

const Spark = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className="nav-spark">
    <path fill="currentColor" d="M16 2.5c1.1 8 5 11.9 13 13-8 1.1-11.9 5-13 13-1.1-8-5-11.9-13-13 8-1.1 11.9-5 13-13Z" />
  </svg>
)

export default function Nav() {
  const [open, setOpen] = useState(false)
  const menu = useRef(null)
  const cta = useRef(null)
  const first = useRef(true)

  useEffect(() => magnetic(cta.current, 0.25), [])

  useEffect(() => {
    const m = menu.current
    const lenis = getLenis()
    if (first.current) { first.current = false; gsap.set(m, { clipPath: 'inset(0% 0% 100% 0%)' }); return }
    document.documentElement.classList.toggle('menu-open', open)
    if (open) lenis?.stop(); else lenis?.start()
    const ctx = gsap.context(() => {
      if (open) {
        gsap.to(m, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'expo.out' })
        gsap.fromTo('.menu .ln', { yPercent: 115 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07, delay: 0.15 })
        gsap.fromTo('.menu-foot > *', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: 0.4 })
      } else {
        gsap.to(m, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.7, ease: 'expo.inOut' })
      }
    }, m)
    return () => ctx.revert()
  }, [open])

  const go = (id) => (e) => {
    e.preventDefault()
    setOpen(false)
    document.documentElement.classList.remove('menu-open')
    getLenis()?.start()
    scrollToTarget('#' + id)
  }

  return (
    <>
      <header className="nav">
        <a className="nav-brand" href="#top" onClick={go('top')} aria-label="السبت الممتاز">
          <Spark />
          <span className="nav-brand-t">السبت الممتاز</span>
        </a>
        <nav className="nav-links" aria-label="Main">
          {navLinks.map((s) => (
            <a key={s.id} href={'#' + s.id} className="roll" onClick={go(s.id)}>
              <span>{s.ar}</span>
              <span className="fr" aria-hidden="true">{s.fr}</span>
            </a>
          ))}
        </nav>
        <a ref={cta} className="btn btn--sun nav-cta" href={href('youtube')} target="_blank" rel="noopener">
          <span>اتفرج</span>
        </a>
        <button className="nav-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <i /><i />
        </button>
      </header>

      <div className="menu" ref={menu} aria-hidden={!open} inert={!open}>
        <nav className="menu-nav" aria-label="Mobile">
          {navLinks.map((s, i) => (
            <a key={s.id} href={'#' + s.id} onClick={go(s.id)} className="menu-link">
              <span className="mask"><span className="ln">
                <b className="menu-n">0{i + 1}</b>
                <span className="display-ar">{s.ar}</span>
                <span className="fr menu-fr">{s.fr}</span>
              </span></span>
            </a>
          ))}
        </nav>
        <div className="menu-foot">
          <a className="btn btn--sun" href={href('youtube')} target="_blank" rel="noopener">اتفرج على القناة</a>
          <p className="fr">Kol sabt · 7 PM · Cairo</p>
        </div>
      </div>
    </>
  )
}
