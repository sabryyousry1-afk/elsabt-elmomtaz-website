import * as THREE from 'three'

/** tiny deterministic PRNG so the room looks identical on every load */
export const prng = (seed) => {
  let s = seed >>> 0
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

/** 256² random field — the shaders turn it into value-noise / fbm (clouds, grass) */
export function noiseTexture(size = 256) {
  const rnd = prng(1337)
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = (rnd() * 255) | 0
    data[i * 4 + 1] = (rnd() * 255) | 0
    data[i * 4 + 2] = (rnd() * 255) | 0
    data[i * 4 + 3] = 255
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.generateMipmaps = false
  t.needsUpdate = true
  return t
}

/** soft cumulus billboard with a warm, pink-grey underside (matches the set's clouds) */
export function cloudSprite(seed = 1, w = 512, h = 256) {
  const rnd = prng(seed * 7919)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  const puffs = 17
  for (let i = 0; i < puffs; i++) {
    const t = i / (puffs - 1)
    const bump = Math.sin(t * Math.PI)
    const x = w * (0.15 + 0.7 * t) + (rnd() - 0.5) * w * 0.05
    const r = h * (0.17 + 0.21 * bump) * (0.78 + rnd() * 0.5)
    const y = h * (0.64 - 0.2 * bump * rnd())
    const grd = g.createRadialGradient(x, y, 0, x, y, r)
    grd.addColorStop(0, 'rgba(255,255,255,0.95)')
    grd.addColorStop(0.55, 'rgba(255,255,255,0.72)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  g.globalCompositeOperation = 'source-atop'
  const sh = g.createLinearGradient(0, h * 0.34, 0, h * 0.86)
  sh.addColorStop(0, 'rgba(255,255,255,0)')
  sh.addColorStop(1, 'rgba(204,166,162,0.8)')
  g.fillStyle = sh
  g.fillRect(0, 0, w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** radial light used for the "sun" that appears when the wall burns through */
export function glowTexture(size = 256) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grd.addColorStop(0, 'rgba(255,250,214,1)')
  grd.addColorStop(0.22, 'rgba(253,230,0,0.55)')
  grd.addColorStop(0.6, 'rgba(253,230,0,0.12)')
  grd.addColorStop(1, 'rgba(253,230,0,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, size, size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** greyscale fuzz → bump map for the bouclé fabric of the chair */
export function boucleTexture(size = 128) {
  const rnd = prng(42)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  g.fillStyle = '#808080'
  g.fillRect(0, 0, size, size)
  for (let i = 0; i < 2600; i++) {
    const v = 90 + rnd() * 110
    g.fillStyle = `rgba(${v},${v},${v},0.7)`
    g.beginPath()
    g.arc(rnd() * size, rnd() * size, 0.8 + rnd() * 2.2, 0, Math.PI * 2)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(2, 2)
  return t
}
