/** Skybox that wraps the scene photo around the horizon four times, mirrored so it has no seams. */
export const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = p.xyww;
}`

export const skyFragment = /* glsl */ `
uniform sampler2D uMap;
uniform float uSpan;
uniform vec3 uTop;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float u = atan(d.x, d.z) / 6.2831853 * 4.0 + 0.5;
  float v = 0.5 + asin(d.y) / uSpan;
  vec3 col = texture2D(uMap, vec2(u, clamp(v, 0.002, 0.998))).rgb * 0.8;
  col = mix(col, uTop, smoothstep(0.7, 1.0, v));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`

/** Fairy lights: one draw call, twinkling entirely on the GPU. */
export const lightsVertex = /* glsl */ `
uniform float uTime;
uniform float uScale;
attribute vec3 color;
attribute float phase;
varying vec3 vColor;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float twinkle = 0.62 + 0.38 * sin(uTime * (1.0 + fract(phase) * 1.6) + phase);
  vColor = color * twinkle;
  gl_PointSize = clamp(uScale * 1.15 / -mv.z, 2.5, 46.0);
}`

export const lightsFragment = /* glsl */ `
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float halo = max(0.0, 1.0 - d);
  float core = smoothstep(0.34, 0.12, d);
  gl_FragColor = vec4(vColor * halo * halo * 0.75 + mix(vColor, vec3(1.0), 0.6) * core, 1.0);
  #include <colorspace_fragment>
}`

export const snowVertex = /* glsl */ `
uniform float uTime;
uniform float uScale;
uniform float uGold;
attribute float phase;
varying vec4 vColor;
void main() {
  vec3 p = position;
  p.y = mod(p.y - uTime * (1.6 + fract(phase * 7.0) * 1.8), 62.0);
  p.x += sin(uTime * 0.5 + phase) * 1.6;
  p.z += cos(uTime * 0.4 + phase) * 1.6;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // Nothing within arm's reach: keeps flakes out of the carriage
  gl_PointSize = -mv.z < 6.0 ? 0.0 : clamp(uScale * 0.34 / -mv.z, 1.5, 14.0);
  bool gold = uGold > 0.5 && fract(phase * 3.0) > 0.5;
  vColor = gold ? vec4(1.0, 0.76, 0.28, 0.9) : vec4(0.95, 0.97, 1.0, 0.75);
}`

export const snowFragment = /* glsl */ `
varying vec4 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vColor.rgb, vColor.a * smoothstep(1.0, 0.35, d));
  #include <colorspace_fragment>
}`

/** Short-lived soft particles: engine smoke, sleigh sparkle, snowball bursts. shape = (life, rise, start size, end size). */
export const puffVertex = /* glsl */ `
uniform float uTime;
uniform float uScale;
uniform vec4 uShape;
attribute float birth;
varying float vAlpha;
void main() {
  float age = clamp((uTime - birth) / uShape.x, 0.0, 1.0);
  vec4 mv = modelViewMatrix * vec4(position + vec3(0.0, age * uShape.y, 0.0), 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = age >= 1.0 ? 0.0 : min(uScale * mix(uShape.z, uShape.w, age) / -mv.z, 90.0);
  vAlpha = 1.0 - age;
}`

export const puffFragment = /* glsl */ `
uniform vec4 uColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(uColor.rgb, uColor.a * vAlpha * smoothstep(1.0, 0.0, d));
  #include <colorspace_fragment>
}`

/** Ornaments: camera-facing quads from one atlas. data = (atlas cell, size, glow, sway phase). */
export const ornamentVertex = /* glsl */ `
uniform float uTime;
attribute vec3 center;
attribute vec4 data;
varying vec2 vQuad;
varying float vCell;
varying float vGlow;
void main() {
  vQuad = position.xy * 2.0;
  vCell = data.x;
  vGlow = data.z * (0.8 + 0.2 * sin(uTime * 2.4 + data.w));
  float a = sin(uTime * 1.3 + data.w) * 0.07;
  vec2 corner = position.xy - vec2(0.0, 0.3);
  corner = mat2(cos(a), sin(a), -sin(a), cos(a)) * corner + vec2(0.0, 0.3);
  vec4 mv = viewMatrix * vec4(center, 1.0);
  mv.xy += corner * data.y;
  mv.z += 1.3;
  gl_Position = projectionMatrix * mv;
}`

export const ornamentFragment = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vQuad;
varying float vCell;
varying float vGlow;
void main() {
  // The picture fills the middle 60% of the quad; the rest is room for the glow
  vec2 uv = vQuad / 0.6 * 0.5 + 0.5;
  vec4 tex = vec4(0.0);
  if (all(greaterThan(uv, vec2(0.01))) && all(lessThan(uv, vec2(0.99)))) {
    vec2 cell = vec2(mod(vCell, 3.0), 2.0 - floor(vCell / 3.0));
    tex = texture2D(uAtlas, (cell + uv) / 3.0);
  }
  float halo = max(0.0, 1.0 - length(vQuad));
  vec3 glow = vec3(1.0, 0.62, 0.2) * halo * halo * vGlow;
  // Premultiplied: the picture blends, the glow adds
  gl_FragColor = vec4(tex.rgb * tex.a * 1.12 + glow * (1.0 - tex.a), tex.a);
  #include <colorspace_fragment>
}`
