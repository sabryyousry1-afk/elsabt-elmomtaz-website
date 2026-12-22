import { useLayoutEffect, useRef } from 'react'
import { gsap, setupReveals } from '../lib/motion'
import { prefersReducedMotion } from '../lib/device'

/** 02 — the idea, in three lines. Words light up one by one while the section is pinned. */
const lines = [
  { ar: 'ضيف بيقعد.', fr: 'Dayf bey2o3od.' },
  { ar: 'إياد بيسأل اللي محدش بيسأله.', fr: 'Eyad beys2al elly ma7ad beys2alo.', key: 'اللي محدش بيسأله' },
  { ar: 'وساعات المونتاج بيخلص قبل 7 بربع ساعة.', fr: 'W sa3at el montage bey5las 2abl el 7 be rob3 sa3a.', key: 'قبل 7 بربع ساعة' },
]

export default function Manifesto() {
  const root = useRef(null)

  useLayoutEffect(() => {
    const reduced = prefersReducedMotion()
    const ctx = gsap.context(() => {
      setupReveals(root.current)
      if (reduced) return
      const words = gsap.utils.toArray('.mf-w')
      const marks = gsap.utils.toArray('.mf-mark')
      gsap.set(words, { opacity: 0.16 })
      gsap.set(marks, { scaleX: 0 })
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root.current, start: 'top top', end: '+=210%', scrub: 0.6, pin: true, anticipatePin: 1 },
      })
      tl.to(words, { opacity: 1, stagger: 0.5, duration: 0.5 })
        .to(marks, { scaleX: 1, stagger: 0.9, duration: 1.4, ease: 'power3.out' }, 1.4)
        .to('.mf-fr', { opacity: 0.75, y: 0, stagger: 0.8, duration: 1.2, ease: 'power3.out' }, 1.0)
        .to({}, { duration: 1.4 }) // hold the finished sentence for a beat before un-pinning
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section className="mf" id="idea" data-section ref={root}>
      <div className="wrap mf-inner">
        <p className="eyebrow mf-eye" data-reveal="up">02 · <span className="fr">El fekra</span></p>
        <div className="mf-lines">
          {lines.map((l, i) => {
            const parts = l.key ? l.ar.split(l.key) : [l.ar]
            const words = (t) => t.split(' ').filter(Boolean).map((w, k) => <span key={k} className="mf-w">{w} </span>)
            return (
              <div className="mf-line" key={i}>
                <p className="mf-ar display-ar">
                  {l.key ? (
                    <>
                      {words(parts[0])}
                      <span className="mf-hl"><span className="mf-mark" />{l.key.split(' ').map((w, k) => <span key={k} className="mf-w">{w} </span>)}</span>
                      {words(parts[1])}
                    </>
                  ) : words(l.ar)}
                </p>
                <p className="mf-fr fr">{l.fr}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
