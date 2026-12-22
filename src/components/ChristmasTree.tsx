import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Move,
  Plus,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import {
  TREE_SLOTS,
  TREE_THEMES,
  type TreeThemeId,
  type WishItem,
} from '../types/christmas'
import { OrnamentIcon } from './OrnamentIcon'

export interface ChristmasTreeProps {
  wishes: WishItem[]
  themeId: TreeThemeId
  page: number
  onPageChange: (nextPage: number) => void
  onSelectWish: (wish: WishItem) => void
  onSelectSlot?: (slotIndex: number) => void
  pickMode?: boolean
  selectedSlot?: number | null
  lockedMessages?: boolean
  onStarClick?: () => void
  highlightedWishId?: string | null
  onZoomChange?: (zoom: number) => void
}

const MIN_ZOOM = 0.7
const MAX_ZOOM = 2.6

// Dense sparkling fairy light accents across the towering 20-meter plaza tree
const TWINKLE_SPOTS = [
  { x: 49, y: 18, size: 5 },
  { x: 52, y: 23, size: 6 },
  { x: 45, y: 27, size: 5 },
  { x: 56, y: 29, size: 6 },
  { x: 41, y: 34, size: 5 },
  { x: 51, y: 35, size: 6 },
  { x: 60, y: 36, size: 5 },
  { x: 36, y: 41, size: 6 },
  { x: 47, y: 42, size: 7 },
  { x: 58, y: 43, size: 6 },
  { x: 65, y: 44, size: 5 },
  { x: 32, y: 48, size: 6 },
  { x: 43, y: 49, size: 6 },
  { x: 54, y: 50, size: 7 },
  { x: 66, y: 51, size: 6 },
  { x: 28, y: 56, size: 6 },
  { x: 39, y: 57, size: 7 },
  { x: 51, y: 58, size: 6 },
  { x: 63, y: 57, size: 7 },
  { x: 72, y: 58, size: 6 },
  { x: 25, y: 65, size: 6 },
  { x: 36, y: 66, size: 7 },
  { x: 48, y: 67, size: 7 },
  { x: 60, y: 66, size: 7 },
  { x: 74, y: 66, size: 6 },
  { x: 29, y: 74, size: 7 },
  { x: 44, y: 75, size: 7 },
  { x: 57, y: 75, size: 7 },
  { x: 71, y: 74, size: 6 },
]

export const ChristmasTree: React.FC<ChristmasTreeProps> = ({
  wishes,
  themeId,
  page,
  onPageChange,
  onSelectWish,
  onSelectSlot,
  pickMode = false,
  selectedSlot = null,
  lockedMessages = false,
  onStarClick,
  highlightedWishId = null,
  onZoomChange,
}) => {
  const theme = TREE_THEMES[themeId]
  const pageSize = TREE_SLOTS.length
  const totalPages = Math.max(1, Math.ceil(wishes.length / pageSize))
  const safePage = Math.min(page, totalPages - 1)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const [treeBox, setTreeBox] = useState<{ w: number; h: number }>({ w: 360, h: 482 })
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)

  const dragRef = useRef<{
    active: boolean
    moved: boolean
    startX: number
    startY: number
    originX: number
    originY: number
  }>({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 })

  const pinchRef = useRef<{ dist: number; startZoom: number } | null>(null)
  const suppressClickRef = useRef(false)
  const lastTapRef = useRef(0)

  const clampPan = useCallback((nextX: number, nextY: number, z: number) => {
    if (z <= 1) return { x: 0, y: 0 }
    const maxOffsetX = (z - 1) * 320 + 60
    const maxOffsetY = (z - 1) * 380 + 80
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
    }
  }, [])

  const applyZoom = useCallback(
    (updater: number | ((prev: number) => number)) => {
      setZoom((prev) => {
        const raw = typeof updater === 'function' ? updater(prev) : updater
        const clamped = Math.round(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, raw)) * 100) / 100
        onZoomChange?.(clamped)
        setPan((p) => clampPan(p.x, p.y, clamped))
        return clamped
      })
    },
    [clampPan, onZoomChange],
  )

  const handleResetView = () => {
    applyZoom(1)
    setPan({ x: 0, y: 0 })
  }

  // Compute exact 896:1200 pixel dimensions via ResizeObserver so iOS Safari
  // NEVER breaks aspect-ratio or misaligns hanging ornaments on the tree!
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const updateBox = () => {
      const rect = el.getBoundingClientRect()
      const isSmall = rect.width < 640
      const availW = Math.max(200, rect.width - (isSmall ? 12 : 32))
      const availH = Math.max(260, rect.height - (isSmall ? 88 : 80))
      const ratio = 896 / 1200
      let h = Math.min(availH, 920)
      let w = h * ratio
      if (w > availW) {
        w = availW
        h = w / ratio
      }
      setTreeBox({ w: Math.round(w), h: Math.round(h) })
    }
    updateBox()
    const ro = new ResizeObserver(updateBox)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Smooth wheel zoom attached with passive: false so page never scrolls
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const step = e.deltaY < 0 ? 0.14 : -0.14
      applyZoom((z) => z + step)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [applyZoom])

  // Pointer drag-to-pan (mouse & single-finger touch)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (zoom <= 1) return
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    }
    suppressClickRef.current = false
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    if (!dragRef.current.moved && Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true
      suppressClickRef.current = true
      setIsDragging(true)
    }
    if (dragRef.current.moved) {
      setPan(clampPan(dragRef.current.originX + dx, dragRef.current.originY + dy, zoom))
    }
  }

  const handlePointerEnd = () => {
    if (dragRef.current.active) {
      dragRef.current.active = false
      setIsDragging(false)
      if (dragRef.current.moved) {
        window.setTimeout(() => {
          suppressClickRef.current = false
        }, 60)
      }
    }
  }

  const handleDoubleTapStage = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only double-tap/click on empty tree/stage area (not on buttons/ornaments)
    if ((e.target as HTMLElement).closest('button')) return
    applyZoom((z) => (z > 1.2 ? 1 : 1.75))
  }

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      pinchRef.current = { dist: Math.hypot(dx, dy), startZoom: zoom }
      dragRef.current.active = false
      return
    }
    if (e.touches.length === 1 && !(e.target as HTMLElement).closest('button')) {
      const now = Date.now()
      if (now - lastTapRef.current < 280) {
        applyZoom((z) => (z > 1.2 ? 1 : 1.75))
        lastTapRef.current = 0
      } else {
        lastTapRef.current = now
      }
    }
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      const dist = Math.hypot(dx, dy)
      if (pinchRef.current.dist > 0) {
        const ratio = dist / pinchRef.current.dist
        applyZoom(pinchRef.current.startZoom * ratio)
      }
    }
  }

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchRef.current = null
    }
  }

  const visibleWishes = useMemo(() => {
    const start = safePage * pageSize
    const slice = wishes.slice(start, start + pageSize)

    const occupied = new Set<number>()
    return slice.map((wish) => {
      let assignedSlot = wish.slotIndex % pageSize
      if (occupied.has(assignedSlot)) {
        const free = TREE_SLOTS.find((s) => !occupied.has(s.index))
        if (free) assignedSlot = free.index
      }
      occupied.add(assignedSlot)
      return { wish, slot: TREE_SLOTS[assignedSlot] }
    })
  }, [wishes, safePage, pageSize])

  const occupiedSlots = useMemo(
    () => new Set(visibleWishes.map((v) => v.slot.index)),
    [visibleWishes],
  )

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      onDoubleClick={handleDoubleTapStage}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`relative w-full h-full flex items-center justify-center pt-7 pb-16 sm:pt-3 sm:pb-16 overflow-hidden select-none touch-none ${
        zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
      }`}
    >
      {/* Pick mode helper banner */}
      {pickMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-5 py-2 rounded-full bg-amber-400/95 text-slate-950 font-semibold text-xs sm:text-sm flex items-center gap-2 shadow-[0_12px_36px_rgba(251,191,36,0.45)] animate-float-up whitespace-nowrap">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>แตะวงกลมสีทองบนกิ่งต้นคริสต์มาสยักษ์เพื่อเลือกตำแหน่งห้อยของขวัญ</span>
        </div>
      )}

      {/* Floating Right-Side Zoom Controls (tucked cleanly out of tree branches on mobile) */}
      <div className="absolute right-2.5 bottom-20 sm:right-5 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 z-30 flex flex-col items-center gap-1 p-1 sm:p-1.5 rounded-2xl bg-black/65 border border-amber-200/25 backdrop-blur-xl shadow-2xl">
        <button
          type="button"
          onClick={() => applyZoom((z) => z + 0.25)}
          disabled={zoom >= MAX_ZOOM}
          className="p-2 rounded-xl text-amber-100 hover:bg-white/15 disabled:opacity-30 transition cursor-pointer disabled:cursor-not-allowed"
          title="ซูมเข้าใกล้ต้นคริสต์มาส"
          aria-label="ซูมเข้า"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleResetView}
          className="px-1.5 py-1 rounded-lg text-[10px] font-semibold text-amber-200 hover:bg-white/15 transition cursor-pointer tabular-nums"
          title="รีเซ็ตมุมมอง 100%"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          type="button"
          onClick={() => applyZoom((z) => z - 0.25)}
          disabled={zoom <= MIN_ZOOM}
          className="p-2 rounded-xl text-amber-100 hover:bg-white/15 disabled:opacity-30 transition cursor-pointer disabled:cursor-not-allowed"
          title="ซูมออกดูเต็มต้น"
          aria-label="ซูมออก"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
          <button
            type="button"
            onClick={handleResetView}
            className="mt-0.5 p-2 rounded-xl border-t border-white/15 text-amber-300 hover:bg-white/15 transition cursor-pointer"
            title="กลับมุมมองปกติ"
            aria-label="รีเซ็ตมุมมอง"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Subtle pan hint when zoomed in */}
      {zoom > 1.05 && (
        <div className="pointer-events-none absolute top-3 right-3 sm:right-5 z-20 px-3 py-1 rounded-full bg-black/55 border border-white/15 text-[10px] text-amber-100/85 backdrop-blur-md flex items-center gap-1.5">
          <Move className="w-3 h-3 text-amber-300" />
          <span>ลากเพื่อเลื่อนดูรอบต้น</span>
        </div>
      )}

      {/* Transformable Zoom & Pan Giant Tree Canvas (exact Safari-safe pixel box) */}
      <div
        style={{
          width: `${treeBox.w}px`,
          height: `${treeBox.h}px`,
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative flex items-center justify-center will-change-transform shrink-0"
      >
        {/* Grand upward architectural spotlight beams */}
        <div
          className="absolute inset-x-0 bottom-[6%] h-[78%] pointer-events-none opacity-65"
          style={{
            background:
              'conic-gradient(from 180deg at 50% 100%, transparent 152deg, rgba(255, 224, 130, 0.14) 168deg, rgba(255, 214, 102, 0.22) 180deg, rgba(255, 224, 130, 0.14) 192deg, transparent 208deg)',
            filter: 'blur(26px)',
          }}
        />

        {/* Monumental warm halo behind the towering tree */}
        <div
          className="absolute inset-x-6 inset-y-4 rounded-full blur-3xl pointer-events-none transition-colors duration-700"
          style={{
            background: `radial-gradient(circle at 50% 44%, ${theme.auroraColor}, transparent 68%)`,
          }}
        />

        {/* Wide plaza floor contact shadow & illuminated base ring */}
        <div
          className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[82%] h-[9%] rounded-full blur-2xl pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0.86) 0%, rgba(0,0,0,0.45) 56%, transparent 100%)',
          }}
        />
        <div
          className="absolute bottom-[5.5%] left-1/2 -translate-x-1/2 w-[56%] h-[4.5%] rounded-full blur-xl pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255, 209, 102, 0.28) 0%, transparent 72%)',
          }}
        />

        {/* Transparent Photorealistic Giant Pine Tree */}
        <img
          src={theme.imageSrc}
          alt={`ต้นคริสต์มาสยักษ์ธีม ${theme.label}`}
          draggable={false}
          decoding="async"
          fetchPriority="high"
          className="relative z-10 w-full h-full object-contain sm:drop-shadow-[0_20px_42px_rgba(0,0,0,0.68)] transition-opacity duration-500"
        />

        {/* Dense Living Twinkling Fairy Light Bokeh Overlay (half hidden on mobile for 60fps) */}
        <div className="absolute inset-0 z-10 pointer-events-none">
          {TWINKLE_SPOTS.map((spot, idx) => {
            const color = theme.lightColors[idx % theme.lightColors.length]
            return (
              <span
                key={`${spot.x}-${spot.y}`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full animate-twinkle ${
                  idx % 2 === 1 ? 'hidden sm:block' : ''
                }`}
                style={{
                  left: `${spot.x}%`,
                  top: `${spot.y}%`,
                  width: `${spot.size}px`,
                  height: `${spot.size}px`,
                  backgroundColor: color,
                  boxShadow: `0 0 9px 2px ${color}`,
                  animationDelay: `${(idx * 0.23) % 2.6}s`,
                }}
              />
            )
          })}
        </div>

        {/* Clickable Towering Wishing Star Topper Hotspot (soft radial glow, no hard disc!) */}
        <button
          type="button"
          onClick={() => {
            if (!suppressClickRef.current) onStarClick?.()
          }}
          style={{ left: '50%', top: '9.5%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 sm:w-24 sm:h-24 rounded-full cursor-pointer group focus:outline-none z-20 flex items-center justify-center"
          aria-label="ดาวอธิษฐานยอดต้นคริสต์มาสยักษ์"
          title="คลิกที่ดาวยอดต้นคริสต์มาสเพื่อส่งประกายพร ✨"
        >
          <span
            className="block w-full h-full rounded-full animate-pulse transition-transform duration-300 group-hover:scale-115"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 224, 130, 0.48) 0%, rgba(255, 209, 102, 0.16) 44%, transparent 72%)',
            }}
          />
        </button>

        {/* Interactive Overlay Layer for 40 Mall-Scale Ornaments & Branch Slots */}
        <div className="absolute inset-0 z-20 pointer-events-none">
          {pickMode &&
            TREE_SLOTS.map((slot) => {
              const isOccupied = occupiedSlots.has(slot.index)
              const isSelected = selectedSlot === slot.index
              if (isOccupied && !isSelected) return null

              return (
                <button
                  key={`slot-${slot.index}`}
                  type="button"
                  onClick={() => {
                    if (!suppressClickRef.current) onSelectSlot?.(slot.index)
                  }}
                  style={{
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                  }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 scale-125 ring-4 ring-amber-200/85 shadow-lg shadow-amber-400/50 z-30'
                      : 'bg-black/60 hover:bg-amber-300 border-2 border-dashed border-amber-200/95 text-amber-100 hover:text-slate-950 backdrop-blur-xs animate-slot-pulse z-20'
                  }`}
                  title={`เลือกห้อยที่กิ่ง #${slot.index + 1}`}
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                </button>
              )
            })}

          {visibleWishes.map(({ wish, slot }, idx) => {
            const isHighlighted = highlightedWishId === wish.id
            const isVip = Boolean(wish.isVip)
            const sizePx = Math.round((isVip ? 38 : 32) * slot.scale)
            return (
              <button
                key={wish.id}
                type="button"
                onClick={() => {
                  if (!suppressClickRef.current) onSelectWish(wish)
                }}
                style={{
                  left: `${slot.x}%`,
                  top: `${slot.y}%`,
                }}
                className={`pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center focus:outline-none cursor-pointer transition-transform duration-300 hover:scale-[1.42] active:scale-[1.25] hover:z-30 ${
                  isHighlighted ? 'scale-[1.42] z-30' : isVip ? 'z-20' : 'z-10'
                }`}
                aria-label={`เปิดอ่านคำอธิษฐานจาก ${wish.author}`}
              >
                <span className="absolute inset-0 translate-y-1.5 scale-90 rounded-full bg-black/70 blur-sm pointer-events-none" />

                {isVip && (
                  <span className="absolute -inset-2 rounded-full bg-gradient-to-tr from-amber-400/45 via-yellow-200/55 to-amber-300/40 blur-md animate-pulse pointer-events-none" />
                )}

                <span
                  className={`absolute inset-0 -m-2.5 rounded-full blur-lg transition-opacity duration-300 pointer-events-none ${
                    isHighlighted
                      ? 'bg-amber-300/85 opacity-100'
                      : 'bg-amber-200/70 opacity-0 group-hover:opacity-100'
                  }`}
                />

                <div
                  className="relative flex flex-col items-center animate-ornament-sway"
                  style={{ animationDelay: `${(idx * 0.37) % 3.8}s` }}
                >
                  <div className="w-[1px] h-1.5 bg-gradient-to-b from-amber-100/95 to-amber-500/75 -mb-0.5" />
                  <div
                    style={{ width: sizePx, height: sizePx }}
                    className={`relative ${
                      isVip
                        ? 'drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]'
                        : 'drop-shadow-[0_5px_9px_rgba(0,0,0,0.82)]'
                    }`}
                  >
                    <OrnamentIcon type={wish.ornamentType} className="w-full h-full" />

                    {/* Christmas Dec 25 lock pip */}
                    {lockedMessages && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-slate-950/95 border border-amber-300/75 flex items-center justify-center shadow">
                        <Lock className="w-2 h-2 text-amber-300" />
                      </span>
                    )}
                  </div>
                </div>

                <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-7 whitespace-nowrap px-2 py-0.5 rounded-full bg-black/92 border border-amber-200/50 text-[10px] font-medium text-amber-50 shadow-xl opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 flex items-center gap-1">
                  <span>
                    {wish.isSecretSanta ? '🕵️ ซานต้าปริศนา' : wish.author}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Pagination when tree has > 40 ornaments */}
      {totalPages > 1 && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-1.5 rounded-full bg-black/75 border border-white/15 backdrop-blur-md text-xs text-amber-100 shadow-lg">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(0, safePage - 1))}
            disabled={safePage === 0}
            className="p-1 rounded-full hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            aria-label="หน้าก่อนหน้า"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span>
            ของขวัญชุดที่ {safePage + 1} / {totalPages} ({wishes.length} ชิ้น)
          </span>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages - 1, safePage + 1))}
            disabled={safePage >= totalPages - 1}
            className="p-1 rounded-full hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            aria-label="หน้าถัดไป"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
