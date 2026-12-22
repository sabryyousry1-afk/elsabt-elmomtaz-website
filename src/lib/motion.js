import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { state } from './scrollState'
import { prefersReducedMotion, isTouch } from './device'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

export { gsap, ScrollTrigger }

/** +1 when the inline-end is on the right (LTR), -1 in RTL */
export const DIR = () => (document.documentElement.dir === 'rtl' ? -1 : 1)

/** the house curves — nothing in this project uses a default ease */
export const EASE = { out: 'expo.out', soft: 'power4.out', io: 'expo.inOut' }

let lenis = null
export const getLenis = () => lenis

export function initScroll() {
  if (lenis || state._init) return lenis
  state._init = true

  if (!prefersReducedMotion()) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)), // expo-out
      smoothWheel: true,
    })
    lenis.on('scroll', (e) => {
      ScrollTrigger.update()
      state.velocity = e.velocity || 0
    })
    gsap.ticker.add((t) => lenis.raf(t * 1000))
    gsap.ticker.lagSmoothing(0)
  }

  const onScroll = () => { state.y = window.scrollY }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  ScrollTrigger.addEventListener('refresh', () => {
    state.max = Math.max(1, ScrollTrigger.maxScroll(window))
  })

  if (!isTouch()) {
    window.addEventListener('pointermove', (e) => {
      state.px = (e.clientX / window.innerWidth) * 2 - 1
      state.py = (e.clientY / window.innerHeight) * 2 - 1
    }, { passive: true })
  }
  return lenis
}

export function scrollToTarget(target, opts = {}) {
  const l = getLenis()
  if (l) l.scrollTo(target, { duration: 1.8, easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)), ...opts })
  else {
    const el = typeof target === 'string' ? document.querySelector(target) : target
    if (typeof target === 'number') window.scrollTo({ top: target })
    else if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY })
  }
}

/**
 * Declarative reveals. Call inside a gsap.context().
 *   data-reveal="up"    fade + rise
 *   data-reveal="mask"  every .ln inside slides up out of its .mask
 *   data-reveal="clip"  image wipes open (clip-path) while the <img> settles
 * Elements are visible by default; GSAP only hides them once it is running,
 * so reduced-motion / no-JS users simply see the final state.
 */
export function setupReveals(scope) {
  if (prefersReducedMotion()) return
  const q = (s) => gsap.utils.toArray(s, scope)
  const st = (el, start = 'top 88%') => ({ trigger: el, start, once: true })

  q('[data-reveal="up"]').forEach((el) => {
    gsap.from(el, { y: 46, opacity: 0, duration: 1.3, ease: EASE.out, delay: +el.dataset.delay || 0, scrollTrigger: st(el) })
  })
  q('[data-reveal="mask"]').forEach((el) => {
    gsap.from(el.querySelectorAll('.ln'), { yPercent: 118, duration: 1.35, ease: EASE.out, stagger: 0.09, scrollTrigger: st(el, 'top 86%') })
  })
  q('[data-reveal="clip"]').forEach((el) => {
    const img = el.querySelector('img')
    gsap.fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: EASE.out, scrollTrigger: st(el, 'top 90%') })
    if (img) gsap.from(img, { scale: 1.35, duration: 1.9, ease: EASE.out, scrollTrigger: st(el, 'top 90%') })
  })
}

/** pull a button toward the pointer a little (desktop only) */
export function magnetic(el, strength = 0.32) {
  if (!el || isTouch()) return () => {}
  const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'elastic.out(1, 0.5)' })
  const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'elastic.out(1, 0.5)' })
  const move = (e) => {
    const r = el.getBoundingClientRect()
    xTo((e.clientX - (r.left + r.width / 2)) * strength)
    yTo((e.clientY - (r.top + r.height / 2)) * strength)
  }
  const leave = () => { xTo(0); yTo(0) }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerleave', leave)
  return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
}
