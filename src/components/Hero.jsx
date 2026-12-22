import { useEffect, useLayoutEffect, useRef } from 'react'
import { gsap, ScrollTrigger, scrollToTarget } from '../lib/motion'
import { state } from '../lib/scrollState'
import { prefersReducedMotion } from '../lib/device'
import { href } from '../data/links'
import logo from '../assets/img/sabt-logo.webp'
import portrait from '../assets/img/image_b6f13525.png'

export default function Hero({ ready }) {
  const root = useRef(null)
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) {
        ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom top', onRefresh: s => { state.heroEnd = s.end } })
        return
      }
      const tl = gsap.timeline({ scrollTrigger: {
        trigger: root.current, start: 'top top', end: '+=110%', pin: true, scrub: 0.7,
        anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: s => { state.hero = s.progress }, onRefresh: s => { state.heroEnd = s.end },
      } })
      tl.to('.cinema-copy, .cinema-cue', { opacity: 0, y: 25, duration: 0.25 }, 0)
        .to('.cinema-portrait', { scale: 1.12, opacity: 0, duration: 0.65 }, 0.25)
        .to('.cinema-logo', { scale: 1.35, opacity: 0, duration: 0.65 }, 0.25)
    }, root)
    return () => ctx.revert()
  }, [])
  useEffect(() => {
    if (!ready || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.cinema-logo', { opacity: 0, scale: 0.92 }, { opacity: 0.72, scale: 1, duration: 1.5, ease: 'power3.out' })
      gsap.fromTo('.cinema-portrait', { opacity: 0, y: 35 }, { opacity: 1, y: 0, duration: 1.4, delay: 0.2, ease: 'power3.out' })
      gsap.fromTo('.cinema-copy, .cinema-cue', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1, delay: 0.5, ease: 'power2.out' })
    }, root)
    return () => ctx.revert()
  }, [ready])
  return (
    <section className="hero cinema-hero" id="top" data-section ref={root}>
      <div className="cinema-stage" aria-hidden="true">
        <div className="cinema-halo" />
        <img className="cinema-logo" src={logo} alt="logo-elsabt-elomotaz" />
        <img className="cinema-portrait" src={portrait} alt="eyad-elmogy" />
      </div>
      <h1 className="sr-only">السبت الممتاز — إياد الموجي</h1>
      <div className="cinema-copy">
        <p className="eyebrow">كل سبت · الساعة 7</p>
        <p className="hero-tag"><em>اقعد.</em> الكرسي مريح.</p>
        <p className="hero-sub">برنامج حواري كوميدي. من غير بدل، ومن غير مجاملات.</p>
        <div className="cinema-actions">
          <a className="btn btn--sun" href={href('firstEpisode')} target="_blank" rel="noopener">اتفرج على أول حلقة ←</a>
          <a className="btn btn--ghost" href={href('documentary')} target="_blank" rel="noopener">الفيلم الوثائقي</a>
        </div>
      </div>
      <button className="cinema-cue" onClick={() => scrollToTarget('#idea')} aria-label="انزل">انزل ↓</button>
    </section>
  )
}
