/* All colours inside these shaders are written as final sRGB values (no tone-mapping,
   no colour-space chunk) so what you see matches the hex codes in tokens.css. */

const NOISE = /* glsl */ `
uniform sampler2D uNoise;
float n2(vec2 x){
  vec2 p = floor(x); vec2 f = fract(x); f = f*f*(3.0 - 2.0*f);
  return texture2D(uNoise, (p + f + 0.5) / 256.0).r;
}
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < OCT; i++){ s += a * n2(p); p = p * 2.03 + vec2(17.1, 9.7); a *= 0.5; }
  return s / (1.0 - pow(0.5, float(OCT)));
}
float fbm3(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 3; i++){ s += a * n2(p); p = p * 2.03 + vec2(17.1, 9.7); a *= 0.5; }
  return s / 0.875;
}
`

export const surfaceVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

/** cloud wallpaper: sky gradient + fbm cumulus with a pinkish underside, corner shadows,
    and an optional burn-through (used by the back wall) */
export const wallFrag = /* glsl */ `
uniform float uTime, uDissolve, uLights, uDark;
uniform vec2 uSize;
uniform vec3 uSkyHi, uSkyLo, uCloud, uShade, uSun;
varying vec2 vUv;
varying vec3 vWorld;
${NOISE}
void main(){
  vec2 w = vUv * uSize;
  float near = 1.0 - smoothstep(1.5, 8.0, length(vWorld - cameraPosition));
  vec2 p = w * 0.42 + vec2(uTime * 0.01, 0.0);
  vec2 q = p * vec2(1.0, 1.3);
  // a gentle domain warp makes the edges billow instead of blob
  vec2 wp = vec2(fbm3(q * 0.65 + 3.1), fbm3(q * 0.65 + 8.7)) - 0.5;
  q += wp * 1.15;
  float d  = fbm(q) + (n2(q * 13.0) - 0.5) * 0.11 * near;      // extra crisp detail only when the lens is close
  float dl = fbm(q + vec2(-0.03, 0.085));                      // density a step toward the light (up-left)
  float c  = smoothstep(0.515, 0.585, d);
  float lit = clamp(0.8 + (d - dl) * 12.0, 0.0, 1.0);          // lit top edges, pink-grey undersides
  vec3 sky = mix(uSkyLo, uSkyHi, smoothstep(0.0, 1.0, vUv.y * 0.8 + fbm3(p * 0.4) * 0.35));
  vec3 cloud = mix(uShade, uCloud, lit);
  vec3 col = mix(sky, cloud, c);
  float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  col *= mix(0.6, 1.0, smoothstep(0.0, 0.22, e)) * uDark * uLights;
  if (uDissolve > 0.0){
    float r = length((vUv - 0.5) * vec2(uSize.x / uSize.y, 1.0));
    float m = fbm(w * 0.9) * 0.55 + r * 0.9;
    float edge = uDissolve - m;
    if (edge > 0.0) discard;
    col = mix(col, uSun, 1.0 - smoothstep(0.0, 0.07, -edge));
  }
  gl_FragColor = vec4(col, 1.0);
}
`

/** fake turf: broad tone variation + blade streaks, detail fades with distance (no shimmer) */
export const floorFrag = /* glsl */ `
uniform float uLights;
varying vec2 vUv;
varying vec3 vWorld;
${NOISE}
void main(){
  vec2 p = vWorld.xz;
  float dist = length(vWorld - cameraPosition);
  float near = 1.0 - smoothstep(4.0, 15.0, dist);
  float broad = fbm(p * 0.8);
  float blade = n2(vec2(p.x * 34.0, p.y * 8.0));
  float fine  = n2(p * 64.0);
  vec3 dark = vec3(0.30, 0.37, 0.12);
  vec3 mid  = vec3(0.40, 0.49, 0.16);
  vec3 lite = vec3(0.62, 0.73, 0.27);
  vec3 col = mix(dark, mid, broad);
  col = mix(col, lite, smoothstep(0.5, 0.95, blade * 0.6 + fine * 0.5) * 0.5 * near);
  col *= 0.86 + 0.24 * mix(0.5, fine, near);
  float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  col *= mix(0.5, 1.0, smoothstep(0.0, 0.16, e)) * uLights;
  gl_FragColor = vec4(col, 1.0);
}
`

/** four-point sparkles (the same star the logo carries) */
export const sparkVert = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute float aSpeed;
uniform float uTime, uScale;
varying float vTw;
void main(){
  vec3 pos = position;
  pos.y += sin(uTime * 0.35 + aPhase * 6.283) * 0.18;
  pos.x += cos(uTime * 0.27 + aPhase * 9.0) * 0.10;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vTw = 0.45 + 0.55 * sin(uTime * aSpeed + aPhase * 6.283);
  gl_PointSize = min(aSize * uScale / -mv.z * (0.6 + 0.4 * vTw), 170.0);
  gl_Position = projectionMatrix * mv;
}
`
export const sparkFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vTw;
void main(){
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = pow(abs(p.x), 0.5) + pow(abs(p.y), 0.5);
  float star = 1.0 - smoothstep(0.85, 1.0, d);
  float core = exp(-dot(p, p) * 7.0) * 0.55;
  float a = (star + core) * vTw * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(uColor, vec3(1.0), core), a);
}
`

/** soft contact shadow under the chair */
export const blobFrag = /* glsl */ `
varying vec2 vUv;
void main(){
  float d = length(vUv - 0.5) * 2.0;
  gl_FragColor = vec4(0.04, 0.05, 0.02, 0.42 * (1.0 - smoothstep(0.0, 1.0, d)));
}
`
