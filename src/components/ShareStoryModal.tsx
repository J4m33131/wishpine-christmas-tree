import React, { useEffect, useRef, useState } from 'react'
import { Download, Share2, Sparkles, X } from 'lucide-react'
import type { SceneId, TreeThemeId, WishItem } from '../types/christmas'
import {
  renderTreeInviteStoryCard,
  renderWishStoryCard,
  type StoryCardTemplate,
} from '../utils/storyCard'

interface ShareStoryModalProps {
  isOpen: boolean
  mode: 'tree' | 'wish'
  title: string
  subtitle: string
  wishes: WishItem[]
  wish?: WishItem | null
  themeId: TreeThemeId
  sceneId: SceneId
  customBgUrl?: string | null
  onClose: () => void
}

const TEMPLATES: Array<{ id: StoryCardTemplate; label: string }> = [
  { id: 'editorial', label: 'โปสเตอร์หรู' },
  { id: 'postcard', label: 'โปสการ์ดอุ่นๆ' },
  { id: 'midnight', label: 'ราตรีทองคำ' },
]

// iPadOS reports itself as a Mac, so touch points tell them apart
const IS_IOS =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

export const ShareStoryModal: React.FC<ShareStoryModalProps> = ({
  isOpen,
  mode,
  title,
  subtitle,
  wishes,
  wish,
  themeId,
  sceneId,
  customBgUrl = null,
  onClose,
}) => {
  const [template, setTemplate] = useState<StoryCardTemplate>(
    mode === 'wish' ? 'postcard' : 'editorial',
  )
  const [rendered, setRendered] = useState<{ key: string; url: string }>({ key: '', url: '' })
  const previewSlotRef = useRef<HTMLDivElement | null>(null)
  const [cardBox, setCardBox] = useState<{ w: number; h: number }>({ w: 200, h: 356 })

  // Compute exact 9:16 pixel dimensions from clientWidth/clientHeight via ResizeObserver.
  // This completely bypasses WebKit / iOS Safari's flex-1 + img max-height: 100% layout bug!
  useEffect(() => {
    if (!isOpen) return
    const el = previewSlotRef.current
    if (!el) return

    const update = () => {
      const availW = el.clientWidth - 8
      const availH = el.clientHeight - 8
      if (availW < 40 || availH < 40) return
      const ratio = 9 / 16
      let h = availH
      let w = h * ratio
      if (w > availW) {
        w = availW
        h = w / ratio
      }
      setCardBox({
        w: Math.max(60, Math.floor(w)),
        h: Math.max(107, Math.floor(h)),
      })
    }

    update()
    const raf = window.requestAnimationFrame(update)
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      window.cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [isOpen])

  const renderKey = isOpen
    ? `${mode}|${template}|${title}|${subtitle}|${wishes.length}|${wish?.id ?? ''}|${themeId}|${sceneId}|${customBgUrl ? 'custom' : 'preset'}`
    : ''

  useEffect(() => {
    if (!isOpen || !renderKey) return
    let active = true

    const task =
      mode === 'wish' && wish
        ? renderWishStoryCard({ wish, treeName: title, sceneId, customBgUrl, template })
        : renderTreeInviteStoryCard({
            title,
            subtitle,
            wishes,
            themeId,
            sceneId,
            customBgUrl,
            template,
          })

    task
      .then((url) => {
        if (active) {
          setRendered({ key: renderKey, url })
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [isOpen, renderKey, mode, template, title, subtitle, wishes, wish, themeId, sceneId, customBgUrl])

  const dataUrl = rendered.key === renderKey ? rendered.url : ''
  const isRendering = isOpen && !dataUrl

  if (!isOpen) return null

  const downloadFile = () => {
    if (!dataUrl) return
    const a = document.createElement('a')
    a.href = dataUrl
    a.download =
      mode === 'wish'
        ? `wishpine-wish-${template}-${Date.now()}.png`
        : `wishpine-tree-${template}-${Date.now()}.png`
    a.click()
  }

  const shareFile = async (message: ShareData = {}) => {
    if (!dataUrl) return
    try {
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File([blob], 'wishpine-story.png', { type: 'image/png' })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], ...message })
        return
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      // Fall back to download
    }
    downloadFile()
  }

  // iOS downloads land in Files; only its share sheet can save to Photos (image alone, no text)
  const handleSave = () => (IS_IOS ? shareFile() : downloadFile())

  const handleNativeShare = () =>
    shareFile({
      title: 'WishPine 🎄 ต้นคริสต์มาสคำอธิษฐาน',
      text: 'มาห้อยของขวัญขอพรบนต้นคริสต์มาสยักษ์ด้วยกันนะ! 🎁✨',
    })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-black/82 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Mobile-first flex-col sheet locked strictly inside safe-area viewport (iOS Safari safe!) */}
      <div
        className="relative w-full max-w-md h-full max-h-[720px] flex flex-col rounded-3xl bg-gradient-to-b from-[#1d1814] to-[#0f0c0a] border border-amber-200/25 shadow-[0_24px_85px_rgba(0,0,0,0.88)] p-4 sm:p-5 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (shrink-0) */}
        <div className="shrink-0 flex items-start justify-between gap-2 mb-3">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>IG Story 9:16 HD</span>
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white leading-snug">
              {mode === 'wish'
                ? 'การ์ดคำอธิษฐานลง Story'
                : 'การ์ดชวนเพื่อนมาห้อยของขวัญ'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
            aria-label="ปิดหน้าต่างแชร์ Story"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Single-Row Segmented Template Tabs (never cramps on 360px phones!) */}
        <div className="shrink-0 grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-black/50 border border-white/12 mb-3">
          {TEMPLATES.map((t) => {
            const active = template === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                className={`py-2 px-1.5 rounded-xl text-xs font-semibold text-center whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {t.label}
              </button>
            )
          })}
        </div>

        {/* Exact Pixel 9:16 Preview inside absolute inset-0 (ZERO WebKit flex-img distortion/clipping!) */}
        <div ref={previewSlotRef} className="relative flex-1 min-h-0 w-full mb-3">
          <div className="absolute inset-0 flex items-center justify-center">
            {isRendering || !dataUrl ? (
              <div
                style={{ width: `${cardBox.w}px`, height: `${cardBox.h}px` }}
                className="rounded-2xl bg-black/65 border border-amber-200/20 flex flex-col items-center justify-center gap-2 px-4 shrink-0"
              >
                <Sparkles className="w-6 h-6 text-amber-300 animate-spin" />
                <p className="text-xs text-slate-300 text-center">กำลังจัดหน้าการ์ด HD...</p>
              </div>
            ) : (
              <img
                src={dataUrl}
                alt="ตัวอย่างการ์ด IG Story"
                width={cardBox.w}
                height={cardBox.h}
                style={{ width: `${cardBox.w}px`, height: `${cardBox.h}px` }}
                className="block shrink-0 rounded-2xl border border-amber-200/20 shadow-[0_14px_40px_rgba(0,0,0,0.75)]"
              />
            )}
          </div>
        </div>

        {/* Bottom Action Buttons (always pinned & visible at bottom!) */}
        <div className="shrink-0 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!dataUrl}
            onClick={handleSave}
            className="py-3 px-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-105 active:scale-[0.98] text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>บันทึกรูป HD</span>
          </button>

          <button
            type="button"
            disabled={!dataUrl}
            onClick={handleNativeShare}
            className="py-3 px-3 rounded-2xl bg-white/12 hover:bg-white/20 active:scale-[0.98] border border-white/20 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Share2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>แชร์ลง Story</span>
          </button>
        </div>
        {IS_IOS && (
          <p className="shrink-0 mt-2 text-[11px] text-slate-300 text-center">
            กดบันทึกรูป แล้วเลือก “บันทึกภาพ” (Save Image) รูปจะเข้าคลังรูปเลย
          </p>
        )}
      </div>
    </div>
  )
}
