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
      document.fonts.load('700 56px Prompt'),
      document.fonts.load('500 36px Mali'),
      document.fonts.load('600 36px Fraunces'),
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

  // Crisp micro starlight dust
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

function drawGoldHairlineOrnament(ctx: CanvasRenderingContext2D, cx: number, y: number, halfWidth: number, color: string) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cx - halfWidth, y)
  ctx.lineTo(cx - 22, y)
  ctx.moveTo(cx + 22, y)
  ctx.lineTo(cx + halfWidth, y)
  ctx.stroke()
  drawFourPointStar(ctx, cx, y, 11, 3.2, color)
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
  drawRoundedRect(ctx, 42, 42, w - 84, h - 84, 38)
  ctx.stroke()

  if (isGold) {
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.32)'
    ctx.lineWidth = 1.5
    drawRoundedRect(ctx, 56, 56, w - 112, h - 112, 30)
    ctx.stroke()
    // Delicate 4-point star flourishes at corners
    drawFourPointStar(ctx, 94, 94, 14, 4, '#FDE68A')
    drawFourPointStar(ctx, w - 94, 94, 14, 4, '#FDE68A')
    drawFourPointStar(ctx, 94, h - 94, 14, 4, '#FDE68A')
    drawFourPointStar(ctx, w - 94, h - 94, 14, 4, '#FDE68A')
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
    const tokens = segmentThaiWords(para)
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

  if (lines.length === maxLines && clean.replace(/\s+/g, '').length > lines.join('').replace(/\s+/g, '').length + 1) {
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`
  }
  return lines
}

async function drawBackgroundCover(
  ctx: CanvasRenderingContext2D,
  src: string,
  w: number,
  h: number,
  blurPx = 0,
) {
  try {
    const bg = await loadImage(src)
    const scale = Math.max(w / bg.width, h / bg.height) * 1.06
    const bw = bg.width * scale
    const bh = bg.height * scale
    ctx.save()
    if (blurPx > 0) ctx.filter = `blur(${blurPx}px)`
    ctx.drawImage(bg, (w - bw) / 2, (h - bh) / 2, bw, bh)
    ctx.restore()
  } catch {
    ctx.fillStyle = '#0b101b'
    ctx.fillRect(0, 0, w, h)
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
  isVip: boolean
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
  const isGoldFrame = params.isVip || params.template === 'midnight'

  // 1. Cinematic Background
  if (params.template === 'midnight') {
    await drawBackgroundCover(ctx, bgSrc, W, H, 10)
    const dark = ctx.createLinearGradient(0, 0, 0, H)
    dark.addColorStop(0, 'rgba(9, 7, 18, 0.88)')
    dark.addColorStop(0.5, 'rgba(14, 10, 24, 0.68)')
    dark.addColorStop(1, 'rgba(8, 6, 14, 0.92)')
    ctx.fillStyle = dark
    ctx.fillRect(0, 0, W, H)
  } else if (params.template === 'postcard') {
    await drawBackgroundCover(ctx, bgSrc, W, H, 14)
    ctx.fillStyle = 'rgba(18, 12, 9, 0.56)'
    ctx.fillRect(0, 0, W, H)
  } else {
    // Editorial full-bleed crisp scene
    await drawBackgroundCover(ctx, bgSrc, W, H, 2)
    const vig = ctx.createLinearGradient(0, 0, 0, H)
    vig.addColorStop(0, 'rgba(6, 9, 16, 0.72)')
    vig.addColorStop(0.24, 'rgba(6, 9, 16, 0.18)')
    vig.addColorStop(0.68, 'rgba(6, 9, 16, 0.16)')
    vig.addColorStop(1, 'rgba(6, 9, 16, 0.86)')
    ctx.fillStyle = vig
    ctx.fillRect(0, 0, W, H)
  }

  drawBokehOrbs(ctx, W, H, isGoldFrame)

  // Postcard Style: draw warm cream Polaroid/Postcard inset card
  if (params.template === 'postcard') {
    ctx.save()
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
    ctx.shadowBlur = 60
    ctx.shadowOffsetY = 24
    drawRoundedRect(ctx, 84, 128, W - 168, H - 256, 44)
    const paper = ctx.createLinearGradient(84, 128, W - 84, H - 128)
    paper.addColorStop(0, '#FCF8EF')
    paper.addColorStop(1, '#F3E9D6')
    ctx.fillStyle = paper
    ctx.fill()
    ctx.restore()

    // Photo window inside postcard
    ctx.save()
    drawRoundedRect(ctx, 132, 178, W - 264, 1080, 32)
    ctx.clip()
    await drawBackgroundCover(ctx, bgSrc, W, 1400, 0)
    ctx.fillStyle = 'rgba(8, 10, 18, 0.35)'
    ctx.fillRect(132, 178, W - 264, 1080)

    // Giant tree inside the postcard window
    const tH = 1040
    const tW = Math.round(tH * (896 / 1200))
    const tX = (W - tW) / 2
    const tY = 215
    try {
      const treeImg = await loadImage(theme.imageSrc)
      ctx.drawImage(treeImg, tX, tY, tW, tH)
    } catch {
      // ignore
    }
    await drawTreeOrnamentsOnCanvas(ctx, params.wishes.slice(0, 26), tX, tY, tW, tH, 40)
    ctx.restore()

    // Fine gold frame around photo window
    ctx.strokeStyle = 'rgba(180, 136, 65, 0.45)'
    ctx.lineWidth = 2
    drawRoundedRect(ctx, 132, 178, W - 264, 1080, 32)
    ctx.stroke()

    // Postcard bottom cream paper typography
    ctx.textAlign = 'center'
    ctx.fillStyle = '#9A6B2F'
    ctx.font = '600 24px Fraunces, Prompt, serif'
    ctx.fillText('MERRY CHRISTMAS  ·  2026', W / 2, 1332)

    ctx.fillStyle = '#1E1915'
    ctx.font = '700 48px Prompt, sans-serif'
    const titleLines = wrapText(ctx, params.title, W - 280, 2)
    titleLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, 1405 + i * 60)
    })

    const subY = 1405 + titleLines.length * 60 + 10
    ctx.fillStyle = '#574C41'
    ctx.font = '400 28px Mali, Prompt, sans-serif'
    const subLines = wrapText(ctx, params.subtitle, W - 300, 2)
    subLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, subY + i * 42)
    })

    // Elegant minimalist Link Sticker guide on cream paper
    const boxY = 1600
    drawRoundedRect(ctx, 250, boxY, W - 500, 88, 22)
    ctx.fillStyle = 'rgba(180, 136, 65, 0.08)'
    ctx.fill()
    ctx.setLineDash([8, 8])
    ctx.strokeStyle = 'rgba(154, 107, 47, 0.55)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#8C5E22'
    ctx.font = '500 24px Prompt, sans-serif'
    ctx.fillText('วาง Link Sticker ที่นี่  ·  ' + `${params.wishes.length} ของขวัญ`, W / 2, boxY + 53)

    if (!params.isVip) {
      ctx.fillStyle = 'rgba(87, 76, 65, 0.45)'
      ctx.font = '500 22px Fraunces, Prompt, serif'
      ctx.fillText('WishPine', W / 2, 1746)
    }

    return canvas.toDataURL('image/png')
  }

  // EDITORIAL & MIDNIGHT GOLD STYLES (Full-Bleed Towering Giant Tree!)
  const treeH = 1420
  const treeW = Math.round(treeH * (896 / 1200))
  const treeX = (W - treeW) / 2
  const treeY = 250

  // Architectural warm spotlight rising behind giant tree
  const glow = ctx.createRadialGradient(
    W / 2,
    treeY + treeH * 0.46,
    40,
    W / 2,
    treeY + treeH * 0.46,
    540,
  )
  glow.addColorStop(0, isGoldFrame ? 'rgba(251, 191, 36, 0.34)' : 'rgba(255, 224, 140, 0.24)')
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(0, treeY - 80, W, treeH + 140)

  try {
    const treeImg = await loadImage(theme.imageSrc)
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.65)'
    ctx.shadowBlur = 45
    ctx.drawImage(treeImg, treeX, treeY, treeW, treeH)
    ctx.restore()
  } catch {
    // ignore
  }

  await drawTreeOrnamentsOnCanvas(ctx, params.wishes.slice(0, 32), treeX, treeY, treeW, treeH, 52)

  // Editorial Top Masthead
  ctx.textAlign = 'center'
  ctx.fillStyle = '#FDE68A'
  ctx.font = '600 24px Fraunces, Prompt, serif'
  ctx.fillText(
    params.isVip ? 'SANTA SUPPORTER  ·  WINTER 2026' : 'WISHPINE  ·  WINTER 2026',
    W / 2,
    126,
  )
  drawGoldHairlineOrnament(ctx, W / 2, 152, 180, 'rgba(253, 224, 71, 0.7)')

  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)'
  ctx.shadowBlur = 26
  ctx.shadowOffsetY = 6
  ctx.fillStyle = '#FFFDF7'
  ctx.font = '700 54px Prompt, sans-serif'
  const titleLines = wrapText(ctx, params.title, W - 180, 2)
  titleLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, 228 + i * 66)
  })
  ctx.restore()

  // Sleek Frosted Glass Bottom Card (Apple / Editorial Style)
  const cardX = 94
  const cardY = 1498
  const cardW = W - 188
  const cardH = 312

  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 44
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36)
  ctx.fillStyle =
    params.template === 'midnight'
      ? 'rgba(15, 11, 24, 0.78)'
      : 'rgba(10, 12, 20, 0.68)'
  ctx.fill()
  ctx.strokeStyle = isGoldFrame
    ? 'rgba(253, 224, 71, 0.55)'
    : 'rgba(255, 248, 235, 0.25)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()

  // Subtle ornament count pill at top edge of glass card
  const pillText = `มีของขวัญบนต้นนี้แล้ว ${params.wishes.length} ชิ้น`
  ctx.font = '500 24px Prompt, sans-serif'
  const pillW = ctx.measureText(pillText).width + 58
  drawRoundedRect(ctx, (W - pillW) / 2, cardY - 24, pillW, 48, 24)
  ctx.fillStyle = isGoldFrame ? '#FACC15' : '#FEF3C7'
  ctx.fill()
  ctx.fillStyle = '#18130E'
  ctx.fillText(pillText, W / 2, cardY + 8)

  // Subtitle invitation
  ctx.fillStyle = 'rgba(255, 250, 240, 0.94)'
  ctx.font = '400 28px Prompt, sans-serif'
  const subLines = wrapText(ctx, params.subtitle, cardW - 96, 2)
  subLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, cardY + 86 + i * 42)
  })

  // Minimalist Chic IG Link Sticker Drop Zone
  const slotX = cardX + 110
  const slotY = cardY + 188
  const slotW = cardW - 220
  const slotH = 82
  drawRoundedRect(ctx, slotX, slotY, slotW, slotH, 22)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)'
  ctx.lineWidth = 1.6
  ctx.setLineDash([8, 8])
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = '#FDE68A'
  ctx.font = '500 24px Prompt, sans-serif'
  ctx.fillText('แตะแปะสติกเกอร์ลิงก์ IG Story ตรงนี้', W / 2, slotY + 49)

  if (!params.isVip) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
    ctx.font = '500 22px Fraunces, Prompt, serif'
    ctx.fillText('WishPine  ·  Christmas Wish Tree', W / 2, 1862)
  }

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
      ctx.shadowBlur = 20
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)'
      ctx.shadowBlur = 10
      ctx.shadowOffsetY = 5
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
  isVip: boolean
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
  const isGold = params.isVip || Boolean(params.wish.isVip) || params.template === 'midnight'

  // Soft cinematic blurred background
  await drawBackgroundCover(ctx, bgSrc, W, H, 12)
  ctx.fillStyle =
    params.template === 'midnight'
      ? 'rgba(10, 7, 18, 0.76)'
      : 'rgba(10, 9, 14, 0.56)'
  ctx.fillRect(0, 0, W, H)
  drawBokehOrbs(ctx, W, H, isGold)

  const isLightPaper = params.template === 'postcard'

  // Main Editorial Wish Card
  const cardX = 96
  const cardY = 260
  const cardW = W - 192
  const cardH = 1360

  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)'
  ctx.shadowBlur = 60
  ctx.shadowOffsetY = 22
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48)
  if (isLightPaper) {
    const paper = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH)
    paper.addColorStop(0, '#FDF9F0')
    paper.addColorStop(1, '#F2E7D3')
    ctx.fillStyle = paper
  } else {
    const darkCard = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH)
    darkCard.addColorStop(0, isGold ? 'rgba(32, 23, 14, 0.88)' : 'rgba(17, 20, 32, 0.84)')
    darkCard.addColorStop(1, isGold ? 'rgba(16, 12, 8, 0.94)' : 'rgba(10, 12, 20, 0.92)')
    ctx.fillStyle = darkCard
  }
  ctx.fill()
  ctx.strokeStyle = isGold
    ? 'rgba(250, 204, 21, 0.75)'
    : isLightPaper
      ? 'rgba(180, 136, 65, 0.45)'
      : 'rgba(255, 248, 235, 0.24)'
  ctx.lineWidth = isGold ? 4 : 2
  ctx.stroke()
  ctx.restore()

  // Inner thin hairline border on postcard
  ctx.strokeStyle = isLightPaper
    ? 'rgba(180, 136, 65, 0.28)'
    : 'rgba(253, 224, 71, 0.22)'
  ctx.lineWidth = 1.5
  drawRoundedRect(ctx, cardX + 26, cardY + 26, cardW - 52, cardH - 52, 34)
  ctx.stroke()

  // Eyebrow
  ctx.textAlign = 'center'
  ctx.fillStyle = isLightPaper ? '#9A6B2F' : '#FDE68A'
  ctx.font = '600 24px Fraunces, Prompt, serif'
  ctx.fillText(
    params.wish.isVip ? 'SANTA SUPPORTER WISH  ·  2026' : 'CHRISTMAS WISH CARD  ·  2026',
    W / 2,
    cardY + 96,
  )
  drawGoldHairlineOrnament(
    ctx,
    W / 2,
    cardY + 124,
    150,
    isLightPaper ? 'rgba(154, 107, 47, 0.55)' : 'rgba(253, 224, 71, 0.55)',
  )

  // Floating Photorealistic Ornament with realistic cast shadow & glow
  const glow = ctx.createRadialGradient(W / 2, cardY + 310, 16, W / 2, cardY + 310, 195)
  glow.addColorStop(
    0,
    isLightPaper ? 'rgba(217, 160, 75, 0.22)' : 'rgba(251, 191, 36, 0.34)',
  )
  glow.addColorStop(1, 'transparent')
  ctx.fillStyle = glow
  ctx.fillRect(W / 2 - 220, cardY + 130, 440, 380)

  try {
    const orn = await loadImage(meta.imageSrc)
    ctx.save()
    ctx.shadowColor = isLightPaper ? 'rgba(60, 40, 20, 0.32)' : 'rgba(0, 0, 0, 0.72)'
    ctx.shadowBlur = 32
    ctx.shadowOffsetY = 18
    ctx.drawImage(orn, W / 2 - 140, cardY + 170, 280, 280)
    ctx.restore()
  } catch {
    // ignore
  }

  // Large subtle quotation mark flourish
  ctx.fillStyle = isLightPaper ? 'rgba(180, 136, 65, 0.25)' : 'rgba(253, 224, 71, 0.25)'
  ctx.font = '700 130px Fraunces, serif'
  ctx.fillText('“', W / 2, cardY + 565)

  // Wish message (cozy handwritten Mali)
  ctx.fillStyle = isLightPaper ? '#221C16' : '#FFFDF7'
  ctx.font = '500 42px Mali, Prompt, sans-serif'
  const lines = wrapText(ctx, params.wish.message, cardW - 170, 6)
  const blockH = lines.length * 68
  const textStartY = cardY + 755 - blockH / 2
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, textStartY + i * 68)
  })

  // Divider above sender
  drawGoldHairlineOrnament(
    ctx,
    W / 2,
    cardY + 1060,
    130,
    isLightPaper ? 'rgba(154, 107, 47, 0.45)' : 'rgba(253, 224, 71, 0.45)',
  )

  // Sender Name
  ctx.fillStyle = isLightPaper ? '#2C221A' : '#FEF3C7'
  ctx.font = '600 36px Prompt, sans-serif'
  ctx.fillText(`จาก ${params.wish.author}`, W / 2, cardY + 1142)

  // Secret Santa hint OR Song dedication
  if (params.wish.isSecretSanta && params.wish.secretHint) {
    ctx.fillStyle = isLightPaper ? '#9A5B1F' : '#FDBA74'
    ctx.font = '500 26px Prompt, sans-serif'
    ctx.fillText(`คำใบ้: ${params.wish.secretHint}`, W / 2, cardY + 1196)
  } else if (params.wish.songTitle) {
    ctx.fillStyle = isLightPaper ? '#1D6B53' : '#6EE7B7'
    ctx.font = '500 26px Prompt, sans-serif'
    ctx.fillText(`♪ ${params.wish.songTitle}`, W / 2, cardY + 1196)
  }

  // Tree name subtle footer inside card
  ctx.fillStyle = isLightPaper ? 'rgba(87, 76, 65, 0.7)' : 'rgba(255, 248, 235, 0.6)'
  ctx.font = '400 24px Prompt, sans-serif'
  ctx.fillText(params.treeName, W / 2, cardY + 1272)

  // Bottom invitation below card
  ctx.fillStyle = '#FEF3C7'
  ctx.font = '500 28px Prompt, sans-serif'
  ctx.fillText('มาห้อยของขวัญขอคำอธิษฐานบนต้นคริสต์มาสยักษ์ด้วยกัน', W / 2, 1735)

  if (!params.isVip) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)'
    ctx.font = '500 24px Fraunces, Prompt, serif'
    ctx.fillText('WishPine  ·  Christmas Wish Tree', W / 2, 1815)
  }

  drawEditorialBorder(ctx, W, H, isGold)
  return canvas.toDataURL('image/png')
}
