import React, { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Coffee, Heart, X } from 'lucide-react'
import { DONATE_CONFIG, DONATION_TIERS } from '../config/donate'
import { generatePromptPayPayload } from '../utils/promptpay'

interface DonateModalProps {
  isOpen: boolean
  onClose: () => void
  onThankYou: (amount: number) => void
}

export const DonateModal: React.FC<DonateModalProps> = ({
  isOpen,
  onClose,
  onThankYou,
}) => {
  const [selectedAmount, setSelectedAmount] = useState<number>(39)
  const [customAmount, setCustomAmount] = useState<string>('')
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  const effectiveAmount =
    customAmount.trim() && Number(customAmount) > 0
      ? Math.min(99999, Number(customAmount))
      : selectedAmount

  useEffect(() => {
    if (!isOpen || DONATE_CONFIG.STATIC_QR_IMAGE_URL) return
    let active = true
    const payload = generatePromptPayPayload(DONATE_CONFIG.PROMPTPAY_ID, effectiveAmount)
    QRCode.toDataURL(payload, {
      width: 300,
      margin: 2,
      color: { dark: '#0B132B', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isOpen, effectiveAmount])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#201914] via-[#15110e] to-[#0f0c0a] border border-amber-300/30 shadow-[0_24px_80px_rgba(0,0,0,0.85)] p-5 animate-float-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="ปิดหน้าต่างโดเนท"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4 pr-8">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center shadow-lg shadow-amber-500/25 shrink-0">
            <Coffee className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-amber-50 leading-tight">
              โดเนทสนับสนุนเว็บ ☕
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              ช่วยค่าเซิร์ฟเวอร์และเป็นกำลังใจให้ผู้พัฒนาครับ
            </p>
          </div>
        </div>

        {/* Amount Tier Buttons */}
        <div className="space-y-2.5 mb-4">
          <div className="grid grid-cols-3 gap-2">
            {DONATION_TIERS.map((tier) => {
              const active = !customAmount.trim() && selectedAmount === tier.amount
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => {
                    setSelectedAmount(tier.amount)
                    setCustomAmount('')
                  }}
                  className={`relative p-2.5 rounded-2xl border text-center transition cursor-pointer ${
                    active
                      ? 'bg-amber-400/25 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.22)]'
                      : 'bg-white/5 border-white/12 hover:bg-white/10'
                  }`}
                >
                  <span className="text-lg block">{tier.emoji}</span>
                  <span className="text-sm font-bold text-amber-100 block mt-0.5">
                    ฿{tier.amount}
                  </span>
                  <span className="text-[10px] text-slate-300 line-clamp-1">
                    {tier.title}
                  </span>
                </button>
              )
            })}
          </div>

          <input
            type="number"
            min={1}
            max={99999}
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            placeholder="หรือระบุยอดเอง (บาท)"
            className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 text-base sm:text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70"
          />
        </div>

        {/* Clean PromptPay QR Only (no name / no repeated amount text below) */}
        <div className="rounded-2xl bg-white overflow-hidden text-center shadow-xl border border-slate-200 mb-4">
          <div className="bg-[#113566] py-2 px-4 text-white">
            <p className="text-xs font-bold tracking-wider">THAI QR PAYMENT</p>
          </div>

          <div className="p-4 flex items-center justify-center">
            <div className="w-56 h-56 flex items-center justify-center">
              {DONATE_CONFIG.STATIC_QR_IMAGE_URL ? (
                <img
                  src={DONATE_CONFIG.STATIC_QR_IMAGE_URL}
                  alt="PromptPay QR Code"
                  className="w-full h-full object-contain"
                />
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="PromptPay QR Code"
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-xs text-slate-400">กำลังสร้าง QR...</span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onThankYou(effectiveAmount)}
          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 hover:brightness-105 active:scale-[0.99] text-slate-950 font-bold text-sm shadow-[0_10px_28px_rgba(251,191,36,0.3)] flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Heart className="w-4 h-4 fill-rose-600 text-rose-600" />
          <span>โอนเรียบร้อยแล้ว ขอบคุณมากครับ</span>
        </button>
      </div>
    </div>
  )
}
