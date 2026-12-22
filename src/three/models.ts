import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { TreeThemeId } from '../types/christmas'

/** Bake a flat colour into a part. `glow` > 1 overbrightens it, a free stand-in for emissive light. */
function paint<T extends BufferGeometry>(geo: T, hex: string, glow = 1): T {
  const c = new Color(hex)
  const n = geo.attributes.position.count
  const colors = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    colors[i * 3] = c.r * glow
    colors[i * 3 + 1] = c.g * glow
    colors[i * 3 + 2] = c.b * glow
  }
  geo.setAttribute('color', new BufferAttribute(colors, 3))
  return geo
}

function box(
  w: number, h: number, d: number,
  x: number, y: number, z: number,
  hex: string, glow = 1, tiltX = 0,
) {
  return paint(new BoxGeometry(w, h, d).rotateX(tiltX).translate(x, y, z), hex, glow)
}

/** Everything becomes one geometry, so each vehicle or house is a single draw call. */
function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return merged
}

const RED = '#9f1d24'
const GOLD = '#e0a93a'
const DARK = '#1c1a1d'
const WOOD = '#8a5a34'
const CREAM = '#f3dfb8'

function wheels(xs: number[], r: number) {
  return xs.flatMap((x) =>
    [-1.15, 1.15].map((z) =>
      paint(new CylinderGeometry(r, r, 0.22, 14).rotateX(Math.PI / 2).translate(x, r + 0.1, z), DARK),
    ),
  )
}

/** Vehicles face +x; the tree is always on their +z side. */
export function locomotiveGeometry() {
  const along = (r: number, len: number, x: number, hex: string, glow = 1) =>
    paint(new CylinderGeometry(r, r, len, 18).rotateZ(Math.PI / 2).translate(x, 2.3, 0), hex, glow)
  return merge([
    box(7, 0.35, 2.4, 0, 1.05, 0, DARK),
    along(1.12, 4.4, 1, '#1d5a44'),
    along(1.16, 0.16, 2.6, GOLD, 1.4),
    along(1.16, 0.16, 1, GOLD, 1.4),
    along(1.16, 0.16, -0.6, GOLD, 1.4),
    along(0.95, 0.2, 3.3, DARK),
    along(0.36, 0.3, 3.5, '#ffe9ae', 4),
    paint(new CylinderGeometry(0.42, 0.26, 1.2, 12).translate(2.4, 3.9, 0), DARK),
    paint(new CylinderGeometry(0.46, 0.46, 0.14, 12).translate(2.4, 4.45, 0), GOLD, 1.4),
    paint(new SphereGeometry(0.42, 12, 8).translate(0.6, 3.45, 0), GOLD, 1.4),
    box(2, 1.3, 2.7, -2.3, 1.85, 0, RED),
    box(0.2, 1.2, 0.2, -1.4, 3.1, 1.2, RED),
    box(0.2, 1.2, 0.2, -1.4, 3.1, -1.2, RED),
    box(0.2, 1.2, 0.2, -3.2, 3.1, 1.2, RED),
    box(0.2, 1.2, 0.2, -3.2, 3.1, -1.2, RED),
    box(1.5, 1.1, 2.1, -2.3, 3.05, 0, '#ffc56b', 2),
    box(2.5, 0.2, 3, -2.3, 3.8, 0, DARK),
    box(2.4, 0.1, 2.8, -2.3, 3.93, 0, '#e8f0fb', 1.2),
    box(0.4, 0.6, 2.3, 3.6, 0.7, 0, RED),
    ...wheels([2.4, 0.9, -0.6], 0.6),
    ...wheels([-2.5], 0.75),
  ])
}

/** Hollow glass-roof carriage: the same mesh is seen from outside and ridden from inside. */
export function carriageGeometry() {
  const parts: BufferGeometry[] = [
    box(7.4, 0.2, 3, 0, 0.95, 0, DARK),
    box(7.2, 0.04, 2.7, 0, 1.07, 0, WOOD, 1.1),
    box(7.4, 0.08, 0.09, 0, 3.98, 0, GOLD, 1.6),
    box(1.3, 0.07, 0.75, 0, 1.72, 0.75, WOOD, 1.8),
    box(0.12, 0.65, 0.12, 0, 1.4, 0.75, DARK),
    paint(new CylinderGeometry(0.1, 0.085, 0.2, 12).translate(0.35, 1.86, 0.7), RED, 1.8),
    paint(new CylinderGeometry(0.08, 0.08, 0.02, 12).translate(0.35, 1.965, 0.7), '#fff3dc', 2),
    paint(new CylinderGeometry(0.07, 0.16, 0.2, 12).translate(-0.35, 2.03, 0.8), '#ffcf7a', 3.4),
    box(0.05, 0.2, 0.05, -0.35, 1.85, 0.8, GOLD),
    ...wheels([2.4, -2.4], 0.42),
  ]
  for (const side of [-1, 1]) {
    parts.push(
      box(7.4, 0.86, 0.1, 0, 1.48, side * 1.48, RED),
      box(7.3, 0.8, 0.04, 0, 1.48, side * 1.4, WOOD, 1.5),
      box(7.4, 0.08, 0.2, 0, 1.94, side * 1.46, GOLD, 1.3),
      box(7.4, 0.1, 0.1, 0, 3.42, side * 1.46, GOLD, 1.3),
    )
    for (const x of [-3.62, -1.25, 1.25, 3.62]) {
      parts.push(
        box(0.1, 1.45, 0.1, x, 2.68, side * 1.46, CREAM, 1.3),
        box(0.06, 0.06, 1.58, x, 3.72, side * 0.74, CREAM, 1.3, side * 0.35),
      )
    }
    for (const x of [-2.45, 2.45]) {
      parts.push(
        box(1.7, 0.32, 0.8, x, 1.35, side * 0.95, '#7b2130', 1.5),
        box(0.18, 0.95, 0.8, x + (x > 0 ? 0.85 : -0.85), 1.85, side * 0.95, '#7b2130', 1.5),
      )
    }
    for (const x of [-3.64, 3.64]) parts.push(box(0.1, 2.4, 0.95, x, 2.2, side * 0.98, RED, 1.1))
  }
  for (let i = 0; i < 9; i++) {
    parts.push(paint(new SphereGeometry(0.045, 10, 8).translate(-3.2 + i * 0.8, 3.88, 0), '#ffc566', 14))
  }
  return merge(parts)
}

export function cabinGeometry() {
  return merge([
    box(8, 4.4, 6, 0, 2.2, 0, '#5b3a26'),
    paint(new ConeGeometry(6.6, 4, 4).rotateY(Math.PI / 4).translate(0, 6.3, 0), '#dfe9f7'),
    box(1, 3, 1, 2.4, 6.6, 1, '#4a4348'),
    ...[-2.4, 2.4].flatMap((x) => [
      box(1.5, 1.5, 0.1, x, 2.4, 3.03, '#ffc061', 3.2),
      box(1.5, 1.5, 0.1, x, 2.4, -3.03, '#ffc061', 3.2),
    ]),
    box(1.3, 2.7, 0.1, 0, 1.35, 3.03, '#33211a'),
  ])
}

export function pineGeometry() {
  return merge([
    paint(new ConeGeometry(0.34, 0.5, 7).translate(0, 0.35, 0), '#29473f'),
    paint(new ConeGeometry(0.27, 0.42, 7).translate(0, 0.6, 0), '#48685f'),
    paint(new ConeGeometry(0.18, 0.34, 7).translate(0, 0.83, 0), '#a9bfcc'),
  ])
}

export function giftGeometry() {
  return merge([
    box(1, 0.9, 1, 0, 0.45, 0, '#ffffff'),
    box(1.03, 0.93, 0.18, 0, 0.455, 0, '#fff0b8', 1.6),
    box(0.18, 0.93, 1.03, 0, 0.455, 0, '#fff0b8', 1.6),
    paint(new SphereGeometry(0.17, 8, 6).translate(0.13, 1, 0), '#fff0b8', 1.6),
    paint(new SphereGeometry(0.17, 8, 6).translate(-0.13, 1, 0), '#fff0b8', 1.6),
  ])
}

/** Sleigh with Santa and a sack of gifts, facing +x. */
export function sleighGeometry() {
  const ball = (r: number, x: number, y: number, z: number, hex: string, glow = 1) =>
    paint(new SphereGeometry(r, 12, 9).translate(x, y, z), hex, glow)
  return merge([
    box(4, 0.9, 1.9, 0, 1, 0, '#b3202a', 1.2),
    box(4.1, 0.14, 2, 0, 1.5, 0, GOLD, 1.5),
    box(0.3, 1.5, 1.9, -1.95, 1.7, 0, '#b3202a', 1.2),
    box(0.3, 0.9, 1.9, 2, 1.6, 0, '#b3202a', 1.2),
    ...[-0.85, 0.85].flatMap((z) => [
      box(5, 0.12, 0.14, 0.2, 0.15, z, GOLD, 1.5),
      box(0.12, 0.5, 0.12, -1.2, 0.4, z, GOLD, 1.5),
      box(0.12, 0.5, 0.12, 1.2, 0.4, z, GOLD, 1.5),
      paint(new BoxGeometry(0.9, 0.12, 0.14).rotateZ(0.9).translate(2.9, 0.48, z), GOLD, 1.5),
      // Reins reach forward to the reindeer
      box(9.4, 0.05, 0.05, 6, 2, z * 0.55, '#6b3f22', 1.6),
    ]),
    ball(0.95, -1, 2.1, 0, '#7a5230', 1.3),
    box(0.5, 0.5, 0.5, -1, 3, 0.25, '#2c8f63', 1.3),
    box(0.45, 0.45, 0.45, -0.85, 2.95, -0.4, '#e9c04a', 1.3),
    ball(0.75, 0.55, 2.1, 0, '#c9242d', 1.4),
    box(1.5, 0.16, 1.5, 0.55, 1.75, 0, '#fff6ea', 1.2),
    paint(new BoxGeometry(1, 0.26, 0.26).rotateZ(-0.15).translate(1.25, 2.25, 0.5), '#c9242d', 1.4),
    paint(new BoxGeometry(1, 0.26, 0.26).rotateZ(-0.15).translate(1.25, 2.25, -0.5), '#c9242d', 1.4),
    ball(0.42, 0.65, 3.05, 0, '#f2bd98', 1.2),
    ball(0.4, 0.85, 2.8, 0, '#fff6ea', 1.2),
    paint(new CylinderGeometry(0.45, 0.45, 0.16, 12).translate(0.6, 3.3, 0), '#fff6ea', 1.2),
    paint(new ConeGeometry(0.4, 0.8, 12).rotateZ(0.35).translate(0.48, 3.7, 0), '#c9242d', 1.4),
    ball(0.15, 0.32, 4.08, 0, '#fff6ea', 1.3),
  ])
}

/** Reindeer in mid-gallop, facing +x. */
export function reindeerGeometry(nose: string, noseGlow: number) {
  const fur = '#8a5733'
  const leg = (x: number, z: number, lean: number) =>
    paint(new BoxGeometry(0.16, 1.1, 0.16).translate(0, -0.55, 0).rotateZ(lean).translate(x, 1.3, z), '#5e3a22', 1.3)
  const antler = (z: number) => [
    paint(new BoxGeometry(0.08, 0.8, 0.08).rotateX(z * 1.6).translate(1.2, 3.1, z), '#d9b98a', 1.3),
    paint(new BoxGeometry(0.4, 0.07, 0.07).rotateZ(0.6).translate(1.35, 3.15, z * 1.2), '#d9b98a', 1.3),
  ]
  return merge([
    paint(new SphereGeometry(0.5, 12, 8).scale(1.7, 0.95, 0.85).translate(0, 1.6, 0), fur, 1.4),
    paint(new BoxGeometry(0.34, 1, 0.34).rotateZ(-0.5).translate(0.9, 2.15, 0), fur, 1.4),
    paint(new SphereGeometry(0.3, 10, 8).scale(1.45, 0.95, 0.9).translate(1.4, 2.6, 0), fur, 1.4),
    paint(new SphereGeometry(0.12, 8, 6).translate(1.84, 2.6, 0), nose, noseGlow),
    paint(new SphereGeometry(0.16, 8, 6).translate(-0.9, 1.8, 0), '#fff1dc', 1.3),
    box(0.16, 0.9, 0.9, 0.35, 1.6, 0, RED, 1.4),
    leg(0.6, 0.22, 0.9),
    leg(0.5, -0.22, 0.6),
    leg(-0.55, 0.22, -0.8),
    leg(-0.6, -0.22, -0.5),
    ...antler(0.2),
    ...antler(-0.2),
  ])
}

/** Child facing +x, split so coat and arms can be tinted per child. */
export function childGeometries() {
  const ball = (r: number, x: number, y: number, z: number, hex: string, glow = 1) =>
    paint(new SphereGeometry(r, 12, 9).translate(x, y, z), hex, glow)
  return {
    body: merge([
      box(0.26, 0.6, 0.24, 0, 0.3, 0.18, '#2b3550'),
      box(0.26, 0.6, 0.24, 0, 0.3, -0.18, '#2b3550'),
      ball(0.38, 0, 1.78, 0, '#f5c6a3', 1.15),
      ball(0.05, 0.35, 1.84, 0.13, '#2a1a14'),
      ball(0.05, 0.35, 1.84, -0.13, '#2a1a14'),
      ball(0.07, 0.38, 1.74, 0, '#f09a86', 1.1),
      paint(new CylinderGeometry(0.34, 0.34, 0.16, 12).translate(0, 1.44, 0), '#fff3df', 1.1),
    ]),
    coat: merge([
      paint(new CylinderGeometry(0.28, 0.5, 0.95, 12).translate(0, 0.95, 0), '#ffffff'),
      paint(new SphereGeometry(0.41, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(-0.02, 1.86, 0), '#ffffff'),
      ball(0.14, -0.02, 2.34, 0, '#ffffff', 1.6),
    ]),
    // Pivot at the shoulder, hanging down
    arm: merge([
      paint(new CylinderGeometry(0.11, 0.13, 0.62, 8).translate(0, -0.3, 0), '#ffffff'),
      ball(0.15, 0, -0.66, 0, '#ffffff', 1.5),
    ]),
  }
}

/** Drooping fir bough card: 12 triangles, x runs trunk -> tip. */
export function boughGeometry() {
  const geo = new PlaneGeometry(1, 1, 3, 2).rotateX(-Math.PI / 2).translate(0.5, 0, 0)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    pos.setY(i, -0.2 * x * x - Math.abs(pos.getZ(i)) * 0.4)
  }
  return geo
}

const BOUGH_COLORS: Record<TreeThemeId, { dark: string; mid: string; tip: string; snow: number }> = {
  'classic-pine': { dark: '#04120c', mid: '#0f3b25', tip: '#3f7a45', snow: 0.05 },
  'snowy-frost': { dark: '#1a3b45', mid: '#5b8b98', tip: '#d5ebf5', snow: 0.75 },
  'golden-midnight': { dark: '#051410', mid: '#173d2a', tip: '#8a7430', snow: 0 },
}

export function drawBough(canvas: HTMLCanvasElement, theme: TreeThemeId) {
  const { width: w, height: h } = canvas
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, w, h)
  const { dark, mid, tip, snow } = BOUGH_COLORS[theme]
  const from = new Color(dark)
  const via = new Color(mid)
  const to = new Color(tip)
  const c = new Color()
  ctx.lineCap = 'round'

  const twig = (x0: number, y0: number, angle: number, length: number) => {
    const needles = Math.floor(length / 2.4)
    for (let i = 0; i <= needles; i++) {
      const t = i / needles
      const x = x0 + Math.cos(angle) * length * t
      const y = y0 + Math.sin(angle) * length * t
      const reach = (15 + Math.random() * 8) * (1 - t * 0.45)
      // Dark near the trunk, bright at the tips: ambient occlusion for free
      const light = Math.min(1, (x / w) * 0.75 + t * 0.35 + Math.random() * 0.12)
      if (light < 0.5) c.lerpColors(from, via, light * 2)
      else c.lerpColors(via, to, light * 2 - 1)
      for (const side of [-1, 1]) {
        const a = angle + side * (0.62 + Math.random() * 0.35)
        ctx.strokeStyle = Math.random() < snow * t ? '#f2f8ff' : `#${c.getHexString()}`
        ctx.lineWidth = 2.6
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach)
        ctx.stroke()
      }
    }
  }

  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 48
    const length = 118 * (1 - i / 11)
    twig(x, h / 2, 0.72, length)
    twig(x + 18, h / 2, -0.72, length)
  }
  twig(0, h / 2, 0, w - 26)
}

/** Snow plaza: warm light pool by the tree, cool snow outside, soft edge into the backdrop photo. */
export function groundTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256)
  g.addColorStop(0, '#6e5a4c')
  g.addColorStop(0.1, '#c9ab86')
  g.addColorStop(0.24, '#b3aeb4')
  g.addColorStop(0.45, '#8b9bb8')
  g.addColorStop(0.75, 'rgba(120,138,170,0.85)')
  g.addColorStop(1, 'rgba(110,128,160,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)
  ctx.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(40,60,100,0.1)'
    const s = 1 + Math.random() * 2.5
    ctx.fillRect(Math.random() * 512, Math.random() * 512, s, s)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
