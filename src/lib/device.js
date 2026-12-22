const mq = (q) => typeof matchMedia === 'function' && matchMedia(q).matches

/** true on phones / tablets (no hover, coarse pointer) */
export const isTouch = () => mq('(hover: none), (pointer: coarse)')
/** layout switch used by JS (CSS uses the same 820px breakpoint) */
export const isNarrow = () => window.innerWidth < 820
export const prefersReducedMotion = () => mq('(prefers-reduced-motion: reduce)')
