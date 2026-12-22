/**
 * One plain mutable object shared between React/GSAP (writers) and the WebGL
 * loop (reader). Nothing here goes through React state — it is read every frame.
 */
export const state = {
  hero: 0, //      0..1 progress through the pinned hero
  y: 0, //         current scroll position (px)
  heroEnd: 0, //   scroll position where the hero un-pins (px)
  max: 1, //       max scroll (px)
  velocity: 0, //  smoothed scroll velocity
  px: 0, //        pointer x  -1..1
  py: 0, //        pointer y  -1..1
  ready: false, // preloader finished → intro can play
  snap: false, //  debug: skip damping (used by the screenshot tests)
}
