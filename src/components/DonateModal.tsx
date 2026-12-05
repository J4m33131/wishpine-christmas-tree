import React, { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { CheckCircle2, Coffee, Crown, Sparkles, Upload, X } from 'lucide-react'
import { DONATE_CONFIG, DONATION_TIERS, VIP_PERKS } from '../config/donate'
import type { SupporterStatus } from '../types/christmas'
import { generatePromptPayPayload } from '../utils/promptpay'

interface DonateModalProps {
  isOpen: boolean
  supporter: SupporterStatus
  onClose: () => void
  onUnlockVip: (data: { supporterName?: string; amount: number }) => void
}

export const DonateModal: React.FC<DonateModalProps> = ({
  isOpen,
  supporter,
  onClose,
  onUnlockVip,
}) => {
  const [selectedAmount, setSelectedAmount] = useState<number>(39)
  const [customAmount, setCustomAmount] = useState<string>('')
  const [supporterName, setSupporterName] = useState<string>(supporter.supporterName ?? '')
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [slipFileName, setSlipFileName] = useState<string>('')
  const [slipPreview, setSlipPreview] = useState<string>('')
  const [isVerifying, setIsVerifying] = useState(false)

  const effectiveAmount =
    customAmount.trim() && Number(customAmount) > 0
      ? Math.min(99999, Number(customAmount))
      : selectedAmount

  useEffect(() => {
    if (!isOpen || DONATE_CONFIG.STATIC_QR_IMAGE_URL) return
    let active = true
    const payload = generatePromptPayPayload(DONATE_CONFIG.PROMPTPAY_ID, effectiveAmount)
    QRCode.toDataURL(payload, {
      width: 280,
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

  const handleSlipUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSlipFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSlipPreview(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleConfirmDonate = () => {
    setIsVerifying(true)
    // Hook point: in production, send `slipPreview` to SlipOK / EasySlip backend endpoint here.
    window.setTimeout(() => {
      setIsVerifying(false)
      onUnlockVip({ supporterName, amount: effectiveAmount })
    }, 650)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#201914] via-[#15110e] to-[#0f0c0a] border border-amber-300/35 shadow-[0_24px_80px_rgba(0,0,0,0.85)] p-5 sm:p-7 animate-float-up"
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
        <div className="flex items-center gap-3.5 mb-5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center shadow-lg shadow-amber-500/30 shrink-0">
            {supporter.isVip ? (
              <Crown className="w-7 h-7 text-slate-950" />
            ) : (
              <Coffee className="w-7 h-7 text-slate-950" />
            )}
          </div>
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[11px] font-semibold text-amber-200 mb-1">
              <Sparkles className="w-3 h-3" />
              <span>Santa Supporter VIP</span>
            </span>
            <h2 className="text-lg sm:text-2xl font-bold text-amber-50 leading-tight">
              {supporter.isVip
                ? 'ขอบคุณที่เป็นผู้สนับสนุน WishPine! 👑'
                : 'เลี้ยงช็อกโกแลตร้อนซานต้า ปลดล็อกสิทธิ์ VIP ☕'}
            </h2>
          </div>
        </div>

        {supporter.isVip && (
          <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-amber-400/20 via-yellow-300/15 to-amber-500/20 border border-amber-300/45 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-amber-300 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-100">
                  ปลดล็อกสิทธิ์ Santa Supporter VIP แล้ว!
                </p>
                <p className="text-xs text-amber-200/80">
                  คุณสามารถใช้ของห้อยออร่าทอง หิมะประกายทอง เพลงกล่องดนตรีเพิ่ม แนบเพลง และการ์ด IG Story กรอบทองได้ทันที
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: PromptPay QR & Amount */}
          <div className="md:col-span-6 space-y-4">
            {/* Tier selector */}
            <div>
              <p className="text-xs font-medium text-amber-200 mb-2">
                1. เลือกยอดสนับสนุนตามศรัทธา
              </p>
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
                          ? 'bg-amber-400/25 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                          : 'bg-white/5 border-white/12 hover:bg-white/10'
                      }`}
                    >
                      {tier.popular && (
                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-amber-400 text-[9px] font-bold text-slate-950 whitespace-nowrap">
                          ยอดนิยม
                        </span>
                      )}
                      <span className="text-xl block">{tier.emoji}</span>
                      <span className="text-sm font-bold text-amber-100 block mt-0.5">
                        ฿{tier.amount}
                      </span>
                      <span className="text-[10px] text-slate-300 line-clamp-1">
                        {tier.title.replace('ซานต้า', '')}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={99999}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="หรือระบุยอดเอง (บาท)"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70"
                />
              </div>
            </div>

            {/* PromptPay QR Box */}
            {DONATE_CONFIG.STATIC_QR_IMAGE_URL ? (
              <div className="rounded-2xl bg-white p-2.5 text-center shadow-xl overflow-hidden">
                <img
                  src={DONATE_CONFIG.STATIC_QR_IMAGE_URL}
                  alt="Thai QR Payment พร้อมเพย์"
                  className="mx-auto w-full max-w-[260px] rounded-xl object-contain"
                />
                <p className="mt-2 pb-1 text-xs font-semibold text-[#113566]">
                  ยอดที่เลือก: ฿{effectiveAmount.toLocaleString('th-TH')} (หรือโอนตามศรัทธา)
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-white overflow-hidden text-center shadow-xl border border-slate-200">
                {/* Official-style Thai QR Payment Header */}
                <div className="bg-[#113566] py-2.5 px-4 text-white">
                  <p className="text-xs font-bold tracking-wider">THAI QR PAYMENT</p>
                  <p className="text-[10px] text-sky-200/90">PromptPay พร้อมเพย์ • ล็อกยอดอัตโนมัติ</p>
                </div>

                <div className="p-4">
                  <div className="mx-auto w-52 h-52 flex items-center justify-center rounded-xl overflow-hidden border border-slate-200 bg-white">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`PromptPay QR ยอด ${effectiveAmount} บาท`}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">กำลังสร้าง QR...</span>
                    )}
                  </div>

                  <p className="mt-2.5 text-xs font-bold text-slate-800">
                    {DONATE_CONFIG.RECIPIENT_NAME}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    พร้อมเพย์: 085-739-9404
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-sm font-bold text-emerald-800">
                    <span>ยอดโอนล็อกไว้ที่ ฿{effectiveAmount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1.5">
                    สแกนได้ทุกแอปธนาคารในไทย
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right: VIP Perks & Slip Unlock */}
          <div className="md:col-span-6 flex flex-col justify-between space-y-4">
            <div>
              <p className="text-xs font-medium text-amber-200 mb-2">
                สิ่งที่คุณจะได้รับทันทีหลังโดเนท 👑
              </p>
              <div className="space-y-2">
                {VIP_PERKS.map((perk) => (
                  <div
                    key={perk.title}
                    className="p-2.5 rounded-2xl bg-white/5 border border-amber-200/15 flex items-start gap-2.5"
                  >
                    <span className="text-lg leading-none mt-0.5">{perk.icon}</span>
                    <div>
                      <p className="text-xs font-semibold text-amber-100">{perk.title}</p>
                      <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                        {perk.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Slip Upload & Unlock Button */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <input
                type="text"
                maxLength={28}
                value={supporterName}
                onChange={(e) => setSupporterName(e.target.value)}
                placeholder="ชื่อผู้สนับสนุน (ไม่บังคับ)"
                className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/70"
              />

              <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-dashed border-amber-300/40 cursor-pointer transition">
                <div className="flex items-center gap-2 min-w-0">
                  <Upload className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="text-xs text-amber-100 truncate">
                    {slipFileName || 'แนบสลิปการโอน (ไม่บังคับในโหมดทดลอง)'}
                  </span>
                </div>
                {slipPreview && (
                  <img
                    src={slipPreview}
                    alt="ตัวอย่างสลิป"
                    className="w-7 h-7 rounded object-cover border border-white/30 shrink-0"
                  />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleSlipUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                disabled={isVerifying}
                onClick={handleConfirmDonate}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 hover:brightness-105 active:scale-[0.99] text-slate-950 font-bold text-sm shadow-[0_12px_32px_rgba(251,191,36,0.35)] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                <Crown className="w-4 h-4" />
                <span>
                  {isVerifying
                    ? 'กำลังตรวจสอบและปลดล็อกสิทธิ์...'
                    : supporter.isVip
                      ? 'ขอบคุณ! โดเนทสนับสนุนเพิ่มอีกครั้ง'
                      : 'โอนแล้ว — ปลดล็อกสิทธิ์ VIP ทันที ✨'}
                </span>
              </button>
              <p className="text-[10px] text-center text-slate-400">
                *โหมด Prototype ปลดล็อกทันทีเมื่อกดยืนยัน (แก้เบอร์พร้อมเพย์ได้ที่ src/config/donate.ts)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
