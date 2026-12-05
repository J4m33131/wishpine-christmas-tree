import {
  ORNAMENT_OPTIONS,
  SCENE_BACKGROUNDS,
  type SceneId,
  TREE_SLOTS,
  TREE_THEMES,
  type TreeThemeId,
  type WishItem,
} from '../types/christmas'

export type StoryCardTemplate = 'editorial' | 'postcard' | 'midnight'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

async function ensureFontsLoaded() {
  try {
    await Promise.all([
      document.fonts.load('400 26px Prompt'),
      document.fonts.load('500 26px Prompt'),
      document.fonts.load('600 34px Prompt'),
      document.fonts.load('700 48px Prompt'),
      document.fonts.load('400 26px Mali'),
      document.fonts.load('500 40px Mali'),
      document.fonts.load('600 24px Fraunces'),
      document.fonts.load('700 88px Fraunces'),
      document.fonts.ready,
    ])
  } catch {
    // fallback silently
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string,
) {
  ctx.save()
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4
    const r = i % 2 === 0 ? outerR : innerR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

function drawBokehOrbs(ctx: CanvasRenderingContext2D, w: number, h: number, goldTint: boolean) {
  const orbs = [
    { x: 140, y: 240, r: 90, a: 0.14 },
    { x: 940, y: 310, r: 120, a: 0.12 },
    { x: 180, y: 1180, r: 140, a: 0.11 },
    { x: 920, y: 1320, r: 110, a: 0.13 },
    { x: 540, y: 180, r: 160, a: 0.09 },
    { x: 860, y: 780, r: 75, a: 0.14 },
    { x: 210, y: 690, r: 65, a: 0.12 },
  ]
  for (const o of orbs) {
    const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r)
    const c = goldTint ? `rgba(255, 214, 112, ${o.a})` : `rgba(255, 236, 190, ${o.a})`
    g.addColorStop(0, c)
    g.addColorStop(0.55, goldTint ? `rgba(251, 191, 36, ${o.a * 0.35})` : `rgba(255, 240, 210, ${o.a * 0.3})`)
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2)
    ctx.fill()
  }

  for (let i = 0; i < 42; i++) {
    const sx = (i * 239 + 67) % w
    const sy = (i * 419 + 113) % h
    const sr = 1.6 + (i % 3) * 1.1
    ctx.beginPath()
    ctx.arc(sx, sy, sr, 0, Math.PI * 2)
    ctx.fillStyle =
      goldTint && i % 2 === 0
        ? 'rgba(254, 240, 138, 0.65)'
        : 'rgba(255, 250, 240, 0.45)'
    ctx.fill()
  }
}

function drawGoldHairlineOrnament(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfWidth: number,
  color: string,
) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cx - halfWidth, y)
  ctx.lineTo(cx - 22, y)
  ctx.moveTo(cx + 22, y)
  ctx.lineTo(cx + halfWidth, y)
  ctx.stroke()
  drawFourPointStar(ctx, cx, y, 10, 3, color)
  ctx.restore()
}

function drawEditorialBorder(ctx: CanvasRenderingContext2D, w: number, h: number, isGold: boolean) {
  ctx.save()
  const grad = ctx.createLinearGradient(0, 0, w, h)
  if (isGold) {
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.9)')
    grad.addColorStop(0.35, 'rgba(245, 158, 11, 0.65)')
    grad.addColorStop(0.65, 'rgba(255, 251, 235, 0.85)')
    grad.addColorStop(1, 'rgba(217, 119, 6, 0.75)')
  } else {
    grad.addColorStop(0, 'rgba(255, 248, 235, 0.36)')
    grad.addColorStop(0.5, 'rgba(253, 224, 71, 0.22)')
    grad.addColorStop(1, 'rgba(255, 248, 235, 0.34)')
  }
  ctx.strokeStyle = grad
  ctx.lineWidth = isGold ? 4 : 2
  drawRoundedRect(ctx, 40, 40, w - 80, h - 80, 38)
  ctx.stroke()

  if (isGold) {
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.32)'
    ctx.lineWidth = 1.5
    drawRoundedRect(ctx, 54, 54, w - 108, h - 108, 30)
    ctx.stroke()
    drawFourPointStar(ctx, 92, 92, 13, 3.8, '#FDE68A')
    drawFourPointStar(ctx, w - 92, 92, 13, 3.8, '#FDE68A')
    drawFourPointStar(ctx, 92, h - 92, 13, 3.8, '#FDE68A')
    drawFourPointStar(ctx, w - 92, h - 92, 13, 3.8, '#FDE68A')
  }
  ctx.restore()
}

function segmentThaiWords(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('th', { granularity: 'word' })
    return Array.from(segmenter.segment(text), (s) => s.segment)
  }
  return Array.from(text)
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = text.trim()
  const lines: string[] = []
  const paragraphs = clean.split('\n')

  for (const para of paragraphs) {
    if (lines.length >= maxLines) break
    const rawTokens = segmentThaiWords(para)
    // Split any single overly-long unbroken word (like a URL) by char so it never overflows
    const tokens: string[] = []
    for (const tok of rawTokens) {
      if (ctx.measureText(tok).width > maxWidth) {
        tokens.push(...Array.from(tok))
      } else {
        tokens.push(tok)
      }
    }

    let current = ''
    for (const token of tokens) {
      const test = current + token
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current.trimEnd())
        current = token.trimStart()
        if (lines.length >= maxLines) break
      } else {
        current = test
      }
    }
    if (current.trim() && lines.length < maxLines) {
      lines.push(current.trimEnd())
    }
  }

  if (
    lines.length === maxLines &&
    clean.replace(/\s+/g, '').length > lines.join('').replace(/\s+/g, '').length + 1
  ) {
    const chars = Array.from(lines[maxLines - 1])
    lines[maxLines - 1] = `${chars.slice(0, Math.max(1, chars.length - 1)).join('')}…`
  }
  return lines
}

/**
 * Cross-browser cover draw into an arbitrary rectangle (dx, dy, dw, dh).
 * Uses safe offscreen downscale-upscale blur instead of `ctx.filter` so iOS Safari,
 * Instagram, and LINE in-app browsers NEVER glitch or clip edges!
 */
async function drawBackgroundInRect(
  ctx: CanvasRenderingContext2D,
  src: string,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  softBlurLevel: 0 | 1 | 2 = 0,
) {
  try {
    const bg = await loadImage(src)
    const scale = Math.max(dw / bg.width, dh / bg.height) * 1.04
    const bw = bg.width * scale
    const bh = bg.height * scale
    const ox = dx + (dw - bw) / 2
    const oy = dy + (dh - bh) / 2

    ctx.save()
    ctx.beginPath()
    ctx.rect(dx, dy, dw, dh)
    ctx.clip()

    if (softBlurLevel === 0) {
      ctx.drawImage(bg, ox, oy, bw, bh)
    } else {
      // Smooth 100% iOS-safe soft blur via offscreen downsampling
      const factor = softBlurLevel === 2 ? 14 : 6
      const sw = Math.max(24, Math.round(dw / factor))
      const sh = Math.max(24, Math.round(dh / factor))
      const off = document.createElement('canvas')
      off.width = sw
      off.height = sh
      const octx = off.getContext('2d')!
      octx.imageSmoothingEnabled = true
      octx.imageSmoothingQuality = 'high'
      octx.drawImage(bg, (ox - dx) / factor, (oy - dy) / factor, bw / factor, bh / factor)

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(off, dx, dy, dw, dh)
    }
    ctx.restore()
  } catch {
    ctx.fillStyle = '#0b101b'
    ctx.fillRect(dx, dy, dw, dh)
  }
}

export async function renderTreeInviteStoryCard(params: {
  title: string
  subtitle: string
  wishes: WishItem[]
  themeId: TreeThemeId
  sceneId: SceneId
  customBgUrl?: string | null
  template: StoryCardTemplate
}): Promise<string> {
  await ensureFontsLoaded()
  const W = 1080
  const H = 1920
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  const scene = SCENE_BACKGROUNDS[params.sceneId]
  const bgSrc = params.customBgUrl || scene.imageSrc
  const theme = TREE_THEMES[params.themeId]
  const isGoldFrame = params.template === 'midnight'

  // 1. Background
  if (params.template === 'midnight') {
    await drawBackgroundInRect(ctx, bgSrc, 0, 0, W, H, 2)
    const dark = ctx.createLinearGradient(0, 0, 0, H)
    dark.addColorStop(0, 'rgba(9, 7, 18, 0.86)')
    dark.addColorStop(0.5, 'rgba(14, 10, 24, 0.66)')
    dark.addColorStop(1, 'rgba(8, 6, 14, 0.92)')
    ctx.fillStyle = dark
    ctx.fillRect(0, 0, W, H)
  } else if (params.template === 'postcard') {
    await drawBackgroundInRect(ctx, bgSrc, 0, 0, W, H, 2)
    ctx.fillStyle = 'rgba(18, 12, 9, 0.56)'
    ctx.fillRect(0, 0, W, H)
  } else {
    await drawBackgroundInRect(ctx, bgSrc, 0, 0, W, H, 0)
    const vig = ctx.createLinearGradient(0, 0, 0, H)
    vig.addColorStop(0, 'rgba(6, 9, 16, 0.76)')
    vig.addColorStop(0.22, 'rgba(6, 9, 16, 0.16)')
    vig.addColorStop(0.7, 'rgba(6, 9, 16, 0.18)')
    vig.addColorStop(1, 'rgba(6, 9, 16, 0.88)')
    ctx.fillStyle = vig
    ctx.fillRect(0, 0, W, H)
  }

  drawBokehOrbs(ctx, W, H, isGoldFrame)

  // POSTCARD TEMPLATE — Non-overlapping disciplined vertical spacing
  if (params.template === 'postcard') {
    const px = 80
    const py = 110
    const pw = W - 160
    const ph = H - 220

    ctx.save()
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
    ctx.shadowBlur = 55
    ctx.shadowOffsetY = 20
    drawRoundedRect(ctx, px, py, pw, ph, 44)
    const paper = ctx.createLinearGradient(px, py, px + pw, py + ph)
    paper.addColorStop(0, '#FCF8EF')
    paper.addColorStop(1, '#F3E9D6')
    ctx.fillStyle = paper
    ctx.fill()
    ctx.restore()

    // Photo window inside postcard (y = 160..1150, height = 990)
    const winX = 128
    const winY = 160
    const winW = W - 256
    const winH = 990

    ctx.save()
    drawRoundedRect(ctx, winX, winY, winW, winH, 32)
    ctx.clip()
    await drawBackgroundInRect(ctx, bgSrc, winX, winY, winW, winH, 0)
    ctx.fillStyle = 'rgba(8, 10, 18, 0.32)'
    ctx.fillRect(winX, winY, winW, winH)

    // Tree framed cleanly inside photo window
    const tH = 930
    const tW = Math.round(tH * (896 / 1200))
    const tX = (W - tW) / 2
    const tY = winY + 34
    try {
      const treeImg = await loadImage(theme.imageSrc)
      ctx.drawImage(treeImg, tX, tY, tW, tH)
    } catch {
      // ignore
    }
    await drawTreeOrnamentsOnCanvas(ctx, params.wishes.slice(0, 26), tX, tY, tW, tH, 36)
    ctx.restore()

    ctx.strokeStyle = 'rgba(180, 136, 65, 0.45)'
    ctx.lineWidth = 2
    drawRoundedRect(ctx, winX, winY, winW, winH, 32)
    ctx.stroke()

    // Postcard typography (y = 1220..1760 — guaranteed ZERO overlap!)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#9A6B2F'
    ctx.font = '600 24px Fraunces, Prompt, serif'
    ctx.fillText('MERRY CHRISTMAS  ·  2026', W / 2, 1226)

    ctx.fillStyle = '#1E1915'
    ctx.font = '700 44px Prompt, sans-serif'
    const titleLines = wrapText(ctx, params.title, W - 270, 2)
    titleLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, 1296 + i * 56)
    })

    const subStart = 1296 + titleLines.length * 56 + 16
    ctx.fillStyle = '#574C41'
    ctx.font = '400 26px Mali, Prompt, sans-serif'
    const subLines = wrapText(ctx, params.subtitle, W - 290, 2)
    subLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, subStart + i * 40)
    })

    // Link Sticker zone safely below subtitle
    const boxY = Math.max(1560, subStart + subLines.length * 40 + 44)
    drawRoundedRect(ctx, 210, boxY, W - 420, 88, 22)
    ctx.fillStyle = 'rgba(180, 136, 65, 0.09)'
    ctx.fill()
    ctx.setLineDash([8, 8])
    ctx.strokeStyle = 'rgba(154, 107, 47, 0.55)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#8C5E22'
    ctx.font = '500 24px Prompt, sans-serif'
    ctx.fillText(`วาง Link Sticker ที่นี่  ·  ${params.wishes.length} ของขวัญ`, W / 2, boxY + 52)

    ctx.fillStyle = 'rgba(87, 76, 65, 0.48)'
    ctx.font = '500 22px Fraunces, Prompt, serif'
    ctx.fillText('WishPine  ·  Christmas Wish Tree', W / 2, py + ph - 44)

    return canvas.toDataURL('image/png')
  }

  // EDITORIAL & MIDNIGHT GOLD TEMPLATES — Strict 3-Band Non-Overlapping Layout!
  // Band 1: Header (y = 85..295)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#FDE68A'
  ctx.font = '600 24px Fraunces, Prompt, serif'
  ctx.fillText('WISHPINE  ·  WINTER 2026', W / 2, 118)
  drawGoldHairlineOrnament(ctx, W / 2, 146, 170, 'rgba(253, 224, 71, 0.72)')

  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 5
  ctx.fillStyle = '#FFFDF7'
  ctx.font = '700 48px Prompt, sans-serif'
  const titleLines = wrapText(ctx, params.title, W - 180, 2)
  titleLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, 216 + i * 60)
  })
  ctx.restore()

  // Band 2: Towering Giant Tree (y = 305..1435 -> full star to snow mound clearly visible!)
  const treeY = titleLines.length > 1 ? 305 : 275
  const treeH = titleLines.length > 1 ? 1130 : 1160
  const treeW = Math.round(treeH * (896 / 1200))
  const treeX = (W - treeW) / 2

  const glow = ctx.createRadialGradient(
    W / 2,
    treeY + treeH * 0.48,
    30,
    W / 2,
    treeY + treeH * 0.48,
    490,
  )
  glow.addColorStop(0, isGoldFrame ? 'rgba(251, 191, 36, 0.34)' : 'rgba(255, 224, 140, 0.24)')
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(0, treeY - 40, W, treeH + 80)

  try {
    const treeImg = await loadImage(theme.imageSrc)
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.65)'
    ctx.shadowBlur = 40
    ctx.drawImage(treeImg, treeX, treeY, treeW, treeH)
    ctx.restore()
  } catch {
    // ignore
  }

  await drawTreeOrnamentsOnCanvas(ctx, params.wishes.slice(0, 32), treeX, treeY, treeW, treeH, 44)

  // Band 3: Frosted Glass Bottom Card (y = 1485..1800 — NEVER overlaps tree snow mound!)
  const cardX = 90
  const cardY = 1488
  const cardW = W - 180
  const cardH = 308

  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 40
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36)
  ctx.fillStyle =
    params.template === 'midnight'
      ? 'rgba(15, 11, 24, 0.8)'
      : 'rgba(10, 12, 20, 0.72)'
  ctx.fill()
  ctx.strokeStyle = isGoldFrame
    ? 'rgba(253, 224, 71, 0.58)'
    : 'rgba(255, 248, 235, 0.26)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()

  // Ornament Count Pill sitting cleanly on top border of glass card
  const pillText = `มีของขวัญบนต้นนี้แล้ว ${params.wishes.length} ชิ้น`
  ctx.font = '600 24px Prompt, sans-serif'
  const pillW = ctx.measureText(pillText).width + 58
  drawRoundedRect(ctx, (W - pillW) / 2, cardY - 24, pillW, 48, 24)
  ctx.fillStyle = isGoldFrame ? '#FACC15' : '#FEF3C7'
  ctx.fill()
  ctx.fillStyle = '#18130E'
  ctx.fillText(pillText, W / 2, cardY + 8)

  // Subtitle invitation
  ctx.fillStyle = 'rgba(255, 250, 240, 0.94)'
  ctx.font = '400 26px Prompt, sans-serif'
  const subLines = wrapText(ctx, params.subtitle, cardW - 96, 2)
  subLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, cardY + 84 + i * 40)
  })

  // Chic Minimalist IG Link Sticker Zone
  const slotX = cardX + 95
  const slotY = cardY + 186
  const slotW = cardW - 190
  const slotH = 82
  drawRoundedRect(ctx, slotX, slotY, slotW, slotH, 22)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)'
  ctx.lineWidth = 1.6
  ctx.setLineDash([8, 8])
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = '#FDE68A'
  ctx.font = '500 24px Prompt, sans-serif'
  ctx.fillText('แตะแปะสติกเกอร์ลิงก์ IG Story ตรงนี้', W / 2, slotY + 49)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)'
  ctx.font = '500 22px Fraunces, Prompt, serif'
  ctx.fillText('WishPine  ·  Christmas Wish Tree', W / 2, 1854)

  drawEditorialBorder(ctx, W, H, isGoldFrame)
  return canvas.toDataURL('image/png')
}

async function drawTreeOrnamentsOnCanvas(
  ctx: CanvasRenderingContext2D,
  wishes: WishItem[],
  treeX: number,
  treeY: number,
  treeW: number,
  treeH: number,
  baseSize: number,
) {
  const cache = new Map<string, HTMLImageElement>()
  for (const w of wishes) {
    const meta = ORNAMENT_OPTIONS.find((o) => o.type === w.ornamentType) ?? ORNAMENT_OPTIONS[0]
    if (!cache.has(meta.imageSrc)) {
      try {
        cache.set(meta.imageSrc, await loadImage(meta.imageSrc))
      } catch {
        continue
      }
    }
    const img = cache.get(meta.imageSrc)
    if (!img) continue
    const slot = TREE_SLOTS[w.slotIndex % TREE_SLOTS.length]
    const ox = treeX + (slot.x / 100) * treeW
    const oy = treeY + (slot.y / 100) * treeH
    const os = Math.round((w.isVip ? baseSize * 1.15 : baseSize) * slot.scale)
    ctx.save()
    if (w.isVip) {
      ctx.shadowColor = 'rgba(251, 191, 36, 0.95)'
      ctx.shadowBlur = 18
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)'
      ctx.shadowBlur = 10
      ctx.shadowOffsetY = 4
    }
    ctx.drawImage(img, ox - os / 2, oy - os / 2, os, os)
    ctx.restore()
  }
}

export async function renderWishStoryCard(params: {
  wish: WishItem
  treeName: string
  sceneId: SceneId
  customBgUrl?: string | null
  template: StoryCardTemplate
}): Promise<string> {
  await ensureFontsLoaded()
  const W = 1080
  const H = 1920
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  const scene = SCENE_BACKGROUNDS[params.sceneId]
  const bgSrc = params.customBgUrl || scene.imageSrc
  const meta =
    ORNAMENT_OPTIONS.find((o) => o.type === params.wish.ornamentType) ?? ORNAMENT_OPTIONS[0]
  const isGold = Boolean(params.wish.isVip) || params.template === 'midnight'
  const isLightPaper = params.template === 'postcard'

  // Soft iOS-safe blurred background
  await drawBackgroundInRect(ctx, bgSrc, 0, 0, W, H, 2)
  ctx.fillStyle =
    params.template === 'midnight'
      ? 'rgba(10, 7, 18, 0.78)'
      : 'rgba(10, 9, 14, 0.56)'
  ctx.fillRect(0, 0, W, H)
  drawBokehOrbs(ctx, W, H, isGold)

  // Main Editorial Wish Card (y = 220..1620, height = 1400)
  const cardX = 88
  const cardY = 220
  const cardW = W - 176
  const cardH = 1400

  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)'
  ctx.shadowBlur = 55
  ctx.shadowOffsetY = 20
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48)
  if (isLightPaper) {
    const paper = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH)
    paper.addColorStop(0, '#FDF9F0')
    paper.addColorStop(1, '#F2E7D3')
    ctx.fillStyle = paper
  } else {
    const darkCard = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH)
    darkCard.addColorStop(0, isGold ? 'rgba(32, 23, 14, 0.9)' : 'rgba(17, 20, 32, 0.86)')
    darkCard.addColorStop(1, isGold ? 'rgba(16, 12, 8, 0.95)' : 'rgba(10, 12, 20, 0.93)')
    ctx.fillStyle = darkCard
  }
  ctx.fill()
  ctx.strokeStyle = isGold
    ? 'rgba(250, 204, 21, 0.78)'
    : isLightPaper
      ? 'rgba(180, 136, 65, 0.45)'
      : 'rgba(255, 248, 235, 0.24)'
  ctx.lineWidth = isGold ? 4 : 2
  ctx.stroke()
  ctx.restore()

  ctx.strokeStyle = isLightPaper
    ? 'rgba(180, 136, 65, 0.28)'
    : 'rgba(253, 224, 71, 0.22)'
  ctx.lineWidth = 1.5
  drawRoundedRect(ctx, cardX + 26, cardY + 26, cardW - 52, cardH - 52, 34)
  ctx.stroke()

  // Eyebrow (y = cardY + 92)
  ctx.textAlign = 'center'
  ctx.fillStyle = isLightPaper ? '#9A6B2F' : '#FDE68A'
  ctx.font = '600 24px Fraunces, Prompt, serif'
  ctx.fillText('CHRISTMAS WISH CARD  ·  2026', W / 2, cardY + 92)
  drawGoldHairlineOrnament(
    ctx,
    W / 2,
    cardY + 120,
    150,
    isLightPaper ? 'rgba(154, 107, 47, 0.55)' : 'rgba(253, 224, 71, 0.55)',
  )

  // Floating Photorealistic Ornament (y = cardY + 156..416)
  const glow = ctx.createRadialGradient(W / 2, cardY + 286, 16, W / 2, cardY + 286, 175)
  glow.addColorStop(
    0,
    isLightPaper ? 'rgba(217, 160, 75, 0.22)' : 'rgba(251, 191, 36, 0.34)',
  )
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(W / 2 - 200, cardY + 125, 400, 340)

  try {
    const orn = await loadImage(meta.imageSrc)
    ctx.save()
    ctx.shadowColor = isLightPaper ? 'rgba(60, 40, 20, 0.3)' : 'rgba(0, 0, 0, 0.72)'
    ctx.shadowBlur = 28
    ctx.shadowOffsetY = 14
    ctx.drawImage(orn, W / 2 - 125, cardY + 160, 250, 250)
    ctx.restore()
  } catch {
    // ignore
  }

  // Subtle decorative quote mark safely ABOVE the wish text zone
  ctx.fillStyle = isLightPaper ? 'rgba(180, 136, 65, 0.28)' : 'rgba(253, 224, 71, 0.28)'
  ctx.font = '700 88px Fraunces, serif'
  ctx.fillText('“', W / 2, cardY + 512)

  // Adaptive Wish Text Zone (y = cardY + 545 .. cardY + 1020 -> 475px safe height!)
  const maxTextW = cardW - 150
  ctx.font = '500 40px Mali, Prompt, sans-serif'
  let lines = wrapText(ctx, params.wish.message, maxTextW, 7)
  let fontSize = 40
  let lineHeight = 64

  if (lines.length >= 5) {
    fontSize = 34
    lineHeight = 54
    ctx.font = `500 ${fontSize}px Mali, Prompt, sans-serif`
    lines = wrapText(ctx, params.wish.message, maxTextW, 7)
  }

  ctx.fillStyle = isLightPaper ? '#221C16' : '#FFFDF7'
  const zoneTop = cardY + 555
  const zoneBottom = cardY + 1015
  const blockH = lines.length * lineHeight
  const textStartY = Math.max(zoneTop + fontSize, (zoneTop + zoneBottom - blockH) / 2 + fontSize * 0.82)

  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, textStartY + i * lineHeight)
  })

  // Divider above sender
  drawGoldHairlineOrnament(
    ctx,
    W / 2,
    cardY + 1070,
    130,
    isLightPaper ? 'rgba(154, 107, 47, 0.45)' : 'rgba(253, 224, 71, 0.45)',
  )

  // Sender Name
  ctx.fillStyle = isLightPaper ? '#2C221A' : '#FEF3C7'
  ctx.font = '600 34px Prompt, sans-serif'
  const senderText = wrapText(ctx, `จาก ${params.wish.author}`, cardW - 140, 1)[0] ?? ''
  ctx.fillText(senderText, W / 2, cardY + 1146)

  // Secret Santa hint OR Song dedication
  if (params.wish.isSecretSanta && params.wish.secretHint) {
    ctx.fillStyle = isLightPaper ? '#9A5B1F' : '#FDBA74'
    ctx.font = '500 24px Prompt, sans-serif'
    const hintLine = wrapText(ctx, `คำใบ้: ${params.wish.secretHint}`, cardW - 140, 1)[0] ?? ''
    ctx.fillText(hintLine, W / 2, cardY + 1198)
  } else if (params.wish.songTitle) {
    ctx.fillStyle = isLightPaper ? '#1D6B53' : '#6EE7B7'
    ctx.font = '500 24px Prompt, sans-serif'
    const songLine = wrapText(ctx, `♪ ${params.wish.songTitle}`, cardW - 140, 1)[0] ?? ''
    ctx.fillText(songLine, W / 2, cardY + 1198)
  }

  // Tree name subtle footer inside card
  ctx.fillStyle = isLightPaper ? 'rgba(87, 76, 65, 0.72)' : 'rgba(255, 248, 235, 0.62)'
  ctx.font = '400 24px Prompt, sans-serif'
  const treeLine = wrapText(ctx, params.treeName, cardW - 140, 1)[0] ?? ''
  ctx.fillText(treeLine, W / 2, cardY + 1298)

  // Bottom invitation safely below card
  ctx.fillStyle = '#FEF3C7'
  ctx.font = '500 26px Prompt, sans-serif'
  ctx.fillText('มาห้อยของขวัญขอคำอธิษฐานบนต้นคริสต์มาสยักษ์ด้วยกัน', W / 2, 1730)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)'
  ctx.font = '500 22px Fraunces, Prompt, serif'
  ctx.fillText('WishPine  ·  Christmas Wish Tree', W / 2, 1806)

  drawEditorialBorder(ctx, W, H, isGold)
  return canvas.toDataURL('image/png')
}
