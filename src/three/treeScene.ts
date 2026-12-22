import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CustomBlending,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  LinearFilter,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  NormalBlending,
  Object3D,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  TubeGeometry,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  ORNAMENT_OPTIONS,
  type SnowStyle,
  TREE_SLOTS,
  TREE_THEMES,
  type TreeThemeId,
  type WishItem,
} from '../types/christmas'
import { assignCopies, slotPosition, TRACK_POINTS, TREE, treeRadiusAt } from './layout'
import {
  boughGeometry,
  cabinGeometry,
  carriageGeometry,
  childGeometries,
  drawBough,
  giftGeometry,
  groundTexture,
  locomotiveGeometry,
  pineGeometry,
  reindeerGeometry,
  sleighGeometry,
} from './models'
import {
  lightsFragment,
  lightsVertex,
  ornamentFragment,
  ornamentVertex,
  skyFragment,
  skyVertex,
  puffFragment,
  puffVertex,
  snowFragment,
  snowVertex,
} from './shaders'

export interface SceneCallbacks {
  onWish: (wish: WishItem) => void
  onSlot: (slotIndex: number) => void
  onStar: () => void
  onTrain: () => void
  onZoom: (zoom: number) => void
}

interface Pickable {
  x: number
  y: number
  z: number
  angle: number
  wish?: WishItem
  slot?: number
}

const MAX_ORNAMENTS = 240
const MARKER_CELL = 8
const TRAIN_SPEED = 4.6
const CAR_GAP = 8
const RIDE_CAR = 2
const FRAME_MS = 10.5 // 120 Hz screens render every other frame: cooler and easier on the battery
const STAR_Y = TREE.top + 1.6
const HOME_Y = 23 // a little below the middle, so the train shows above the bottom dock

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (t: number) => t * t * (3 - 2 * t)
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** Throws when WebGL is missing or software-only; the caller then keeps the 2D tree. */
export function createTreeScene(container: HTMLElement, callbacks: SceneCallbacks) {
  const renderer = new WebGLRenderer({
    antialias: true,
    failIfMajorPerformanceCaveat: true,
    powerPreference: 'high-performance',
  })
  const canvas = renderer.domElement
  canvas.style.display = 'block'
  canvas.style.touchAction = 'none'
  container.appendChild(canvas)

  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 640
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let pixelRatio = Math.min(window.devicePixelRatio || 1, isSmall ? 1.6 : 1.5)

  const scene = new Scene()
  const camera = new PerspectiveCamera(45, 1, 1, 500)
  const time = { value: 0 }
  const scale = { value: 800 } // pixels per world unit at distance 1, for point sizes
  const dummy = new Object3D()
  const tint = new Color()

  scene.add(new HemisphereLight('#a9c4ff', '#b98a62', 1.5))
  const moon = new DirectionalLight('#fff0d8', 2.1)
  moon.position.set(30, 50, 45)
  scene.add(moon)

  // ---------- Backdrop ----------
  const skyMaterial = new ShaderMaterial({
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    uniforms: {
      uMap: { value: new Texture() },
      uSpan: { value: 0.88 },
      uTop: { value: new Color('#070c18') },
    },
    side: BackSide,
    depthWrite: false,
  })
  const sky = new Mesh(new SphereGeometry(1, 32, 24), skyMaterial)
  sky.frustumCulled = false
  sky.renderOrder = -2
  scene.add(sky)

  const ground = new Mesh(
    new CircleGeometry(150, 48).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: groundTexture(), transparent: true, depthWrite: false }),
  )
  ground.renderOrder = -1
  scene.add(ground)

  // ---------- Tree ----------
  const boughCanvas = document.createElement('canvas')
  // Fixed before the first upload: a GPU texture cannot change size afterwards
  boughCanvas.width = 512
  boughCanvas.height = 256
  const boughTexture = new CanvasTexture(boughCanvas)
  boughTexture.colorSpace = SRGBColorSpace
  boughTexture.anisotropy = 4

  const boughs: Array<{ y: number; angle: number }> = []
  for (let y = TREE.base; y < TREE.top - 0.4; y += y > 44 ? 0.95 : 1.3) {
    const n = Math.max(6, Math.ceil((treeRadiusAt(y) * Math.PI * 2) / 1.75))
    const offset = Math.random() * 6
    for (let i = 0; i < n; i++) {
      boughs.push({ y: y + Math.random() * 0.8, angle: offset + ((i + Math.random() * 0.5) / n) * Math.PI * 2 })
    }
  }
  const foliage = new InstancedMesh(
    boughGeometry(),
    new MeshBasicMaterial({
      map: boughTexture,
      alphaTest: 0.35,
      alphaToCoverage: true,
      side: DoubleSide,
    }),
    boughs.length,
  )
  dummy.rotation.order = 'YZX'
  boughs.forEach(({ y, angle }, i) => {
    const r = treeRadiusAt(y)
    const length = (2.2 + r * 0.33) * (0.85 + Math.random() * 0.35)
    const inner = Math.max(0, r - length * 0.72)
    const t = (y - TREE.base) / (TREE.top - TREE.base)
    dummy.position.set(Math.sin(angle) * inner, y + length * 0.18, Math.cos(angle) * inner)
    // Local +x points outward; boughs hang low at the skirt and lift towards the crown
    dummy.rotation.set((Math.random() - 0.5) * 0.7, angle - Math.PI / 2, -0.5 + t * 0.75 + (Math.random() - 0.5) * 0.25)
    dummy.scale.set(length, length, length * 0.62)
    dummy.updateMatrix()
    foliage.setMatrixAt(i, dummy.matrix)
    foliage.setColorAt(i, tint.setScalar(0.75 + Math.random() * 0.5))
  })
  foliage.computeBoundingSphere()
  scene.add(foliage)
  dummy.rotation.set(0, 0, 0)

  const coreHeight = TREE.top - TREE.base
  const coreMaterial = new MeshBasicMaterial({ color: '#081510' })
  const core = new Mesh(new ConeGeometry(TREE.radius * 0.72, coreHeight, 20), coreMaterial)
  core.position.y = TREE.base + coreHeight / 2 + 0.4
  const trunk = new Mesh(
    new CylinderGeometry(1.3, 2.1, TREE.base + 1, 12),
    new MeshLambertMaterial({ color: '#5a3b28' }),
  )
  trunk.position.y = TREE.base / 2
  scene.add(core, trunk)

  // Fairy lights: a garland spiralling down the tree, a scatter, and a canopy over the tunnel
  const lightPos: number[] = []
  const garland = isSmall ? 520 : 800
  for (let i = 0; i < garland; i++) {
    const t = Math.sqrt(i / garland)
    const y = TREE.top - 1 - t * (coreHeight - 1.5)
    const a = t * Math.PI * 2 * 11
    const r = treeRadiusAt(y) + 0.45
    lightPos.push(Math.sin(a) * r, y + Math.sin(i * 0.9) * 0.25, Math.cos(a) * r)
  }
  for (let i = 0; i < (isSmall ? 220 : 380); i++) {
    const y = TREE.top - 2 - Math.sqrt(Math.random()) * (coreHeight - 3)
    const a = Math.random() * Math.PI * 2
    const r = treeRadiusAt(y) + 0.2
    lightPos.push(Math.sin(a) * r, y, Math.cos(a) * r)
  }
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996
    const r = 2.5 + Math.sqrt(i / 150) * 11.5
    lightPos.push(Math.sin(a) * r, 7.6 + Math.sin(i * 1.7) * 0.5, Math.cos(a) * r)
  }
  const lightCount = lightPos.length / 3
  const lightsGeometry = new BufferGeometry()
  lightsGeometry.setAttribute('position', new BufferAttribute(new Float32Array(lightPos), 3))
  lightsGeometry.setAttribute('color', new BufferAttribute(new Float32Array(lightCount * 3), 3))
  lightsGeometry.setAttribute(
    'phase',
    new BufferAttribute(Float32Array.from({ length: lightCount }, () => Math.random() * 40), 1),
  )
  const lights = new Points(
    lightsGeometry,
    new ShaderMaterial({
      vertexShader: lightsVertex,
      fragmentShader: lightsFragment,
      uniforms: { uTime: time, uScale: scale },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(lights)

  // ---------- Star ----------
  const starShape = new Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 1 : 2.4
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
  }
  const star = new Mesh(
    new ExtrudeGeometry(starShape, { depth: 0.2, bevelSize: 0.35, bevelThickness: 0.55, bevelSegments: 1 }),
    new MeshLambertMaterial({ color: '#ffc845', emissive: '#a8640c' }),
  )
  star.geometry.translate(0, 0, -0.1)
  star.position.y = STAR_Y
  scene.add(star)

  // ---------- Ornaments (every wish on the tree, one draw call) ----------
  const atlasCanvas = document.createElement('canvas')
  atlasCanvas.width = atlasCanvas.height = 576
  const atlas = new CanvasTexture(atlasCanvas)
  atlas.colorSpace = SRGBColorSpace
  const ornamentImages: HTMLImageElement[] = []
  let locked = false
  let disposed = false

  const drawAtlas = () => {
    const ctx = atlasCanvas.getContext('2d')!
    ctx.clearRect(0, 0, 576, 576)
    ornamentImages.forEach((img, i) => {
      if (!img.complete || !img.naturalWidth) return
      const x = (i % 3) * 192
      const y = Math.floor(i / 3) * 192
      ctx.drawImage(img, x + 6, y + 6, 180, 180)
      if (locked) {
        ctx.font = '58px sans-serif'
        ctx.fillText('🔒', x + 112, y + 176)
      }
    })
    // Last cell: the gold "hang it here" marker
    ctx.lineWidth = 14
    ctx.strokeStyle = '#ffd166'
    ctx.fillStyle = 'rgba(20,14,6,0.72)'
    ctx.beginPath()
    ctx.arc(480, 480, 74, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(480, 444)
    ctx.lineTo(480, 516)
    ctx.moveTo(444, 480)
    ctx.lineTo(516, 480)
    ctx.stroke()
    atlas.needsUpdate = true
  }
  ORNAMENT_OPTIONS.forEach((option) => {
    const img = new Image()
    img.onload = () => !disposed && drawAtlas()
    img.src = option.imageSrc
    ornamentImages.push(img)
  })
  drawAtlas()

  const quad = new PlaneGeometry(1, 1)
  const ornamentGeometry = new InstancedBufferGeometry()
  ornamentGeometry.index = quad.index
  ornamentGeometry.setAttribute('position', quad.attributes.position)
  const centers = new InstancedBufferAttribute(new Float32Array(MAX_ORNAMENTS * 3), 3)
  const ornamentData = new InstancedBufferAttribute(new Float32Array(MAX_ORNAMENTS * 4), 4)
  ornamentGeometry.setAttribute('center', centers)
  ornamentGeometry.setAttribute('data', ornamentData)
  ornamentGeometry.instanceCount = 0
  const ornaments = new Mesh(
    ornamentGeometry,
    new ShaderMaterial({
      vertexShader: ornamentVertex,
      fragmentShader: ornamentFragment,
      uniforms: { uTime: time, uAtlas: { value: atlas } },
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    }),
  )
  ornaments.frustumCulled = false
  ornaments.renderOrder = 1
  scene.add(ornaments)

  let pickables: Pickable[] = []
  let wishes: WishItem[] = []
  let pickMode = false
  let highlightedId: string | null = null

  const layoutOrnaments = () => {
    const { copies, used } = assignCopies(wishes, TREE_SLOTS.length)
    const room = MAX_ORNAMENTS - TREE_SLOTS.length
    pickables = wishes.slice(0, room).map((wish, i) => ({
      ...slotPosition(TREE_SLOTS, wish.slotIndex, copies[i]),
      wish,
    }))
    if (pickMode) {
      for (const slot of TREE_SLOTS) {
        pickables.push({ ...slotPosition(TREE_SLOTS, slot.index, used[slot.index]), slot: slot.index })
      }
    }
    pickables.forEach((p, i) => {
      centers.setXYZ(i, p.x, p.y, p.z)
      if (p.wish) {
        const cell = ORNAMENT_OPTIONS.findIndex((o) => o.type === p.wish!.ornamentType)
        const lit = p.wish.id === highlightedId
        ornamentData.setXYZW(i, Math.max(0, cell), lit ? 7 : 5.4, lit ? 2.6 : p.wish.isVip ? 1.4 : 0.6, i * 1.7)
      } else {
        ornamentData.setXYZW(i, MARKER_CELL, 3.6, 1.4, i)
      }
    })
    centers.needsUpdate = true
    ornamentData.needsUpdate = true
    ornamentGeometry.instanceCount = pickables.length
  }

  // ---------- Railway ----------
  const track = new CatmullRomCurve3(TRACK_POINTS.map(([x, z]) => new Vector3(x, 0, z)), true)
  track.arcLengthDivisions = 400
  const trackLength = track.getLength()
  const railMaterial = new MeshLambertMaterial({ color: '#8d93a3' })
  const p1 = new Vector3()
  const p2 = new Vector3()
  for (const side of [-1.15, 1.15]) {
    const offsetPoints = Array.from({ length: 90 }, (_, i) => {
      track.getPointAt(i / 90, p1)
      track.getTangentAt(i / 90, p2)
      return new Vector3(p1.x - p2.z * side, 0.09, p1.z + p2.x * side)
    })
    scene.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(offsetPoints, true), 260, 0.08, 4, true), railMaterial))
  }
  const tieCount = Math.floor(trackLength / 1.5)
  const ties = new InstancedMesh(
    new CylinderGeometry(0.16, 0.16, 3.1, 4).rotateX(Math.PI / 2),
    new MeshLambertMaterial({ color: '#4c382c' }),
    tieCount,
  )
  dummy.scale.setScalar(1)
  for (let i = 0; i < tieCount; i++) {
    track.getPointAt(i / tieCount, dummy.position)
    track.getTangentAt(i / tieCount, p2)
    dummy.rotation.set(0, Math.atan2(-p2.z, p2.x), 0)
    dummy.updateMatrix()
    ties.setMatrixAt(i, dummy.matrix)
  }
  scene.add(ties)

  const trainMaterial = new MeshLambertMaterial({ vertexColors: true })
  const carriage = carriageGeometry()
  const cars = [locomotiveGeometry(), carriage, carriage, carriage].map((g) => new Mesh(g, trainMaterial))
  scene.add(...cars)
  let travelled = trackLength * 0.62

  const moveTrain = () => {
    cars.forEach((car, i) => {
      const at = travelled - i * CAR_GAP
      const wrap = (d: number) => (((d % trackLength) + trackLength) % trackLength) / trackLength
      track.getPointAt(wrap(at + 2.4), p1)
      track.getPointAt(wrap(at - 2.4), p2)
      car.position.addVectors(p1, p2).multiplyScalar(0.5)
      car.rotation.y = Math.atan2(-(p1.z - p2.z), p1.x - p2.x)
    })
  }

  /** Ring buffer of particles: emitting overwrites the oldest one, so nothing is ever allocated. */
  const createPuffs = (count: number, color: Vector4, shape: Vector4, additive = false) => {
    const positions = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage)
    const births = new BufferAttribute(new Float32Array(count).fill(-99), 1).setUsage(DynamicDrawUsage)
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', positions)
    geometry.setAttribute('birth', births)
    const points = new Points(
      geometry,
      new ShaderMaterial({
        vertexShader: puffVertex,
        fragmentShader: puffFragment,
        uniforms: { uTime: time, uScale: scale, uColor: { value: color }, uShape: { value: shape } },
        blending: additive ? AdditiveBlending : NormalBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    points.frustumCulled = false
    scene.add(points)
    let index = 0
    return (x: number, y: number, z: number) => {
      positions.setXYZ(index, x, y, z)
      births.setX(index, time.value)
      positions.needsUpdate = births.needsUpdate = true
      index = (index + 1) % count
    }
  }
  const emitSmoke = createPuffs(26, new Vector4(0.8, 0.82, 0.88, 0.34), new Vector4(3.6, 4.5, 0.7, 3.3))
  let lastPuff = 0

  // ---------- Santa ----------
  const sleigh = new Mesh(sleighGeometry(), trainMaterial)
  const reindeer = [0, 1, 2, 3].map(
    (i) => new Mesh(reindeerGeometry(i === 0 ? '#ff3b2f' : '#2a1a14', i === 0 ? 8 : 1), trainMaterial),
  )
  const santa = new Group()
  santa.add(sleigh, ...reindeer)
  santa.rotation.order = 'YZX'
  santa.scale.setScalar(1.15)
  scene.add(santa)
  const emitSparkle = createPuffs(48, new Vector4(1, 0.72, 0.3, 0.9), new Vector4(2.2, -2.4, 0.75, 0.1), true)

  const moveSanta = () => {
    const t = time.value
    const a = t * 0.2
    santa.position.set(Math.sin(a) * 27, 27 + Math.sin(a * 1.7) * 6, Math.cos(a) * 27)
    // Nose follows the climb, body banks into the turn
    santa.rotation.set(-0.16, a, Math.atan2(Math.cos(a * 1.7) * 6 * 1.7, 27) * 0.8)
    reindeer.forEach((deer, i) => {
      const stride = t * 7 + i * 1.9
      deer.position.set(i < 2 ? 9.4 : 6.2, 0.35 + Math.sin(stride) * 0.22, i % 2 ? 0.85 : -0.85)
      deer.rotation.z = Math.cos(stride) * 0.12
    })
  }

  // ---------- Snowball fight ----------
  const COATS = ['#d8343c', '#f2a93b', '#8f4fc4', '#2f86d6', '#2fa673', '#ee6fa0']
  const childParts = childGeometries()
  const childMesh = (geometry: BufferGeometry, count: number) => {
    const mesh = new InstancedMesh(geometry, trainMaterial, count)
    mesh.frustumCulled = false // moves every frame, so a cached bounding sphere would go stale
    scene.add(mesh)
    return mesh
  }
  const childBodies = childMesh(childParts.body, COATS.length)
  const childCoats = childMesh(childParts.coat, COATS.length)
  const childArms = childMesh(childParts.arm, COATS.length * 2)
  const snowballs = new InstancedMesh(
    new SphereGeometry(0.24, 8, 6),
    new MeshBasicMaterial({ color: '#f4f8ff' }),
    COATS.length,
  )
  snowballs.frustumCulled = false
  scene.add(snowballs)
  COATS.forEach((hex, i) => {
    childCoats.setColorAt(i, tint.set(hex))
    childArms.setColorAt(i * 2, tint)
    childArms.setColorAt(i * 2 + 1, tint)
  })
  const emitSnowBurst = createPuffs(42, new Vector4(0.95, 0.97, 1, 0.8), new Vector4(0.7, 0.5, 0.3, 1.2))

  const CHILD_SCALE = 1.45
  const children = COATS.map((_, i) => {
    const side = i < 3 ? -1 : 1
    return {
      homeX: side * (6.5 + (i % 3) * 1.4),
      homeZ: 17.5 + (i % 3) * 4,
      x: 0,
      z: 0,
      hop: 0,
      hitAt: -9,
      period: 2.9 + i * 0.37,
      cycle: 0,
      landed: true,
      fromX: 0,
      fromZ: 0,
      target: 0,
      side,
    }
  })
  const shoulder = new Object3D()
  const RELEASE = 0.4 // share of the cycle spent scooping and winding up
  const FLIGHT = 0.75 // seconds in the air

  const moveChildren = () => {
    const t = time.value
    children.forEach((c, i) => {
      c.x = c.homeX + Math.sin(t * 0.6 + i * 2.1) * 1.3
      c.z = c.homeZ + Math.cos(t * 0.47 + i * 1.3) * 1.2
      const sinceHit = t - c.hitAt
      c.hop = Math.abs(Math.sin(t * 4.2 + i)) * 0.12 + (sinceHit < 0.5 ? Math.sin((sinceHit / 0.5) * Math.PI) * 0.6 : 0)
    })
    children.forEach((c, i) => {
      const phase = t / c.period + i * 0.31
      const cycle = Math.floor(phase)
      const p = phase - cycle
      const foe = children[c.target]
      const facing = Math.atan2(-(foe.z - c.z), foe.x - c.x)
      dummy.position.set(c.x, c.hop, c.z)
      dummy.rotation.set(0, facing, 0)
      dummy.scale.setScalar(CHILD_SCALE)
      dummy.updateMatrix()
      childBodies.setMatrixAt(i, dummy.matrix)
      childCoats.setMatrixAt(i, dummy.matrix)

      // Throwing arm swings back, then whips over the top; the other one just balances
      const swing = p < RELEASE ? -2.6 * smooth(p / RELEASE) : -2.6 + 4 * smooth(Math.min(1, (p - RELEASE) / 0.1)) - 1.4 * smooth(Math.max(0, (p - 0.62) / 0.38))
      for (const arm of [0, 1]) {
        shoulder.position.set(0, 1.32, arm ? -0.36 : 0.36)
        shoulder.rotation.set(arm ? 0.35 : -0.25, 0, arm ? Math.sin(t * 3 + i) * 0.3 : swing)
        shoulder.updateMatrix()
        shoulder.matrix.premultiply(dummy.matrix)
        childArms.setMatrixAt(i * 2 + arm, shoulder.matrix)
      }

      if (p >= RELEASE && c.cycle !== cycle) {
        c.cycle = cycle
        c.landed = false
        c.fromX = c.x
        c.fromZ = c.z
        c.target = (c.side < 0 ? 3 : 0) + ((cycle + i) % 3)
      }
      const air = ((p - RELEASE) * c.period) / FLIGHT
      const flying = !c.landed && air >= 0
      dummy.scale.setScalar(flying && air < 1 ? 1.3 : 0)
      if (flying) {
        const goal = children[c.target]
        const f = Math.min(1, air)
        dummy.position.set(
          c.fromX + (goal.x - c.fromX) * f,
          2.9 + (1.9 - 2.9) * f + Math.sin(f * Math.PI) * 2.2,
          c.fromZ + (goal.z - c.fromZ) * f,
        )
        if (air >= 1) {
          c.landed = true
          goal.hitAt = t
          for (let n = 0; n < 6; n++) {
            emitSnowBurst(goal.x + (Math.random() - 0.5) * 1.2, 1.7 + Math.random() * 1.1, goal.z + (Math.random() - 0.5) * 1.2)
          }
        }
      }
      dummy.updateMatrix()
      snowballs.setMatrixAt(i, dummy.matrix)
    })
    for (const mesh of [childBodies, childCoats, childArms, snowballs]) mesh.instanceMatrix.needsUpdate = true
  }

  // ---------- Plaza dressing ----------
  const instanced = (
    geometry: BufferGeometry,
    material: Material,
    count: number,
    place: (i: number) => void,
    colors?: string[],
  ) => {
    const mesh = new InstancedMesh(geometry, material, count)
    for (let i = 0; i < count; i++) {
      place(i)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      if (colors) mesh.setColorAt(i, tint.set(colors[i % colors.length]))
    }
    scene.add(mesh)
    return mesh
  }

  instanced(
    giftGeometry(),
    trainMaterial,
    30,
    (i) => {
      const a = -1.35 + (i / 29) * 2.7 // front arc only: the track runs behind the trunk
      const s = 1.3 + Math.random() * 1.3
      const r = 4.5 + (i % 3) * 2.6 + Math.random()
      dummy.position.set(Math.sin(a) * r, 0, Math.max(0.6, Math.cos(a) * r))
      dummy.rotation.set(0, Math.random() * 3, 0)
      dummy.scale.set(s, s * (0.7 + Math.random() * 0.5), s)
    },
    ['#c3272f', '#1f7a5a', '#e9e2d4', '#7a3aa8', '#d4952a', '#2a5fb0'],
  )

  // Everything outdoorsy sits beyond the orbit camera, so it can never block the tree
  const village = [
    instanced(pineGeometry(), trainMaterial, isSmall ? 70 : 120, (i) => {
      const a = i * 2.39996
      const r = 104 + Math.random() * 38
      const h = 11 + Math.random() * 11
      dummy.position.set(Math.sin(a) * r, -0.6, Math.cos(a) * r)
      dummy.rotation.set(0, a, 0)
      dummy.scale.setScalar(h)
    }),
    instanced(cabinGeometry(), trainMaterial, 9, (i) => {
      const a = (i / 9) * Math.PI * 2 + 0.35
      dummy.position.set(Math.sin(a) * 100, 0, Math.cos(a) * 100)
      dummy.rotation.set(0, a + Math.PI, 0)
      dummy.scale.setScalar(1.25)
    }),
  ]

  const snowCount = isSmall ? 420 : 800
  const snowGeometry = new BufferGeometry()
  snowGeometry.setAttribute(
    'position',
    new BufferAttribute(
      Float32Array.from({ length: snowCount * 3 }, (_, i) =>
        i % 3 === 1 ? Math.random() * 62 : (Math.random() - 0.5) * 130,
      ),
      3,
    ),
  )
  snowGeometry.setAttribute(
    'phase',
    new BufferAttribute(Float32Array.from({ length: snowCount }, () => Math.random() * 6.28), 1),
  )
  const snowGold = { value: 0 }
  const snow = new Points(
    snowGeometry,
    new ShaderMaterial({
      vertexShader: snowVertex,
      fragmentShader: snowFragment,
      uniforms: { uTime: time, uScale: scale, uGold: snowGold },
      transparent: true,
      depthWrite: false,
    }),
  )
  snow.frustumCulled = false
  snow.renderOrder = 2
  scene.add(snow)

  // ---------- Orbit camera ----------
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.07
  controls.rotateSpeed = 0.6
  controls.minDistance = 20
  controls.autoRotateSpeed = 0.35
  controls.autoRotate = !reducedMotion
  controls.target.set(0, HOME_Y, 0)
  let homeDistance = 80
  let touched = false
  let lastZoom = 0
  let idleTimer = 0
  let flight: { angle: number; y: number; distance: number } | null = null

  const orbitOffset = new Vector3()
  const setOrbitDistance = (d: number) => {
    orbitOffset.subVectors(camera.position, controls.target).setLength(clamp(d, controls.minDistance, controls.maxDistance))
    camera.position.addVectors(controls.target, orbitOffset)
  }

  const goHome = () => {
    touched = false
    flight = null
    controls.target.set(0, HOME_Y, 0)
    camera.position.set(0, HOME_Y - homeDistance * 0.1, homeDistance)
  }

  controls.addEventListener('start', () => {
    touched = true
    flight = null
    controls.autoRotate = false
    window.clearTimeout(idleTimer)
  })
  const resumeDrift = () => {
    window.clearTimeout(idleTimer)
    if (reducedMotion) return
    idleTimer = window.setTimeout(() => {
      controls.autoRotate = !pickMode
    }, 9000)
  }
  controls.addEventListener('end', resumeDrift)

  const updateOrbit = (dt: number) => {
    if (flight) {
      const k = 1 - Math.exp(-dt * 2.6)
      orbitOffset.subVectors(camera.position, controls.target)
      const angle = Math.atan2(orbitOffset.x, orbitOffset.z)
      const delta = wrapAngle(flight.angle - angle)
      const flat = Math.hypot(orbitOffset.x, orbitOffset.z)
      const nextFlat = flat + (flight.distance - flat) * k
      controls.target.y += (flight.y - controls.target.y) * k
      camera.position.set(
        Math.sin(angle + delta * k) * nextFlat,
        controls.target.y + orbitOffset.y * (1 - k * 0.6),
        Math.cos(angle + delta * k) * nextFlat,
      )
      if (Math.abs(delta) < 0.01 && Math.abs(flight.distance - flat) < 0.3) flight = null
    }
    // Panning only slides up and down the trunk, so the tree can never be lost off-screen
    controls.target.set(0, clamp(controls.target.y, 6, 50), 0)
    const distance = camera.position.distanceTo(controls.target)
    controls.maxPolarAngle = Math.acos(clamp((3 - controls.target.y) / distance, -1, 1))
    controls.update(dt)
    const zoom = Math.round((homeDistance / camera.position.distanceTo(controls.target)) * 100) / 100
    if (zoom !== lastZoom) {
      lastZoom = zoom
      callbacks.onZoom(zoom)
    }
  }

  // ---------- Riding ----------
  let riding = false
  let rideYaw = 0
  let ridePitch = 0
  let lookYaw = 0
  let lookPitch = 0
  let lastLook = 0
  const savedView = { position: new Vector3(), targetY: HOME_Y }
  const seat = new Vector3()

  const updateRide = (dt: number, snap = false) => {
    const car = cars[RIDE_CAR]
    const sway = reducedMotion ? 0 : 1
    car.updateMatrixWorld()
    seat.set(0, 2.5 + Math.sin(time.value * 5.2) * 0.008 * sway, -1.05).applyMatrix4(car.matrixWorld)
    camera.position.copy(seat)

    // Gaze follows the tree out of the window, within a comfortable turn of the head
    const distance = Math.hypot(seat.x, seat.z)
    const facingWindow = car.rotation.y + Math.PI
    const reach = clamp((distance - 5) / 26, 0.2, 1) * 0.95
    const yaw = facingWindow + clamp(wrapAngle(Math.atan2(seat.x, seat.z) - facingWindow), -reach, reach)
    const pitch = clamp(Math.atan2(24 - seat.y, distance), 0, 0.52)
    const k = snap ? 1 : 1 - Math.exp(-dt * 1.8)
    rideYaw += wrapAngle(yaw - rideYaw) * k
    ridePitch += (pitch - ridePitch) * k
    if (!drag && performance.now() - lastLook > 7000) {
      const ease = Math.exp(-dt * 0.8)
      lookYaw *= ease
      lookPitch *= ease
    }
    camera.rotation.set(
      clamp(ridePitch + lookPitch, -1.2, 1.4),
      rideYaw + lookYaw,
      Math.sin(time.value * 1.1) * 0.004 * sway,
      'YXZ',
    )
  }

  const applyLens = () => {
    const portrait = camera.aspect < 0.8
    camera.fov = riding ? (portrait ? 98 : 86) : 45
    camera.near = riding ? 0.12 : 1
    camera.updateProjectionMatrix()
    scale.value = (renderer.domElement.height / 2) * camera.projectionMatrix.elements[5]
  }

  // ---------- Input ----------
  let drag: { id: number; x: number; y: number; startX: number; startY: number; at: number; moved: boolean } | null = null
  const projected = new Vector3()

  const screenDistance = (x: number, y: number, z: number, px: number, py: number) => {
    projected.set(x, y, z).project(camera)
    if (projected.z > 1) return Infinity
    const rect = canvas.getBoundingClientRect()
    return Math.hypot(
      ((projected.x + 1) / 2) * rect.width + rect.left - px,
      ((1 - projected.y) / 2) * rect.height + rect.top - py,
    )
  }

  /** Nearest ornament within a finger's width; the far side of the tree does not count. */
  const pickAt = (px: number, py: number): Pickable | null => {
    let best: Pickable | null = null
    let bestDistance = Infinity
    for (const p of pickables) {
      if (pickMode && p.slot === undefined) continue
      const dx = camera.position.x - p.x
      const dz = camera.position.z - p.z
      if (Math.sin(p.angle) * dx + Math.cos(p.angle) * dz < 0) continue
      const reach = clamp((scale.value / pixelRatio) * 1.5 / Math.hypot(dx, camera.position.y - p.y, dz), 24, 90)
      const d = screenDistance(p.x, p.y, p.z, px, py)
      if (d < reach && d < bestDistance) {
        best = p
        bestDistance = d
      }
    }
    return best
  }

  const isTrainAt = (px: number, py: number) => {
    if (riding) return false
    return cars.some((car) => {
      // Behind the trunk or gifts the boughs still leave the train in plain sight
      const reach = clamp((scale.value / pixelRatio) * 3 / camera.position.distanceTo(car.position), 24, 120)
      return screenDistance(car.position.x, 2.2, car.position.z, px, py) < reach
    })
  }

  const onPointerDown = (e: PointerEvent) => {
    if (drag) {
      drag.moved = true // second finger: a pinch, never a tap
      return
    }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, at: performance.now(), moved: false }
    if (riding) canvas.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent) => {
    if (!drag) {
      if (e.pointerType !== 'mouse') return
      const hit = pickAt(e.clientX, e.clientY)
      canvas.style.cursor = hit || isTrainAt(e.clientX, e.clientY) ? 'pointer' : 'grab'
      canvas.title = hit?.wish ? (hit.wish.isSecretSanta ? '🕵️ ซานต้าปริศนา' : hit.wish.author) : ''
      return
    }
    if (e.pointerId !== drag.id) return
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8) drag.moved = true
    if (riding && drag.moved) {
      lookYaw += (e.clientX - drag.x) * 0.0042
      lookPitch = clamp(lookPitch + (e.clientY - drag.y) * 0.0042, -1.3, 1.1)
      lastLook = performance.now()
    }
    drag.x = e.clientX
    drag.y = e.clientY
  }
  const onPointerUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const tap = !drag.moved && performance.now() - drag.at < 600 && e.type === 'pointerup'
    drag = null
    if (!tap) return
    const hit = pickAt(e.clientX, e.clientY)
    if (hit?.wish) callbacks.onWish(hit.wish)
    else if (hit?.slot !== undefined) callbacks.onSlot(hit.slot)
    else if (pickMode) return
    else if (screenDistance(0, STAR_Y, 0, e.clientX, e.clientY) < 34) callbacks.onStar()
    else if (isTrainAt(e.clientX, e.clientY)) callbacks.onTrain()
  }
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerUp)

  // ---------- Loop ----------
  let paused = false
  let frame = 0
  let last = performance.now()
  let slowMs = 0
  let samples = 0

  const draw = () => renderer.render(scene, camera)

  const resize = () => {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(w, h)
    camera.aspect = w / h
    const halfFov = Math.tan((45 / 2) * (Math.PI / 180))
    homeDistance = clamp(Math.max((camera.aspect > 1 ? 68 : 76) / 2 / halfFov, 36 / 2 / (halfFov * camera.aspect)), 60, 100)
    controls.maxDistance = Math.min(104, homeDistance * 1.25)
    if (!touched && !riding && !flight) goHome()
    applyLens()
    draw()
  }

  /** Trade resolution for smoothness when a device cannot keep up. One way only, so it never oscillates. */
  const watchFrameRate = (ms: number) => {
    if (ms > 250) return
    slowMs += ms
    if (++samples < 50) return
    const average = slowMs / samples
    slowMs = samples = 0
    if (average > 22 && pixelRatio > 0.7) {
      pixelRatio = Math.max(0.7, pixelRatio * 0.82)
      resize()
    }
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const elapsed = now - last
    if (elapsed < FRAME_MS) return
    last = now
    if (paused) return
    watchFrameRate(elapsed)
    const dt = Math.min(elapsed / 1000, 0.06)
    time.value += dt
    travelled = (travelled + dt * TRAIN_SPEED) % trackLength
    moveTrain()
    star.rotation.y = time.value * 0.5
    moveSanta()
    moveChildren()
    if (time.value - lastPuff > 0.15) {
      lastPuff = time.value
      projected.set(2.4, 4.6, 0).applyMatrix4(cars[0].matrixWorld)
      emitSmoke(projected.x, projected.y, projected.z)
      for (const side of [-0.85, 0.85]) {
        projected.set(-2.3 - Math.random(), 0.2 + Math.random(), side).applyMatrix4(santa.matrixWorld)
        emitSparkle(projected.x, projected.y, projected.z)
      }
    }
    if (riding) updateRide(dt)
    else updateOrbit(dt)
    draw()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(container)
  moveTrain()
  moveSanta()
  moveChildren()
  resize()
  frame = requestAnimationFrame(tick)

  const loader = new TextureLoader()
  let backdropUrl = ''

  return {
    setWishes(next: WishItem[], isLocked: boolean) {
      wishes = next
      if (locked !== isLocked) {
        locked = isLocked
        drawAtlas()
      }
      layoutOrnaments()
    },
    setPickMode(on: boolean) {
      pickMode = on
      if (on) controls.autoRotate = false
      else resumeDrift()
      layoutOrnaments()
    },
    setHighlight(id: string | null) {
      highlightedId = id
      layoutOrnaments()
      const target = id && !riding ? pickables.find((p) => p.wish?.id === id) : null
      if (!target) return
      touched = true
      controls.autoRotate = false
      flight = { angle: target.angle, y: target.y, distance: 44 }
      resumeDrift()
    },
    setTheme(theme: TreeThemeId) {
      drawBough(boughCanvas, theme)
      boughTexture.needsUpdate = true
      coreMaterial.color.set(theme === 'snowy-frost' ? '#17323b' : '#081510')
      const palette = TREE_THEMES[theme].lightColors
      const colors = lightsGeometry.attributes.color as BufferAttribute
      for (let i = 0; i < lightCount; i++) {
        tint.set(palette[i % palette.length])
        // Pull the pastel UI palette towards a real warm (or icy) bulb
        if (theme === 'snowy-frost') tint.lerp(new Color('#6fc4ff'), 0.4)
        else tint.lerp(new Color('#ff8a1f'), 0.42)
        colors.setXYZ(i, tint.r, tint.g, tint.b)
      }
      colors.needsUpdate = true
    },
    setBackdrop(url: string, outdoors: boolean) {
      village.forEach((mesh) => (mesh.visible = outdoors))
      ground.scale.setScalar(outdoors ? 1 : 0.62)
      backdropUrl = url
      loader.load(url, (texture) => {
        if (disposed || backdropUrl !== url) return texture.dispose()
        texture.colorSpace = SRGBColorSpace
        texture.wrapS = MirroredRepeatWrapping
        texture.generateMipmaps = false
        texture.minFilter = LinearFilter
        const image = texture.image as HTMLImageElement
        skyMaterial.uniforms.uMap.value.dispose()
        skyMaterial.uniforms.uMap.value = texture
        skyMaterial.uniforms.uSpan.value = Math.min(1.9, (Math.PI / 2) * (image.height / image.width))
        if (paused) draw()
      })
    },
    setSnow(style: SnowStyle) {
      snow.visible = style !== 'off'
      snowGold.value = style === 'gold' ? 1 : 0
    },
    setPaused(on: boolean) {
      paused = on
      slowMs = samples = 0
    },
    setRiding(on: boolean) {
      if (on === riding) return
      riding = on
      controls.enabled = !on
      drag = null
      if (on) {
        savedView.position.copy(camera.position)
        savedView.targetY = controls.target.y
        flight = null
        lookYaw = lookPitch = 0
        applyLens()
        updateRide(0, true)
      } else {
        camera.rotation.order = 'XYZ'
        camera.position.copy(savedView.position)
        controls.target.set(0, savedView.targetY, 0)
        applyLens()
        resumeDrift()
      }
    },
    zoomBy(factor: number) {
      touched = true
      flight = null
      setOrbitDistance(camera.position.distanceTo(controls.target) / factor)
    },
    resetView: goHome,
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      window.clearTimeout(idleTimer)
      observer.disconnect()
      controls.dispose()
      scene.traverse((o) => {
        if (!(o instanceof Mesh || o instanceof Points)) return
        o.geometry.dispose()
        ;(o.material as Material).dispose()
        if (o instanceof InstancedMesh) o.dispose()
      })
      for (const t of [boughTexture, atlas, skyMaterial.uniforms.uMap.value, ground.material.map]) t?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

export type TreeScene = ReturnType<typeof createTreeScene>
