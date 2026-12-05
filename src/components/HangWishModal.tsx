import React, { useState } from 'react'
import { Crown, EyeOff, MapPin, Music, Sparkles, X } from 'lucide-react'
import { ORNAMENT_OPTIONS, type OrnamentType } from '../types/christmas'
import { OrnamentIcon } from './OrnamentIcon'

interface HangWishModalProps {
  isOpen: boolean
  treeName: string
  isPersonalTree: boolean
  selectedSlot: number | null
  isVip: boolean
  onClose: () => void
  onRequestPickSlot: () => void
  onOpenDonate: () => void
  onSubmit: (data: {
    ornamentType: OrnamentType
    author: string
    message: string
    slotIndex?: number
    isSecretSanta: boolean
    secretHint?: string
    songTitle?: string
    songUrl?: string
    useVipGlow: boolean
  }) => void
}

const WISH_PROMPTS = [
  'ขอให้ปีหน้าเป็นปีที่ใจดีและเต็มไปด้วยรอยยิ้ม ✨',
  'ขอให้สุขภาพแข็งแรง นอนหลับสบายทุกคืน 🌙',
  'ขอให้สิ่งที่ตั้งใจทำอยู่สำเร็จลุล่วงไปด้วยดี 🎁',
  'สุขสันต์วันคริสต์มาส ขอบคุณที่อยู่ข้างกันเสมอ ❤️',
]

export const HangWishModal: React.FC<HangWishModalProps> = ({
  isOpen,
  treeName,
  isPersonalTree,
  selectedSlot,
  isVip,
  onClose,
  onRequestPickSlot,
  onOpenDonate,
  onSubmit,
}) => {
  const [ornamentType, setOrnamentType] = useState<OrnamentType>('gift-red')
  const [author, setAuthor] = useState('')
  const [isSecretSanta, setIsSecretSanta] = useState(false)
  const [secretHint, setSecretHint] = useState('')
  const [message, setMessage] = useState('')
  const [songTitle, setSongTitle] = useState('')
  const [songUrl, setSongUrl] = useState('')
  const [useVipGlow, setUseVipGlow] = useState(true)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const activeMeta =
    ORNAMENT_OPTIONS.find((o) => o.type === ornamentType) ?? ORNAMENT_OPTIONS[0]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) {
      setError('พิมพ์คำอธิษฐานหรือคำอวยพรสักนิดก่อนห้อยนะ ✨')
      return
    }
    setError('')
    onSubmit({
      ornamentType,
      author,
      message,
      slotIndex: selectedSlot ?? undefined,
      isSecretSanta,
      secretHint: isSecretSanta ? secretHint : undefined,
      songTitle: isVip ? songTitle : undefined,
      songUrl: isVip ? songUrl : undefined,
      useVipGlow: isVip && useVipGlow,
    })
    setMessage('')
    setSecretHint('')
    setSongTitle('')
    setSongUrl('')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#1d1814] to-[#100d0b] border border-amber-200/25 shadow-[0_24px_80px_rgba(0,0,0,0.8)] p-5 sm:p-6 animate-float-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="ปิดหน้าต่าง"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 p-1.5 ${
              isVip && useVipGlow
                ? 'bg-amber-400/20 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                : 'bg-white/8 border-white/15'
            }`}
          >
            <OrnamentIcon type={ornamentType} className="w-full h-full" />
          </div>
          <div>
            <p className="text-xs text-amber-300 font-medium">
              {isPersonalTree ? 'ส่งของขวัญให้ต้นส่วนตัว' : 'ห้อยคำอธิษฐานบนต้นคริสต์มาสยักษ์'}
            </p>
            <h2 className="text-lg sm:text-xl font-semibold text-amber-50 leading-snug">
              {treeName}
            </h2>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Ornament Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-amber-100">
                1. เลือกของตกแต่งที่จะห้อย
              </label>
              <span className="text-[11px] text-amber-300/90">
                {activeMeta.label} • {activeMeta.tagline}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {ORNAMENT_OPTIONS.map((item) => {
                const selected = item.type === ornamentType
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setOrnamentType(item.type)}
                    className={`flex flex-col items-center gap-1 p-2 rounded-2xl border transition cursor-pointer ${
                      selected
                        ? 'bg-amber-400/20 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.22)] scale-[1.03]'
                        : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/25'
                    }`}
                  >
                    <OrnamentIcon type={item.type} className="w-10 h-10" />
                    <span className="text-[10px] text-slate-200 truncate w-full text-center">
                      {item.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Branch Slot Indicator */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 text-xs text-slate-200">
              <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                {selectedSlot !== null
                  ? `เลือกห้อยที่กิ่งหมายเลข #${selectedSlot + 1}`
                  : 'ตำแหน่งห้อย: เลือกกิ่งว่างให้อัตโนมัติ'}
              </span>
            </div>
            <button
              type="button"
              onClick={onRequestPickSlot}
              className="text-xs font-medium text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer shrink-0"
            >
              เลือกจุดบนต้นเอง
            </button>
          </div>

          {/* Author OR Secret Santa Hint Mode */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="wish-author" className="text-sm font-medium text-amber-100">
                2. {isSecretSanta ? 'ทิ้งคำใบ้ (โหมดซานต้าปริศนา)' : 'ชื่อผู้ห้อย (ไม่บังคับ)'}
              </label>
              <button
                type="button"
                onClick={() => setIsSecretSanta((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                  isSecretSanta
                    ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                }`}
              >
                <EyeOff className="w-3 h-3" />
                <span>{isSecretSanta ? 'ซ่อนชื่อเปิดอยู่ 🕵️' : 'ซ่อนชื่อ + ใส่คำใบ้'}</span>
              </button>
            </div>

            {isSecretSanta ? (
              <input
                id="wish-author"
                type="text"
                maxLength={60}
                value={secretHint}
                onChange={(e) => setSecretHint(e.target.value)}
                placeholder="เช่น เพื่อนโต๊ะข้างๆ, คนที่ชอบดื่มชาเขียว 🍵"
                className="w-full px-4 py-2.5 rounded-xl bg-black/50 border border-amber-300/40 text-sm text-amber-50 placeholder:text-slate-400 focus:outline-none focus:border-amber-300"
              />
            ) : (
              <input
                id="wish-author"
                type="text"
                maxLength={32}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="เช่น มิ้นต์, ซานต้าฝึกหัด หรือปล่อยว่างเพื่อไม่ระบุชื่อ"
                className="w-full px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70"
              />
            )}
          </div>

          {/* Wish Message */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="wish-message" className="text-sm font-medium text-amber-100">
                3. เขียนคำอธิษฐาน / คำอวยพร
              </label>
              <span className="text-xs text-slate-400">{message.length}/240</span>
            </div>
            <textarea
              id="wish-message"
              rows={3}
              maxLength={240}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value)
                if (error) setError('')
              }}
              placeholder={
                isPersonalTree
                  ? 'เขียนคำอวยพรหรือความในใจถึงเจ้าของต้นคริสต์มาสนี้ได้เลย...'
                  : 'ขอพรวันคริสต์มาสให้ตัวเองหรือส่งกำลังใจดีๆ ให้คนที่ผ่านมาอ่าน...'
              }
              className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 text-sm font-hand text-amber-50 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:border-amber-300/70 resize-none"
            />
            {error && <p className="mt-1.5 text-xs text-rose-300">{error}</p>}

            <div className="mt-2 flex flex-wrap gap-1.5">
              {WISH_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setMessage(prompt)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 hover:bg-amber-400/15 border border-white/10 hover:border-amber-300/40 text-slate-300 hover:text-amber-100 transition cursor-pointer"
                >
                  + {prompt.slice(0, 24)}...
                </button>
              ))}
            </div>
          </div>

          {/* VIP Special Perks Section: Glowing Aura + Song Dedicate */}
          <div className="rounded-2xl bg-gradient-to-br from-amber-500/10 to-yellow-500/5 border border-amber-300/30 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                <Crown className="w-4 h-4 text-amber-300" />
                <span>สิทธิ์พิเศษ Santa Supporter VIP</span>
              </div>
              {!isVip && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenDonate()
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-semibold hover:brightness-105 transition cursor-pointer"
                >
                  ปลดล็อกด้วยโดเนท ☕
                </button>
              )}
            </div>

            {isVip ? (
              <>
                <label className="flex items-center gap-2.5 text-xs text-amber-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useVipGlow}
                    onChange={(e) => setUseVipGlow(e.target.checked)}
                    className="accent-amber-400 w-4 h-4 rounded cursor-pointer"
                  />
                  <span>เปิดออร่าทองเรืองแสง + การ์ดกรอบทอง VIP ✨</span>
                </label>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-200/90">
                    <Music className="w-3.5 h-3.5" />
                    <span>แนบเพลงแทนใจ (Spotify / YouTube — ไม่บังคับ)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={48}
                      value={songTitle}
                      onChange={(e) => setSongTitle(e.target.value)}
                      placeholder="ชื่อเพลง เช่น Last Christmas"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/12 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70"
                    />
                    <input
                      type="url"
                      value={songUrl}
                      onChange={(e) => setSongUrl(e.target.value)}
                      placeholder="วางลิงก์ Spotify / YouTube"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/12 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70"
                    />
                  </div>
                </div>
              </>
            ) : (
              <p className="text-[11px] text-amber-100/75 leading-relaxed">
                โดเนทสนับสนุนซานต้าเพื่อปลดล็อก <strong>ของห้อยออร่าทองเรืองแสง</strong>,{' '}
                <strong>การ์ดคำอธิษฐานกรอบทอง</strong> และ <strong>แนบเพลง Spotify/YouTube</strong> ในของขวัญได้เลย!
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-300 hover:brightness-105 active:scale-[0.99] text-slate-950 font-bold text-sm sm:text-base shadow-[0_10px_30px_rgba(251,191,36,0.35)] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
            <span>ห้อยของขวัญขึ้นต้นคริสต์มาสยักษ์</span>
          </button>
        </form>
      </div>
    </div>
  )
}
