import { useEffect, useState } from 'react'
import { initScroll, getLenis, ScrollTrigger } from './lib/motion'
import { state } from './lib/scrollState'
import SkyCanvas from './components/SkyCanvas'
import Preloader from './components/Preloader'
import Nav from './components/Nav'
import ProgressUI from './components/ProgressUI'
import Hero from './components/Hero'
import Manifesto from './components/Manifesto'

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    document.documentElement.classList.add('is-loading')
    initScroll()
    getLenis()?.stop()
    if (new URLSearchParams(location.search).has('debug')) {
      window.__lenis = getLenis()
      window.__state = state
    }
    // once fonts + layout settle, re-measure every pin
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
  }, [])

  const open = () => { state.ready = true; setReady(true) }
  const done = () => {
    document.documentElement.classList.remove('is-loading')
    getLenis()?.start()
    ScrollTrigger.refresh()
  }

  return (
    <>
      <SkyCanvas />
      <Preloader onOpen={open} onDone={done} />
      <Nav />
      <main>
        <Hero ready={ready} />
        <Manifesto />
      </main>
      <ProgressUI />
      <div className="grain" aria-hidden="true" />
    </>
  )
}