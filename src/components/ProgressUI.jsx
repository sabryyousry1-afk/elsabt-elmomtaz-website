import { useLayoutEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '../lib/motion'
import { sections } from '../data/sections'

/** thin sun progress bar (grows right→left in RTL) + the "03 / 08" section counter */
export default function ProgressUI() {
  const bar = useRef(null)
  const [idx, setIdx] = useState(0)

  useLayoutEffect(() => {
    const set = gsap.quickSetter(bar.current, 'scaleX')
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => set(self.progress) })
      sections.forEach((s, i) => {
        const el = document.getElementById(s.id)
        if (!el) return
        ScrollTrigger.create({
          trigger: el,
          start: 'top 60%',
          end: 'bottom 60%',
          onToggle: (self) => self.isActive && setIdx(i),
        })
      })
    })
    return () => ctx.revert()
  }, [])

  const cur = sections[idx]
  const pad = (n) => String(n).padStart(2, '0')
  return (
    <>
      <div className="pbar" aria-hidden="true"><i ref={bar} /></div>
      <div className="count" aria-hidden="true">
        <span className="count-n"><b key={idx}>{pad(idx + 1)}</b><em>/ {pad(sections.length)}</em></span>
        <span className="count-t"><span>{cur.ar}</span><span className="fr">{cur.fr}</span></span>
        <span className="ticks">{sections.map((s, i) => <i key={s.id} className={i === idx ? 'on' : ''} />)}</span>
      </div>
    </>
  )
}
