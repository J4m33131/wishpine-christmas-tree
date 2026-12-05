import React, { useEffect, useState } from 'react'
import { Crown, Download, Share2, Sparkles, X } from 'lucide-react'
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
  isVip: boolean
  onClose: () => void
  onOpenDonate: () => void
}

const TEMPLATES: Array<{ id: StoryCardTemplate; label: string; desc: string }> = [
  { id: 'editorial', label: 'โปสเตอร์หรู', desc: 'ต้นยักษ์เต็มจอ + กระจกฝ้า' },
  { id: 'postcard', label: 'โปสการ์ดอุ่นๆ', desc: 'กระดาษครีมลินินขอบทอง' },
  { id: 'midnight', label: 'ราตรีทองคำ', desc: 'โทนเข้มฟอยล์ทองพรีเมียม' },
]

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
  isVip,
  onClose,
  onOpenDonate,
}) => {
  const [template, setTemplate] = useState<StoryCardTemplate>(
    mode === 'wish' ? 'postcard' : 'editorial',
  )
  const [rendered, setRendered] = useState<{ key: string; url: string }>({ key: '', url: '' })

  const renderKey = isOpen
    ? `${mode}|${template}|${title}|${subtitle}|${wishes.length}|${wish?.id ?? ''}|${themeId}|${sceneId}|${customBgUrl ? 'custom' : 'preset'}|${isVip}`
    : ''

  useEffect(() => {
    if (!isOpen || !renderKey) return
    let active = true

    const task =
      mode === 'wish' && wish
        ? renderWishStoryCard({ wish, treeName: title, sceneId, customBgUrl, template, isVip })
        : renderTreeInviteStoryCard({
            title,
            subtitle,
            wishes,
            themeId,
            sceneId,
            customBgUrl,
            template,
            isVip,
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
  }, [isOpen, renderKey, mode, template, title, subtitle, wishes, wish, themeId, sceneId, customBgUrl, isVip])

  const dataUrl = rendered.key === renderKey ? rendered.url : ''
  const isRendering = isOpen && !dataUrl

  if (!isOpen) return null

  const handleDownload = () => {
    if (!dataUrl) return
    const a = document.createElement('a')
    a.href = dataUrl
    a.download =
      mode === 'wish'
        ? `wishpine-wish-${template}-${Date.now()}.png`
        : `wishpine-tree-${template}-${Date.now()}.png`
    a.click()
  }

  const handleNativeShare = async () => {
    if (!dataUrl) return
    try {
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File([blob], 'wishpine-story.png', { type: 'image/png' })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'WishPine 🎄 ต้นคริสต์มาสคำอธิษฐาน',
          text: 'มาห้อยของขวัญขอพรบนต้นคริสต์มาสยักษ์ด้วยกันนะ! 🎁✨',
        })
        return
      }
    } catch {
      // Fall back to download
    }
    handleDownload()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/82 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[94vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#1d1814] to-[#0f0c0a] border border-amber-200/25 shadow-[0_24px_85px_rgba(0,0,0,0.88)] p-5 sm:p-6 animate-float-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="ปิดหน้าต่างแชร์ Story"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-3.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 mb-0.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>IG Story Card (1080 × 1920 HD)</span>
          </span>
          <h2 className="text-lg font-bold text-white">
            {mode === 'wish'
              ? 'การ์ดคำอธิษฐานสำหรับลง Story'
              : 'การ์ดชวนเพื่อนมาห้อยของขวัญ'}
          </h2>
        </div>

        {/* 3 Aesthetic Card Template Picker */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {TEMPLATES.map((t) => {
            const active = template === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                className={`p-2 rounded-2xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-amber-400/20 border-amber-300 text-amber-50'
                    : 'bg-white/5 border-white/12 text-slate-300 hover:bg-white/10'
                }`}
              >
                <p className="text-xs font-semibold">{t.label}</p>
                <p className="text-[10px] opacity-75 leading-tight mt-0.5">{t.desc}</p>
              </button>
            )
          })}
        </div>

        {/* Larger Crisp 9:16 Live Preview */}
        <div className="mx-auto w-full max-w-[300px] aspect-[9/16] rounded-2xl overflow-hidden bg-black/65 border border-amber-200/20 shadow-[0_18px_50px_rgba(0,0,0,0.75)] flex items-center justify-center mb-4">
          {isRendering || !dataUrl ? (
            <div className="text-center space-y-2">
              <Sparkles className="w-6 h-6 text-amber-300 animate-spin mx-auto" />
              <p className="text-xs text-slate-300">กำลังจัดหน้าการ์ด HD...</p>
            </div>
          ) : (
            <img
              src={dataUrl}
              alt="ตัวอย่างการ์ด IG Story"
              className="w-full h-full object-contain"
            />
          )}
        </div>

        {!isVip && (
          <button
            type="button"
            onClick={() => {
              onClose()
              onOpenDonate()
            }}
            className="w-full mb-3 px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 text-xs text-amber-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5 text-amber-300" />
            <span>โดเนทเพื่อปลดล็อกกรอบฟอยล์ทอง VIP + ลบลายน้ำ</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!dataUrl}
            onClick={handleDownload}
            className="py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-105 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>บันทึกรูป HD</span>
          </button>

          <button
            type="button"
            disabled={!dataUrl}
            onClick={handleNativeShare}
            className="py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/20 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Share2 className="w-4 h-4 text-emerald-300" />
            <span>แชร์ลง Story</span>
          </button>
        </div>
      </div>
    </div>
  )
}
