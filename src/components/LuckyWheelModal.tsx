import React, { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw, Ticket, TreePine, X } from 'lucide-react'
import type { WishItem } from '../types/christmas'
import { parseEntries, randomIndex, spinTo } from '../utils/luckyWheel'

const STORAGE_KEY = 'wishpine_lucky_wheel'
const SPIN_MS = 5200
const COLORS = ['#a4212b', '#1f6b47', '#d39a2c', '#24507a']
const MAX_LABELS = 60

interface Drawn {
  name: string
  removed: boolean
}

interface Saved {
  text: string
  removeWinner: boolean
  drawn: Drawn[]
}

function loadSaved(): Saved {
  const empty: Saved = { text: '', removeWinner: true, drawn: [] }
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') }
  } catch {
    return empty
  }
}

function slicePath(index: number, count: number) {
  const point = (i: number) => {
    const a = (i / count) * Math.PI * 2
    return `${100 * Math.sin(a)} ${-100 * Math.cos(a)}`
  }
  return `M0 0L${point(index)}A100 100 0 ${count === 1 ? 1 : 0} 1 ${point(index + 1)}Z`
}

/** The last slice touches the first one, so it must not repeat its colour. */
function sliceColor(index: number, count: number) {
  const clash = index === count - 1 && index % COLORS.length === 0
  return COLORS[clash ? 2 : index % COLORS.length]
}

function shorten(name: string) {
  const chars = Array.from(name)
  return chars.length > 14 ? `${chars.slice(0, 13).join('')}…` : name
}

interface LuckyWheelModalProps {
  wishes: WishItem[]
  onClose: () => void
  onWin: () => void
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({ wishes, onClose, onWin }) => {
  const [saved, setSaved] = useState(loadSaved)
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState<string | null>(null)
  const timer = useRef(0)

  const { text, removeWinner, drawn } = saved
  const entries = useMemo(() => parseEntries(text), [text])
  const update = (patch: Partial<Saved>) => setSaved((s) => ({ ...s, ...patch }))

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    } catch {
      // storage full or blocked: the wheel still works, it just forgets the list
    }
  }, [saved])

  // Secret Santa givers stay secret
  const newTreeNames = [
    ...new Set(wishes.filter((w) => !w.isSecretSanta).map((w) => w.author.trim())),
  ].filter((name) => name && !entries.includes(name) && !drawn.some((d) => d.name === name))

  const handleSpin = () => {
    if (spinning || entries.length === 0) return
    const index = randomIndex(entries.length)
    const name = entries[index]
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setWinner(null)
    setSpinning(true)
    setRotation((r) => spinTo(r, index, entries.length, 0.15 + Math.random() * 0.7))
    timer.current = window.setTimeout(
      () => {
        setSpinning(false)
        setWinner(name)
        update({
          text: removeWinner ? entries.filter((_, i) => i !== index).join('\n') : text,
          drawn: [...drawn, { name, removed: removeWinner }],
        })
        onWin()
      },
      calm ? 300 : SPIN_MS + 250,
    )
  }

  const handleReset = () => {
    const back = drawn.filter((d) => d.removed).map((d) => d.name)
    setWinner(null)
    update({ text: [...entries, ...back].join('\n'), drawn: [] })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
      onClick={spinning ? undefined : onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wheel-title"
        className="relative w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#1e1916] to-[#110e0c] border border-amber-200/20 shadow-[0_24px_70px_rgba(0,0,0,0.75)] p-4 sm:p-6 animate-float-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="ปิดหน้าต่าง"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="wheel-title" className="text-lg sm:text-xl font-semibold text-white pr-10 mb-4">
          วงล้อจับสลาก 🎡
        </h2>

        <div className="grid sm:grid-cols-2 gap-5">
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-full max-w-[320px] aspect-square">
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-x-[13px] border-x-transparent border-t-[24px] border-t-amber-100 drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]" />
              {/* Clips the turning square's corners, which would make the dialog scroll sideways */}
              <div className="w-full h-full overflow-hidden">
                <svg
                  viewBox="-104 -104 208 208"
                  className="w-full h-full"
                  role="img"
                  aria-label={`วงล้อ ${entries.length} ชื่อ`}
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.75, 0.1, 1)` : 'none',
                    willChange: 'transform',
                  }}
                >
                  <circle r="102" fill="#2a211b" stroke="#f3cf7a" strokeWidth="3" />
                  {entries.length === 1 && <circle r="100" fill={COLORS[0]} />}
                  {entries.length > 1 &&
                    entries.map((_, i) => (
                      <path key={i} d={slicePath(i, entries.length)} fill={sliceColor(i, entries.length)} />
                    ))}
                  {entries.length <= MAX_LABELS &&
                    entries.map((name, i) => (
                      <text
                        key={i}
                        x="94"
                        textAnchor="end"
                        dominantBaseline="central"
                        fill="#fff8ee"
                        fontWeight="600"
                        fontSize={Math.min(10, 420 / entries.length)}
                        transform={`rotate(${((i + 0.5) * 360) / entries.length - 90})`}
                      >
                        {shorten(name)}
                      </text>
                    ))}
                  <circle r="13" fill="#fff3d0" stroke="#d39a2c" strokeWidth="3" />
                </svg>
              </div>

              {entries.length === 0 && !winner && (
                <p className="absolute inset-0 flex items-center justify-center pb-24 text-sm text-amber-100/85">
                  ใส่รายชื่อก่อนนะ
                </p>
              )}

              <div aria-live="polite">
                {winner && (
                  <button
                    type="button"
                    onClick={() => setWinner(null)}
                    className="absolute inset-0 z-20 rounded-full bg-[#140d0a]/93 border-4 border-amber-300 flex flex-col items-center justify-center gap-1 p-8 text-center cursor-pointer animate-float-up"
                  >
                    <span className="text-sm text-amber-200">🎉 ผู้โชคดีคือ</span>
                    <span className="text-2xl sm:text-3xl font-bold text-white break-words max-w-full line-clamp-3">
                      {winner}
                    </span>
                    <span className="text-xs text-slate-300 mt-2">แตะเพื่อดูวงล้อ</span>
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSpin}
              disabled={spinning || entries.length === 0}
              className="w-full max-w-[320px] py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-bold disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {spinning ? 'กำลังหมุน...' : drawn.length > 0 ? 'หมุนต่อ' : 'หมุนวงล้อ'}
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="wheel-names" className="block text-sm font-medium text-amber-100 mb-1.5">
                รายชื่อ ({entries.length}) ใส่บรรทัดละชื่อ
              </label>
              <textarea
                id="wheel-names"
                rows={6}
                value={text}
                disabled={spinning}
                onChange={(e) => {
                  setWinner(null)
                  update({ text: e.target.value })
                }}
                placeholder={'มิ้นต์\nเจมส์\nปันปัน'}
                className="w-full px-4 py-2.5 rounded-xl bg-black/45 border border-white/15 text-base sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70 disabled:opacity-60 resize-none"
              />
            </div>

            {newTreeNames.length > 0 && (
              <button
                type="button"
                disabled={spinning}
                onClick={() => {
                  setWinner(null)
                  update({ text: [...entries, ...newTreeNames].join('\n') })
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-300/35 text-xs font-medium text-emerald-100 flex items-center justify-center gap-1.5 disabled:opacity-50 transition cursor-pointer"
              >
                <TreePine className="w-4 h-4" />
                <span>เพิ่มชื่อคนที่ห้อยของขวัญบนต้นนี้ ({newTreeNames.length})</span>
              </button>
            )}

            <label className="flex items-center gap-2.5 text-sm text-amber-50 cursor-pointer">
              <input
                type="checkbox"
                checked={removeWinner}
                disabled={spinning}
                onChange={(e) => update({ removeWinner: e.target.checked })}
                className="accent-amber-400 w-4 h-4 cursor-pointer"
              />
              <span>เอาชื่อที่ได้แล้วออก จะได้ไม่ซ้ำ</span>
            </label>

            {drawn.length > 0 && (
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-medium text-amber-100 flex items-center gap-1.5">
                    <Ticket className="w-4 h-4 text-amber-300" />
                    <span>ผลที่ออกแล้ว</span>
                  </span>
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={handleReset}
                    className="p-1 text-xs text-amber-200 hover:text-white flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>เริ่มใหม่</span>
                  </button>
                </div>
                <ol className="max-h-36 overflow-y-auto space-y-1 text-sm text-white list-decimal list-inside">
                  {drawn.map((d, i) => (
                    <li key={i} className="break-words">
                      {d.name}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
