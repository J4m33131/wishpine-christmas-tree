import React, { useEffect, useRef, useState } from 'react'
import { DoorOpen, RotateCcw, Sparkles, TrainFront, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react'
import { createTreeScene, type TreeScene } from '../three/treeScene'
import type { SnowStyle, TreeThemeId, WishItem } from '../types/christmas'
import { startTrainSound, stopTrainSound } from '../utils/trainSound'
import type { ChristmasTreeProps } from './ChristmasTree'
import { OrnamentIcon } from './OrnamentIcon'

export interface TreeStage3DProps extends ChristmasTreeProps {
  themeId: TreeThemeId
  backdropUrl: string
  outdoors: boolean
  snowStyle: SnowStyle
  paused: boolean
  riding: boolean
  onRidingChange: (riding: boolean) => void
  onUnsupported: () => void
}

const WISH_SECONDS = 9

export const TreeStage3D: React.FC<TreeStage3DProps> = (props) => {
  const {
    wishes,
    themeId,
    backdropUrl,
    outdoors,
    snowStyle,
    paused,
    riding,
    pickMode = false,
    lockedMessages = false,
    highlightedWishId = null,
    onSelectWish,
    onRidingChange,
  } = props
  const hostRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<TreeScene | null>(null)
  const propsRef = useRef(props)
  const [zoom, setZoom] = useState(1)
  const [soundOn, setSoundOn] = useState(true)
  const [wishIndex, setWishIndex] = useState(0)

  useEffect(() => {
    propsRef.current = props
  })

  // Must stay the first scene effect: the ones below push props into the scene it creates
  useEffect(() => {
    if (!hostRef.current) return
    try {
      sceneRef.current = createTreeScene(hostRef.current, {
        onWish: (w) => propsRef.current.onSelectWish(w),
        onSlot: (s) => propsRef.current.onSelectSlot?.(s),
        onStar: () => propsRef.current.onStarClick?.(),
        onTrain: () => propsRef.current.onRidingChange(true),
        onZoom: (z) => {
          setZoom(z)
          propsRef.current.onZoomChange?.(z)
        },
      })
    } catch {
      propsRef.current.onUnsupported()
    }
    return () => {
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [])

  useEffect(() => sceneRef.current?.setTheme(themeId), [themeId])
  useEffect(() => sceneRef.current?.setBackdrop(backdropUrl, outdoors), [backdropUrl, outdoors])
  useEffect(() => sceneRef.current?.setSnow(snowStyle), [snowStyle])
  useEffect(() => sceneRef.current?.setWishes(wishes, lockedMessages), [wishes, lockedMessages])
  useEffect(() => sceneRef.current?.setPickMode(pickMode), [pickMode])
  useEffect(() => sceneRef.current?.setHighlight(highlightedWishId), [highlightedWishId])
  useEffect(() => sceneRef.current?.setPaused(paused), [paused])
  useEffect(() => sceneRef.current?.setRiding(riding), [riding])

  useEffect(() => {
    if (!riding || !soundOn || paused) return
    const sync = () => (document.hidden ? stopTrainSound() : startTrainSound())
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      stopTrainSound()
    }
  }, [riding, soundOn, paused])

  useEffect(() => {
    if (!riding || paused) return
    const timer = window.setInterval(() => setWishIndex((i) => i + 1), WISH_SECONDS * 1000)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onRidingChange(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [riding, paused, onRidingChange])

  const passing: WishItem | undefined = wishes.length ? wishes[wishIndex % wishes.length] : undefined
  const roundButton =
    'p-2.5 rounded-full bg-black/70 border border-amber-200/30 text-amber-100 hover:bg-black/85 transition cursor-pointer'

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      <div ref={hostRef} className="absolute inset-0" />
      {/* Remounts on every boarding or alighting, which replays the fade */}
      <div key={String(riding)} className="absolute inset-0 bg-[#060910] pointer-events-none animate-scene-fade" />

      {pickMode && (
        <div className="absolute top-10 sm:top-3 left-1/2 -translate-x-1/2 z-30 w-max max-w-[92vw] px-4 py-2 rounded-full bg-amber-400 text-slate-950 font-semibold text-xs sm:text-sm flex items-center gap-2 shadow-lg">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>หมุนต้นไม้ แล้วแตะวงกลมทองเพื่อเลือกกิ่ง</span>
        </div>
      )}

      {!riding && (
        <>
          <div className="absolute right-2.5 bottom-20 sm:right-5 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 z-30 flex flex-col items-center gap-1 p-1 sm:p-1.5 rounded-2xl bg-black/65 border border-amber-200/25">
            <button
              type="button"
              onClick={() => sceneRef.current?.zoomBy(1.25)}
              className="p-2 rounded-xl text-amber-100 hover:bg-white/15 transition cursor-pointer"
              aria-label="ซูมเข้า"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <span className="px-1.5 text-[10px] font-semibold text-amber-200 tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => sceneRef.current?.zoomBy(0.8)}
              className="p-2 rounded-xl text-amber-100 hover:bg-white/15 transition cursor-pointer"
              aria-label="ซูมออก"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => sceneRef.current?.resetView()}
              className="p-2 rounded-xl border-t border-white/15 text-amber-300 hover:bg-white/15 transition cursor-pointer"
              aria-label="รีเซ็ตมุมมอง"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {!pickMode && (
            <button
              type="button"
              onClick={() => onRidingChange(true)}
              className="absolute bottom-20 left-2.5 sm:left-5 sm:bottom-24 z-20 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#7d1a20] hover:bg-[#96222a] border border-amber-300/60 text-amber-50 text-xs sm:text-sm font-semibold shadow-lg transition cursor-pointer whitespace-nowrap"
            >
              <TrainFront className="w-4 h-4 text-amber-300" />
              <span>นั่งรถไฟ</span>
            </button>
          )}
        </>
      )}

      {riding && (
        <>
          <div className="absolute top-3 right-3 z-30 flex gap-2">
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className={roundButton}
              aria-label={soundOn ? 'ปิดเสียงรถไฟ' : 'เปิดเสียงรถไฟ'}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onRidingChange(false)}
              className={`${roundButton} flex items-center gap-1.5 px-3.5 text-xs font-semibold`}
            >
              <DoorOpen className="w-4 h-4" />
              <span>ลงจากรถไฟ</span>
            </button>
          </div>

          {passing && (
            <button
              key={passing.id}
              type="button"
              onClick={() => onSelectWish(passing)}
              className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] inset-x-0 mx-auto z-30 w-[min(92vw,28rem)] flex items-center gap-3 p-3 rounded-2xl bg-black/70 border border-amber-200/30 text-left animate-float-up cursor-pointer"
            >
              <OrnamentIcon type={passing.ornamentType} className="w-10 h-10 shrink-0" />
              <span className="min-w-0">
                <span className="block font-hand text-sm text-amber-50 line-clamp-2">
                  {lockedMessages ? 'ของขวัญปิดผนึก รอเปิดพร้อมกัน 25 ธ.ค.' : passing.message}
                </span>
                <span className="block text-[11px] text-amber-200/80 truncate">
                  — {passing.isSecretSanta ? '🕵️ ซานต้าปริศนา' : passing.author}
                </span>
              </span>
            </button>
          )}
        </>
      )}
    </div>
  )
}
