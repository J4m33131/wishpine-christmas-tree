import React, { useMemo } from 'react'
import {
  Camera,
  ExternalLink,
  Heart,
  Lock,
  Music,
  Shuffle,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react'
import { ORNAMENT_OPTIONS, type WishItem } from '../types/christmas'
import { parseSongUrl } from '../utils/songEmbed'
import { OrnamentIcon } from './OrnamentIcon'

interface WishDetailModalProps {
  wish: WishItem | null
  isLocked: boolean
  hasHearted: boolean
  hasSparkled: boolean
  onClose: () => void
  onReact: (wishId: string, kind: 'hearts' | 'sparkles') => void
  onShareStory?: (wish: WishItem) => void
  onNextRandom?: () => void
  onTogglePreviewUnlock?: () => void
  canPreviewUnlock?: boolean
}

function formatThaiDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

export const WishDetailModal: React.FC<WishDetailModalProps> = ({
  wish,
  isLocked,
  hasHearted,
  hasSparkled,
  onClose,
  onReact,
  onShareStory,
  onNextRandom,
  onTogglePreviewUnlock,
  canPreviewUnlock = false,
}) => {
  const parsedSong = useMemo(
    () => (wish ? parseSongUrl(wish.songUrl, wish.songTitle) : null),
    [wish],
  )

  if (!wish) return null

  const ornamentMeta = ORNAMENT_OPTIONS.find((o) => o.type === wish.ornamentType)
  const hasGoldHighlight = Boolean(wish.isVip)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] animate-float-up ${
          hasGoldHighlight
            ? 'bg-gradient-to-b from-[#2a2013] via-[#1a140d] to-[#110d09] border-2 border-amber-300/75 shadow-[0_0_50px_rgba(251,191,36,0.28)]'
            : 'bg-gradient-to-b from-[#1e1a17] to-[#100e0d] border border-amber-200/25'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top festive glow header */}
        <div
          className={`relative pt-6 pb-4 px-5 sm:px-6 text-center ${
            hasGoldHighlight
              ? 'bg-gradient-to-b from-amber-400/25 via-amber-300/5 to-transparent'
              : 'bg-gradient-to-b from-amber-300/12 via-transparent to-transparent'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="ปิดการ์ดคำอธิษฐาน"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className={`mx-auto w-20 h-20 sm:w-24 sm:h-24 rounded-3xl flex items-center justify-center p-2 mb-2.5 ${
              hasGoldHighlight
                ? 'bg-black/50 border-2 border-amber-300/70 shadow-[0_0_36px_rgba(251,191,36,0.45)]'
                : 'bg-black/45 border border-amber-200/30 shadow-[0_0_26px_rgba(255,209,102,0.18)]'
            }`}
          >
            <OrnamentIcon type={wish.ornamentType} className="w-full h-full" />
          </div>

          <div className="flex items-center justify-center gap-1.5 flex-wrap mb-1.5">
            <span className="inline-block px-3 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-[11px] text-amber-200">
              {ornamentMeta?.label ?? 'ของขวัญคริสต์มาส'}
            </span>
          </div>

          <h3 className="text-lg font-semibold text-white">จาก: {wish.author}</h3>

          {wish.isSecretSanta && wish.secretHint && (
            <p className="mt-1 inline-block px-3 py-1 rounded-full bg-orange-400/15 border border-orange-300/35 text-xs text-orange-200">
              🕵️ คำใบ้: {wish.secretHint}
            </p>
          )}

          <p className="text-xs text-slate-400 mt-1">{formatThaiDate(wish.createdAt)}</p>
        </div>

        {/* Body */}
        <div className="px-5 sm:px-6 pb-5 sm:pb-6 space-y-4">
          {isLocked ? (
            <div className="rounded-2xl bg-black/55 border border-amber-300/30 p-5 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-full bg-amber-400/15 flex items-center justify-center">
                <Lock className="w-6 h-6 text-amber-300" />
              </div>
              <p className="text-sm font-medium text-amber-100">
                ของขวัญชิ้นนี้ถูกผนึกไว้สำหรับวันคริสต์มาส! 🎄
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                เจ้าของต้นตั้งค่าให้เปิดอ่านข้อความได้พร้อมกันในวันที่ 25 ธันวาคม
              </p>
              {canPreviewUnlock && onTogglePreviewUnlock && (
                <button
                  type="button"
                  onClick={onTogglePreviewUnlock}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-xs font-medium text-amber-200 transition cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>พรีวิวเปิดอ่านเลย (โหมดทดสอบ)</span>
                </button>
              )}
            </div>
          ) : (
            <>
              <div
                className={`relative rounded-2xl p-5 shadow-inner ${
                  hasGoldHighlight
                    ? 'bg-gradient-to-b from-[#FFFDF5] to-[#FEF5DC] text-slate-800 border-2 border-amber-300/80'
                    : 'bg-[#FFFDF7]/95 text-slate-800 border border-amber-200/60'
                }`}
              >
                <span className="absolute -top-3 left-4 text-3xl text-amber-500/70 font-serif select-none">
                  “
                </span>
                <p className="font-hand text-base sm:text-lg leading-relaxed whitespace-pre-wrap text-slate-800 pt-1">
                  {wish.message}
                </p>
                <span className="block text-right text-xs text-amber-700/75 mt-3 font-medium">
                  — Merry Christmas ✨
                </span>
              </div>

              {/* Embedded Playable Song Player (YouTube Autoplay / Spotify Mini / Direct Audio) */}
              {parsedSong && (
                <div className="rounded-2xl bg-black/45 border border-emerald-400/35 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-emerald-400/20 flex items-center justify-center shrink-0">
                        <Music className="w-3.5 h-3.5 text-emerald-300" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] text-emerald-300 font-medium leading-none">
                          {parsedSong.kind === 'youtube'
                            ? 'กำลังเล่นเพลงแทนใจ (YouTube)'
                            : parsedSong.kind === 'spotify'
                              ? 'เพลงแทนใจ (Spotify)'
                              : 'เพลงแทนใจที่แนบมา'}
                        </p>
                        <p className="text-xs font-semibold text-emerald-50 truncate mt-0.5">
                          {wish.songTitle || 'เพลงแทนใจคริสต์มาส'}
                        </p>
                      </div>
                    </div>
                    <a
                      href={parsedSong.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-emerald-200 transition shrink-0"
                      title="เปิดในแอปต้นทาง"
                      aria-label="เปิดเพลงในแอปต้นทาง"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {parsedSong.kind === 'youtube' && (
                    <div className="w-full aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
                      <iframe
                        key={wish.id}
                        src={parsedSong.embedUrl}
                        title={wish.songTitle || 'YouTube song player'}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    </div>
                  )}

                  {parsedSong.kind === 'spotify' && (
                    <iframe
                      key={wish.id}
                      src={parsedSong.embedUrl}
                      title={wish.songTitle || 'Spotify player'}
                      height="80"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="w-full rounded-xl border-0"
                    />
                  )}

                  {parsedSong.kind === 'audio' && (
                    <audio
                      key={wish.id}
                      src={parsedSong.src}
                      autoPlay
                      controls
                      playsInline
                      className="w-full h-9"
                    />
                  )}
                </div>
              )}
            </>
          )}

          {/* Reactions, Share Story & Next Random */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onReact(wish.id, 'hearts')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-medium transition cursor-pointer ${
                  hasHearted
                    ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                    : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${hasHearted ? 'fill-rose-400 text-rose-400' : ''}`}
                />
                <span>{wish.hearts}</span>
              </button>

              <button
                type="button"
                onClick={() => onReact(wish.id, 'sparkles')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-medium transition cursor-pointer ${
                  hasSparkled
                    ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                    : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                }`}
              >
                <Sparkles className={`w-3.5 h-3.5 ${hasSparkled ? 'text-amber-300' : ''}`} />
                <span>{wish.sparkles}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {!isLocked && onShareStory && (
                <button
                  type="button"
                  onClick={() => onShareStory(wish)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-amber-400/18 hover:bg-amber-400/30 border border-amber-300/45 text-xs font-medium text-amber-100 transition cursor-pointer"
                  title="บันทึกการ์ดคำอธิษฐานนี้ลง IG Story"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>ลง Story</span>
                </button>
              )}

              {onNextRandom && (
                <button
                  type="button"
                  onClick={onNextRandom}
                  className="p-2 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 text-amber-200 transition cursor-pointer"
                  title="สุ่มอ่านคำอธิษฐานชิ้นอื่น"
                  aria-label="สุ่มอ่านคำอธิษฐานชิ้นอื่น"
                >
                  <Shuffle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
