import React, { useMemo } from 'react'
import { Crown, Lock } from 'lucide-react'
import type { WishItem } from '../types/christmas'
import { OrnamentIcon } from './OrnamentIcon'

interface FloatingWishesLayerProps {
  wishes: WishItem[]
  enabled: boolean
  isLocked: boolean
  featuredWishId?: string | null
  onSelectWish: (wish: WishItem) => void
}

export const FloatingWishesLayer: React.FC<FloatingWishesLayerProps> = ({
  wishes,
  enabled,
  isLocked,
  featuredWishId = null,
  onSelectWish,
}) => {
  const items = useMemo(() => {
    if (!enabled || wishes.length === 0) return []
    const base = wishes.slice(0, 14)
    // Ensure enough items to smoothly fill wide screens even on a brand-new personal tree
    if (base.length < 4) {
      const repeated: WishItem[] = []
      while (repeated.length < 6) {
        repeated.push(...base)
      }
      return repeated
    }
    return base
  }, [wishes, enabled])

  if (!enabled || items.length === 0) return null

  const renderPill = (wish: WishItem, keyPrefix: string, idx: number) => {
    const isVip = Boolean(wish.isVip)
    const isFeatured = wish.id === featuredWishId
    const previewText = isLocked
      ? 'ของขวัญปิดผนึก รอเปิดพร้อมกัน 25 ธ.ค.'
      : wish.message.length > 46
        ? `${wish.message.slice(0, 46)}…`
        : wish.message

    return (
      <button
        key={`${keyPrefix}-${wish.id}-${idx}`}
        type="button"
        onClick={() => onSelectWish(wish)}
        className={`pointer-events-auto shrink-0 flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full backdrop-blur-md transition-transform duration-200 hover:scale-[1.04] cursor-pointer ${
          isFeatured
            ? 'bg-gradient-to-r from-amber-500/35 via-amber-400/25 to-yellow-400/30 border border-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.45)]'
            : isVip
              ? 'bg-black/60 border border-amber-300/60 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
              : 'bg-black/48 border border-white/15 hover:border-amber-200/45 shadow-md'
        }`}
      >
        <span className="w-6 h-6 rounded-full bg-black/45 border border-white/15 flex items-center justify-center p-0.5 shrink-0">
          <OrnamentIcon type={wish.ornamentType} className="w-full h-full" />
        </span>

        <div className="flex items-center gap-1.5 whitespace-nowrap">
          {isVip && <Crown className="w-3 h-3 text-amber-300 shrink-0" />}
          {isLocked && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
          <span
            className={`font-hand text-xs ${
              isVip || isFeatured ? 'text-amber-50 font-medium' : 'text-amber-50/90'
            }`}
          >
            {previewText}
          </span>
          <span className="text-[10px] text-amber-200/75">
            — {wish.isSecretSanta ? '🕵️ ปริศนา' : wish.author}
          </span>
        </div>
      </button>
    )
  }

  // Scale duration cleanly with item count so scroll speed stays gentle and consistent
  const durationSec = Math.max(36, items.length * 4.5)

  return (
    <div
      className="relative shrink-0 z-[25] w-full overflow-hidden py-1.5 select-none wish-marquee-wrap bg-black/35 border-b border-white/8 backdrop-blur-xs"
      style={{
        WebkitMaskImage:
          'linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)',
        maskImage:
          'linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)',
      }}
      aria-label="แถบคำอธิษฐานวิ่งด้านบน"
    >
      <div
        className="animate-wish-marquee"
        style={{ animationDuration: `${durationSec}s` }}
      >
        <div className="flex items-center gap-3 pr-3">
          {items.map((w, i) => renderPill(w, 'a', i))}
        </div>
        <div className="flex items-center gap-3 pr-3" aria-hidden="true">
          {items.map((w, i) => renderPill(w, 'b', i))}
        </div>
      </div>
    </div>
  )
}
