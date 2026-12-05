export interface DonationTier {
  id: string
  amount: number
  title: string
  emoji: string
  popular?: boolean
}

export const DONATE_CONFIG = {
  PROMPTPAY_ID: '0857399404',
  STATIC_QR_IMAGE_URL: '' as string,
}

export const DONATION_TIERS: DonationTier[] = [
  {
    id: 'cocoa',
    amount: 19,
    title: 'ช็อกโกแลตร้อน',
    emoji: '☕',
  },
  {
    id: 'cookie',
    amount: 39,
    title: 'คุกกี้อบอุ่น',
    emoji: '🍪',
    popular: true,
  },
  {
    id: 'star',
    amount: 99,
    title: 'กำลังใจชุดใหญ่',
    emoji: '🌟',
  },
]
