import React, { useState } from 'react'
import { Lock, Sparkles, TreePine, X } from 'lucide-react'
import {
  SCENE_BACKGROUNDS,
  type SceneId,
  TREE_THEMES,
  type TreeThemeId,
} from '../types/christmas'

interface CreateTreeModalProps {
  isOpen: boolean
  onClose: () => void
  onCreate: (data: {
    ownerName: string
    name: string
    greeting: string
    theme: TreeThemeId
    scene: SceneId
    unlockOnChristmas: boolean
  }) => void
}

export const CreateTreeModal: React.FC<CreateTreeModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const [ownerName, setOwnerName] = useState('')
  const [treeName, setTreeName] = useState('')
  const [greeting, setGreeting] = useState('')
  const [theme, setTheme] = useState<TreeThemeId>('classic-pine')
  const [scene, setScene] = useState<SceneId>('fireplace')
  const [unlockOnChristmas, setUnlockOnChristmas] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ownerName.trim()) {
      setError('กรุณาใส่ชื่อของคุณก่อนนะ 🎄')
      return
    }
    const finalName = treeName.trim() || `ต้นคริสต์มาสของ ${ownerName.trim()}`
    onCreate({
      ownerName: ownerName.trim(),
      name: finalName,
      greeting:
        greeting.trim() ||
        `มาช่วยตกแต่งและห้อยคำอวยพรบนต้นคริสต์มาสของ ${ownerName.trim()} กันนะ ✨`,
      theme,
      scene,
      unlockOnChristmas,
    })
    setOwnerName('')
    setTreeName('')
    setGreeting('')
    setTheme('classic-pine')
    setScene('fireplace')
    setUnlockOnChristmas(false)
    setError('')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#1e1916] to-[#110e0c] border border-amber-200/20 shadow-[0_24px_70px_rgba(0,0,0,0.75)] p-4 sm:p-6 animate-float-up"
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

        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center">
            <TreePine className="w-6 h-6 text-emerald-300" />
          </div>
          <div>
            <p className="text-xs text-emerald-300 font-medium">สร้างต้นคริสต์มาสส่วนตัว</p>
            <h2 className="text-lg sm:text-xl font-semibold text-white">
              ชวนเพื่อนๆ มาห้อยของขวัญให้คุณ 🎁
            </h2>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="owner-name" className="block text-sm font-medium text-amber-100 mb-1.5">
                ชื่อของคุณ *
              </label>
              <input
                id="owner-name"
                type="text"
                maxLength={28}
                value={ownerName}
                onChange={(e) => {
                  setOwnerName(e.target.value)
                  if (error) setError('')
                }}
                placeholder="เช่น มิ้นต์, เจมส์"
                className="w-full px-4 py-2.5 rounded-xl bg-black/45 border border-white/15 text-base sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70"
              />
              {error && <p className="mt-1 text-xs text-rose-300">{error}</p>}
            </div>

            <div>
              <label htmlFor="tree-name" className="block text-sm font-medium text-amber-100 mb-1.5">
                ชื่อต้นคริสต์มาส
              </label>
              <input
                id="tree-name"
                type="text"
                maxLength={40}
                value={treeName}
                onChange={(e) => setTreeName(e.target.value)}
                placeholder={
                  ownerName.trim()
                    ? `ต้นคริสต์มาสของ ${ownerName.trim()}`
                    : 'เช่น ต้นสนแห่งความฝัน'
                }
                className="w-full px-4 py-2.5 rounded-xl bg-black/45 border border-white/15 text-base sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tree-greeting" className="block text-sm font-medium text-amber-100 mb-1.5">
              ข้อความทักทายเพื่อนๆ
            </label>
            <textarea
              id="tree-greeting"
              rows={2}
              maxLength={140}
              value={greeting}
              onChange={(e) => setGreeting(e.target.value)}
              placeholder="เช่น ปีนี้ขอบคุณทุกคนมากเลย มาห้อยของขวัญเขียนอะไรทิ้งไว้ให้หน่อยนะ 🎄"
              className="w-full px-4 py-2.5 rounded-xl bg-black/45 border border-white/15 text-base sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70 resize-none"
            />
          </div>

          {/* Scene Background Picker */}
          <div>
            <label className="block text-sm font-medium text-amber-100 mb-2">
              เลือกฉากหลัง / บรรยากาศห้อง
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(Object.keys(SCENE_BACKGROUNDS) as SceneId[]).map((sid) => {
                const s = SCENE_BACKGROUNDS[sid]
                const selected = scene === sid
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setScene(sid)}
                    className={`relative overflow-hidden rounded-2xl border text-left h-20 transition cursor-pointer group ${
                      selected
                        ? 'border-amber-300 ring-2 ring-amber-300/30'
                        : 'border-white/15 hover:border-white/35'
                    }`}
                  >
                    <img
                      src={s.imageSrc}
                      alt={s.label}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                    <div className="relative h-full p-2.5 flex flex-col justify-end">
                      <p className="text-xs font-semibold text-amber-50">{s.label}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tree Style Picker */}
          <div>
            <label className="block text-sm font-medium text-amber-100 mb-2">
              เลือกสไตล์ต้นคริสต์มาส
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(Object.keys(TREE_THEMES) as TreeThemeId[]).map((id) => {
                const t = TREE_THEMES[id]
                const selected = theme === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTheme(id)}
                    className={`text-left p-2.5 rounded-2xl border transition cursor-pointer ${
                      selected
                        ? 'bg-amber-400/15 border-amber-300 ring-2 ring-amber-300/20'
                        : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/30"
                        style={{ backgroundColor: t.foliageLight }}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: t.lightColors[0] }}
                      />
                    </div>
                    <p className="text-xs font-semibold text-white">{t.label}</p>
                    <p className="text-[10px] text-slate-300 mt-0.5 leading-snug line-clamp-2">
                      {t.description}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Unlock on Dec 25 toggle */}
          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition">
            <input
              type="checkbox"
              checked={unlockOnChristmas}
              onChange={(e) => setUnlockOnChristmas(e.target.checked)}
              className="mt-1 accent-amber-400 w-4 h-4 rounded cursor-pointer"
            />
            <div className="flex-1">
              <div className="flex items-center gap-1.5 text-sm font-medium text-amber-100">
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>ล็อกข้อความไว้เปิดอ่านวันที่ 25 ธ.ค.</span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                เก็บเซอร์ไพรส์ไว้แกะพร้อมกันวันคริสต์มาส (สามารถกดพรีวิวทดสอบเปิดอ่านได้)
              </p>
            </div>
          </label>

          <button
            type="submit"
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 hover:brightness-105 text-slate-950 font-semibold text-sm sm:text-base shadow-[0_10px_30px_rgba(52,211,153,0.3)] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
            <span>สร้างต้นคริสต์มาสของฉันเลย!</span>
          </button>
        </form>
      </div>
    </div>
  )
}
