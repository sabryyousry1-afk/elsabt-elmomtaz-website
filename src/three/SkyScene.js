import * as THREE from 'three'
import gsap from 'gsap'
import { state } from '../lib/scrollState'
import { noiseTexture, cloudSprite, glowTexture, prng } from './textures'
import { surfaceVert, wallFrag, floorFrag, sparkVert, sparkFrag, blobFrag } from './shaders'


const { clamp, lerp, damp, degToRad } = THREE.MathUtils
const sstep = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b)
const easeOut = (t) => 1 - Math.pow(1 - t, 3)
const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

/* colours sampled from the show's frames (see tokens.css) */
const PAL = { sky: '#2b6585', skyHi: '#4c849f', skyLo: '#1f5f80', cloud: '#f0e9e3', shade: '#cdb2ac', sun: '#fde600' }

/* camera dolly: fractions of the way from the start to the back wall (z), and offsets as a share of room size */
const KEY_Z = [0, 0.31, 0.59, 0.83, 0.96, 1.45]
const KEY_Y = [-0.1, -0.08, -0.07, -0.06, -0.03, 0.02] // × room height
const KEY_X = [0, -0.035, -0.07, -0.1, -0.05, 0] //      × room width

const CHAIR_H = 2.1 // height of the chair model, in its own units

/* where things sit on screen at scroll 0 (fractions of the viewport). `tilt` = how far the camera looks down at the start. */
function layout(aspect) {
  const portrait = aspect < 0.9
  const dim = portrait
    ? { w: 6.2, h: 9.5, back: -9, front: 8, fov: 50, tilt: 7, chair: { x: 0.0, base: 0.74, h: 0.18 } }
    : { w: 8.6, h: 6.0, back: -8, front: 7, fov: 38, tilt: 3, chair: { x: 0.03, base: 0.84, h: 0.26 } }
  const tv = Math.tan(degToRad(dim.fov / 2))
  const th = tv * aspect
  const dH = dim.h / 2 / (tv * 0.66) //  back wall fills ~66% of the height…
  const dW = dim.w / 2 / (th * 0.92) //   …but never more than 92% of the width
  dim.zs = dim.back + Math.max(dH, dW)
  dim.floor = -dim.h / 2
  dim.portrait = portrait
  dim.tv = tv
  return dim
}

const _cam = new THREE.PerspectiveCamera()
const _ray = new THREE.Raycaster()
const _dir = new THREE.Vector3()

/** the floor point that shows up at screen (sx, sy) when the camera sits at its opening pose */
function floorPoint(dim, aspect, start, sx, sy) {
  _cam.fov = dim.fov
  _cam.aspect = aspect
  _cam.updateProjectionMatrix()
  _cam.position.copy(start)
  _cam.lookAt(start.x * 0.4, start.y * 0.6 - Math.tan(degToRad(dim.tilt)) * 10, start.z - 10)
  _cam.updateMatrixWorld(true)
  _ray.setFromCamera({ x: sx * 2, y: -(sy - 0.5) * 2 }, _cam)
  const t = (dim.floor - _ray.ray.origin.y) / _ray.ray.direction.y
  const p = _ray.ray.origin.clone().addScaledVector(_ray.ray.direction, t)
  _cam.getWorldDirection(_dir)
  const depth = p.clone().sub(start).dot(_dir)
  return { p, depth }
}

export class SkyScene {
  constructor(canvas, { mobile = false, reduced = false } = {}) {
    this.canvas = canvas
    this.mobile = mobile
    this.reduced = reduced
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance' })
    this.maxDpr = mobile ? 1.5 : 1.75
    this.renderer.setClearColor(PAL.sky)

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(PAL.sky)
    this.scene.fog = new THREE.Fog(PAL.sky, 12, 80)
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 160)
    this.scene.add(this.camera)

    this.noise = noiseTexture()
    this.time = 0
    this.h = 0
    this.after = 0
    this.intro = 0
    this.px = 0
    this.py = 0
    this.pos = new THREE.Vector3()
    this.look = new THREE.Vector3()
    this.dirty = true
    this._acc = 0
    this._frames = 0

    this.build()
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(canvas)
    this.resize()
    gsap.ticker.add(this.tick)
  }

  /* ───────────────────────── build ───────────────────────── */
  build() {
    const OCT = this.mobile ? 4 : 5
    this.u = {
      uNoise: { value: this.noise },
      uTime: { value: 0 },
      uLights: { value: 0 },
    }
    const palette = () => ({
      uSkyHi: { value: rgb(PAL.skyHi) },
      uSkyLo: { value: rgb(PAL.skyLo) },
      uCloud: { value: rgb(PAL.cloud) },
      uShade: { value: rgb(PAL.shade) },
      uSun: { value: rgb(PAL.sun) },
    })
    const wall = (dark) =>
      new THREE.ShaderMaterial({
        vertexShader: surfaceVert,
        fragmentShader: wallFrag,
        side: THREE.DoubleSide,
        defines: { OCT },
        uniforms: { ...this.u, ...palette(), uSize: { value: new THREE.Vector2(1, 1) }, uDissolve: { value: 0 }, uDark: { value: dark } },
      })
    const plane = new THREE.PlaneGeometry(1, 1)
    this.room = new THREE.Group()
    this.back = new THREE.Mesh(plane, wall(1))
    this.left = new THREE.Mesh(plane, wall(0.86))
    this.right = new THREE.Mesh(plane, wall(0.86))
    this.ceil = new THREE.Mesh(plane, wall(0.92))
    this.floor = new THREE.Mesh(
      plane,
      new THREE.ShaderMaterial({ vertexShader: surfaceVert, fragmentShader: floorFrag, side: THREE.DoubleSide, defines: { OCT }, uniforms: { ...this.u } }),
    )
    this.room.add(this.back, this.left, this.right, this.ceil, this.floor)
    this.scene.add(this.room)

    // the chair + its contact shadow
    this.chair = buildChair()
    this.hemi = new THREE.HemisphereLight(0xfff4ec, 0x7a8a40, 1.25)
    this.sun = new THREE.DirectionalLight(0xfff0e0, 2.4)
    this.sun.position.set(-3, 5, 5)
    this.blob = new THREE.Mesh(
      plane,
      new THREE.ShaderMaterial({ vertexShader: surfaceVert, fragmentShader: blobFrag, transparent: true, depthWrite: false }),
    )
    this.blob.rotation.x = -Math.PI / 2
    this.scene.add(this.chair, this.blob, this.hemi, this.sun)

    // sparkles — the logo's four-point star, drifting in the room
    const N = this.mobile ? 16 : 30
    const rnd = prng(99)
    this.sparkBase = new Float32Array(N * 3).map(() => rnd())
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(N).map(() => 0.2 + rnd() * 0.4), 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(N).map(() => rnd()), 1))
    g.setAttribute('aSpeed', new THREE.BufferAttribute(new Float32Array(N).map(() => 0.8 + rnd() * 1.6), 1))
    this.sparkU = { uTime: this.u.uTime, uScale: { value: 600 }, uColor: { value: rgb(PAL.sun) }, uOpacity: { value: 1 } }
    this.sparks = new THREE.Points(
      g,
      new THREE.ShaderMaterial({ vertexShader: sparkVert, fragmentShader: sparkFrag, uniforms: this.sparkU, transparent: true, depthWrite: false }),
    )
    this.sparks.frustumCulled = false
    this.scene.add(this.sparks)

    // the open sky behind the wall: layered cloud billboards + a warm light
    this.clouds = []
    const texs = [cloudSprite(1), cloudSprite(2), cloudSprite(3)]
    const NC = this.mobile ? 14 : 26
    const r2 = prng(7)
    for (let i = 0; i < NC; i++) {
      const mat = new THREE.SpriteMaterial({ map: texs[i % 3], transparent: true, depthWrite: false, opacity: 0, fog: true })
      const s = new THREE.Sprite(mat)
      const w = 9 + r2() * 13
      s.scale.set(w, w * 0.5, 1)
      s.userData = { base: 0.5 + r2() * 0.4, drift: (r2() - 0.5) * 0.25 }
      s.position.set((r2() - 0.5) * 36, (r2() - 0.5) * 16, -12 - (i / NC) * 80 + (r2() - 0.5) * 5)
      this.clouds.push(s)
      this.scene.add(s)
    }
    this.glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }),
    )
    this.glow.scale.set(90, 90, 1)
    this.glow.position.set(0, 1.5, -70)
    this.glow.renderOrder = -1
    this.camera.add(this.glow)
  }

  /* ───────────────────── size + layout ───────────────────── */
  resize() {
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (!w || !h) return
    this.aspect = w / h
    const target = Math.min(window.devicePixelRatio || 1, this.maxDpr)
    this.dpr = Math.min(this.dpr ?? target, target)
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setSize(w, h, false)
    this.dim = layout(this.aspect)
    this.camera.fov = this.dim.fov
    this.camera.aspect = this.aspect
    this.camera.updateProjectionMatrix()
    this.sparkU.uScale.value = (h * this.dpr) / (2 * Math.tan(degToRad(this.dim.fov / 2)))
    this.applyLayout()
    this.dirty = true
  }

  applyLayout() {
    const { w, h, back, front, zs, floor } = this.dim
    const d = front - back
    const cz = (front + back) / 2
    const set = (m, x, y, z, rx, ry, sx, sy, sizeX, sizeY) => {
      m.position.set(x, y, z)
      m.rotation.set(rx, ry, 0)
      m.scale.set(sx, sy, 1)
      m.material.uniforms.uSize?.value.set(sizeX, sizeY)
    }
    set(this.back, 0, 0, back, 0, 0, w, h, w, h)
    set(this.left, -w / 2, 0, cz, 0, Math.PI / 2, d, h, d, h)
    set(this.right, w / 2, 0, cz, 0, -Math.PI / 2, d, h, d, h)
    set(this.ceil, 0, h / 2, cz, Math.PI / 2, 0, w, d, w, d)
    set(this.floor, 0, floor, cz, -Math.PI / 2, 0, w, d, w, d)

    // camera path (uniformly parameterised Catmull-Rom through the keys)
    const pts = KEY_Z.map((f, i) => new THREE.Vector3(KEY_X[i] * w, KEY_Y[i] * h, lerp(zs, back, f)))
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5)

    // chair: pinned to a spot on the floor that lands where the layout wants it on screen
    const c = this.dim.chair
    const { p, depth } = floorPoint(this.dim, this.aspect, pts[0], c.x, c.base)
    const cs = (c.h * 2 * depth * this.dim.tv) / CHAIR_H
    p.z = Math.max(p.z, back + 1.4)
    this.chair.scale.setScalar(cs)
    this.chair.position.set(p.x, floor, p.z)
    this.chair.rotation.y = -0.34
    this.blob.position.set(p.x, floor + 0.012, p.z + 0.05 * cs)
    this.blob.scale.set(2.7 * cs, 2.3 * cs, 1)

    // sparkles fill the room volume
    const pos = this.sparks.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(
        i,
        (this.sparkBase[i * 3] - 0.5) * w * 0.96,
        floor + 0.7 + this.sparkBase[i * 3 + 1] * (h - 1.3),
        back + 0.6 + this.sparkBase[i * 3 + 2] * (zs - back - 1),
      )
    }
    pos.needsUpdate = true
  }

  /* ───────────────────────── frame ───────────────────────── */
  tick = (_t, deltaMs) => {
    const dt = Math.min(0.05, (deltaMs || 16.7) / 1000)
    if (this.reduced && !this.dirty && this.intro >= 1) return
    this.time += this.reduced ? 0 : dt
    const snap = state.snap
    const heroT = this.reduced ? 0 : state.hero
    const afterT = this.reduced ? 0 : clamp((state.y - state.heroEnd) / Math.max(1, state.max - state.heroEnd), 0, 1)
    this.h = snap ? heroT : damp(this.h, heroT, 4.2, dt)
    this.after = snap ? afterT : damp(this.after, afterT, 2.6, dt)
    if (state.ready && this.intro < 1) this.intro = snap || this.reduced ? 1 : Math.min(1, this.intro + dt / 2.6)
    this.px = damp(this.px, state.px, 3, dt)
    this.py = damp(this.py, state.py, 3, dt)

    this.update()
    this.renderer.render(this.scene, this.camera)
    this.dirty = false
    this.guard(dt)
  }

  update() {
    const e = easeOut(this.intro)
    const h = this.h
    this.u.uTime.value = this.time
    this.u.uLights.value = e
    this.hemi.intensity = 1.25 * e
    this.sun.intensity = 2.4 * e

    // dolly
    this.curve.getPoint(clamp(h, 0, 1), this.pos)
    this.pos.z += (1 - e) * 2.4
    this.pos.z -= this.after * 46
    this.pos.y += this.after * 3.5
    this.pos.x += Math.sin(this.after * 7) * 1.1
    const k = (1 - clamp(h * 1.4, 0, 1)) * (1 - this.after)
    this.pos.x += this.px * 0.38 * k
    this.pos.y += -this.py * 0.22 * k
    if (!this.reduced) this.pos.x += Math.sin(this.time * 0.35) * 0.05 * k // idle sway (also on phones)
    this.camera.position.copy(this.pos)
    const tilt = this.dim.tilt * (1 - sstep(h, 0, 0.5)) // looks down at the room first, then levels out
    this.look.set(this.pos.x * 0.4 + this.px * 0.5 * k, this.pos.y * 0.6 - this.py * 0.25 * k - Math.tan(degToRad(tilt)) * 10, this.pos.z - 10)
    this.camera.lookAt(this.look)

    // the wall burns through, the sky and the sun appear
    this.back.material.uniforms.uDissolve.value = sstep(h, 0.58, 0.84) * 1.5
    this.sparkU.uOpacity.value = (1 - sstep(h, 0.7, 0.9)) * e
    this.glow.material.opacity = sstep(h, 0.62, 0.92) * 0.85 * (1 - this.after * 0.85)
    const fade = sstep(h, 0.55, 0.85)
    for (const s of this.clouds) {
      const dist = s.position.distanceTo(this.camera.position)
      s.material.opacity = s.userData.base * fade * sstep(dist, 3, 12)
      s.position.x += s.userData.drift * 0.016
    }
  }

  /** drop the pixel ratio if the GPU can't keep up (phones, software GL) */
  guard(dt) {
    this._acc += dt
    if (++this._frames < 90) return
    if (this._acc / this._frames > 0.026 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.25)
      this.renderer.setPixelRatio(this.dpr)
      this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false)
      this.sparkU.uScale.value = (this.canvas.clientHeight * this.dpr) / (2 * Math.tan(degToRad(this.dim.fov / 2)))
    }
    this._acc = 0
    this._frames = 0
  }

  dispose() {
    gsap.ticker.remove(this.tick)
    this.ro.disconnect()
    this.scene.traverse((o) => {
      o.geometry?.dispose?.()
      const m = o.material
      if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose?.(); x.dispose() })
    })
    this.noise.dispose()
    this.renderer.dispose()
  }
}
