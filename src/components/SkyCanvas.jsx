import { useEffect, useRef } from 'react'
import { isNarrow, isTouch, prefersReducedMotion } from '../lib/device'

/** The one persistent WebGL canvas: the cloud room first, then the open sky behind every section. */
export default function SkyCanvas() {
  const ref = useRef(null)

  useEffect(() => {
    let scene
    let dead = false
    import('../three/SkyScene.js').then(({ SkyScene }) => {
      if (dead) return
      try {
        scene = new SkyScene(ref.current, { mobile: isNarrow() || isTouch(), reduced: prefersReducedMotion() })
        if (new URLSearchParams(location.search).has('debug')) window.__sky = scene
      } catch (err) {
        console.warn('[sky] WebGL unavailable — falling back to the flat sky.', err)
        document.documentElement.classList.add('no-webgl')
      }
    })
    return () => {
      dead = true
      scene?.dispose()
    }
  }, [])

  return <canvas ref={ref} className="sky" aria-hidden="true" />
}
