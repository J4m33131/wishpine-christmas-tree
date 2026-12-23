export type OrnamentType =
  | 'gift-red'
  | 'gift-mint'
  | 'bauble-gold'
  | 'bauble-ruby'
  | 'star-wish'
  | 'stocking'
  | 'gingerbread'
  | 'candy-cane'

export type TreeThemeId = 'classic-pine' | 'snowy-frost' | 'golden-midnight'

export type SceneId =
  | 'fireplace'
  | 'snowy-window'
  | 'candlelit-parlor'
  | 'winter-aurora'

export type SnowStyle = 'off' | 'white' | 'gold'

export type MusicTrackId =
  | 'wish'
  | 'silent'
  | 'jingle'
  | 'noel'
  | 'deck'
  | 'tannenbaum'
  | 'joy'
  | 'wenceslas'

export interface WishItem {
  id: string
  treeId: string
  ornamentType: OrnamentType
  author: string
  message: string
  slotIndex: number
  createdAt: string
  hearts: number
  sparkles: number
  isSecretSanta?: boolean
  secretHint?: string
  songTitle?: string
  songUrl?: string
  isVip?: boolean
  /** Saved on this device only: the cloud has not accepted it yet, so nobody else can see it. */
  pendingSync?: boolean
}

export interface SupporterStatus {
  isVip: boolean
  supporterName?: string
  amount?: number
  unlockedAt?: string
}

export interface PersonalTree {
  id: string
  name: string
  ownerName: string
  greeting: string
  theme: TreeThemeId
  scene?: SceneId
  customBgUrl?: string | null
  unlockOnChristmas: boolean
  createdAt: string
}

export interface TreeThemeConfig {
  id: TreeThemeId
  label: string
  description: string
  imageSrc: string
  auroraColor: string
  foliageLight: string
  lightColors: string[]
}

export interface SceneConfig {
  id: SceneId
  label: string
  shortLabel: string
  description: string
  imageSrc: string
  overlayGradient: string
  warmFireGlow?: boolean
}

export interface OrnamentMeta {
  type: OrnamentType
  label: string
  tagline: string
  accent: string
  imageSrc: string
}

export const ORNAMENT_OPTIONS: OrnamentMeta[] = [
  {
    type: 'gift-red',
    label: 'กล่องกำมะหยี่แดง',
    tagline: 'ความรักและคำอวยพรอบอุ่น',
    accent: '#DC2626',
    imageSrc: '/ornaments/gift-red.webp',
  },
  {
    type: 'gift-mint',
    label: 'กล่องซาตินมิ้นต์',
    tagline: 'ความสดใสและเริ่มต้นใหม่',
    accent: '#14B8A6',
    imageSrc: '/ornaments/gift-mint.webp',
  },
  {
    type: 'candy-cane',
    label: 'กล่องกำมะหยี่รอยัล',
    tagline: 'ความหรูหราและคำพรพิเศษ',
    accent: '#7C3AED',
    imageSrc: '/ornaments/gift-royal.webp',
  },
  {
    type: 'bauble-gold',
    label: 'ลูกบอลแก้วทอง',
    tagline: 'ความสำเร็จและโชคลาภ',
    accent: '#F59E0B',
    imageSrc: '/ornaments/bauble-gold.webp',
  },
  {
    type: 'bauble-ruby',
    label: 'ลูกบอลทับทิมหิมะ',
    tagline: 'ความสุขและพลังใจ',
    accent: '#BE123C',
    imageSrc: '/ornaments/bauble-ruby.webp',
  },
  {
    type: 'gingerbread',
    label: 'ลูกบอลแก้วไพลิน',
    tagline: 'ความสงบและฝันดี',
    accent: '#2563EB',
    imageSrc: '/ornaments/bauble-sapphire.webp',
  },
  {
    type: 'star-wish',
    label: 'ดาวทองอธิษฐาน',
    tagline: 'ความฝันที่เป็นจริง',
    accent: '#FACC15',
    imageSrc: '/ornaments/star-wish.webp',
  },
  {
    type: 'stocking',
    label: 'ดาวคริสตัลหิมะ',
    tagline: 'ปาฏิหาริย์คืนคริสต์มาส',
    accent: '#BAE6FD',
    imageSrc: '/ornaments/star-crystal.webp',
  },
]

export const SCENE_BACKGROUNDS: Record<SceneId, SceneConfig> = {
  'winter-aurora': {
    id: 'winter-aurora',
    label: 'ลานกว้างหิมะใต้แสงเหนือ',
    shortLabel: 'ลานหิมะยักษ์',
    description: 'ลานหิมะกว้างใหญ่ใต้แสงออโรรา ฟีลต้นยักษ์กลางจัตุรัส',
    imageSrc: '/backgrounds/winter-aurora.webp',
    overlayGradient:
      'radial-gradient(ellipse 80% 75% at 50% 45%, rgba(6, 15, 30, 0.08) 0%, rgba(4, 9, 20, 0.56) 100%)',
  },
  fireplace: {
    id: 'fireplace',
    label: 'ห้องโถงเตาผิงอบอุ่น',
    shortLabel: 'ห้องเตาผิง',
    description: 'โถงบ้านไม้สไตล์เคบินพร้อมเตาผิงไฟลุกอบอุ่น',
    imageSrc: '/backgrounds/fireplace.webp',
    overlayGradient:
      'radial-gradient(ellipse 75% 75% at 50% 48%, rgba(12, 8, 6, 0.12) 0%, rgba(10, 6, 4, 0.55) 100%)',
    warmFireGlow: true,
  },
  'snowy-window': {
    id: 'snowy-window',
    label: 'โถงกระจกคืนหิมะตก',
    shortLabel: 'โถงกระจกหิมะ',
    description: 'โถงชาเลต์กระจกสูงมองออกไปเห็นหิมะตกนอกหน้าต่าง',
    imageSrc: '/backgrounds/snowy-window.webp',
    overlayGradient:
      'radial-gradient(ellipse 75% 75% at 50% 48%, rgba(6, 14, 28, 0.14) 0%, rgba(5, 11, 24, 0.58) 100%)',
  },
  'candlelit-parlor': {
    id: 'candlelit-parlor',
    label: 'โถงรับแขกหรูแสงเทียน',
    shortLabel: 'โถงแสงเทียน',
    description: 'โถงรับแขกคลาสสิกยุโรปสว่างด้วยเชิงเทียนทอง',
    imageSrc: '/backgrounds/candlelit-parlor.webp',
    overlayGradient:
      'radial-gradient(ellipse 75% 75% at 50% 48%, rgba(16, 9, 6, 0.14) 0%, rgba(12, 7, 5, 0.58) 100%)',
    warmFireGlow: true,
  },
}

export const TREE_THEMES: Record<TreeThemeId, TreeThemeConfig> = {
  'classic-pine': {
    id: 'classic-pine',
    label: 'สนนอร์ดมันน์คลาสสิก',
    description: 'ต้นสนเขียวเข้มยักษ์ ไฟวอร์มไลท์ทองนวลตา',
    imageSrc: '/trees/classic-pine.webp',
    auroraColor: 'rgba(255, 209, 102, 0.22)',
    foliageLight: '#2E6F56',
    lightColors: ['#FFD166', '#FFE8A3', '#FDBA74', '#FEF08A', '#FFD166'],
  },
  'snowy-frost': {
    id: 'snowy-frost',
    label: 'สนหิมะขาวโปรย',
    description: 'ต้นสนยักษ์คลุมหิมะหนานุ่ม ไฟสีฟ้าไอซ์บลู',
    imageSrc: '/trees/snowy-frost.webp',
    auroraColor: 'rgba(186, 230, 253, 0.24)',
    foliageLight: '#60A5FA',
    lightColors: ['#BAE6FD', '#FFF8DC', '#E0F2FE', '#7DD3FC', '#F0F9FF'],
  },
  'golden-midnight': {
    id: 'golden-midnight',
    label: 'สนราตรีทองคำ',
    description: 'ต้นสนยักษ์ประดับไฟสีทองประกายเต็มพุ่ม',
    imageSrc: '/trees/golden-midnight.webp',
    auroraColor: 'rgba(251, 191, 36, 0.26)',
    foliageLight: '#D97706',
    lightColors: ['#FDE68A', '#FBBF24', '#FDBA74', '#FEF08A', '#F59E0B'],
  },
}

/**
 * 40 curated hanging branch coordinates (7 tiers) sized proportionally so the tree
 * feels like a monumental 20-meter shopping-mall plaza Christmas tree!
 */
export interface BranchSlot {
  index: number
  x: number // percentage 0..100
  y: number // percentage 0..100
  scale: number
}

export const TREE_SLOTS: BranchSlot[] = [
  // Tier 1 (peak crown)
  { index: 0, x: 50, y: 21.5, scale: 0.78 },
  { index: 1, x: 46, y: 26, scale: 0.8 },
  { index: 2, x: 54, y: 26, scale: 0.8 },
  // Tier 2
  { index: 3, x: 42, y: 31.5, scale: 0.84 },
  { index: 4, x: 50, y: 30.8, scale: 0.84 },
  { index: 5, x: 58, y: 31.5, scale: 0.84 },
  // Tier 3
  { index: 6, x: 38, y: 37.2, scale: 0.88 },
  { index: 7, x: 46, y: 36.8, scale: 0.88 },
  { index: 8, x: 54, y: 36.8, scale: 0.88 },
  { index: 9, x: 62, y: 37.2, scale: 0.88 },
  // Tier 4
  { index: 10, x: 34, y: 43.2, scale: 0.92 },
  { index: 11, x: 42, y: 42.8, scale: 0.92 },
  { index: 12, x: 50, y: 43.5, scale: 0.94 },
  { index: 13, x: 58, y: 42.8, scale: 0.92 },
  { index: 14, x: 66, y: 43.2, scale: 0.92 },
  // Tier 5
  { index: 15, x: 30.5, y: 49.6, scale: 0.95 },
  { index: 16, x: 38.5, y: 49.4, scale: 0.95 },
  { index: 17, x: 46.5, y: 50, scale: 0.96 },
  { index: 18, x: 54, y: 50, scale: 0.96 },
  { index: 19, x: 61.5, y: 49.4, scale: 0.95 },
  { index: 20, x: 69.5, y: 49.6, scale: 0.95 },
  // Tier 6
  { index: 21, x: 27, y: 56.8, scale: 0.98 },
  { index: 22, x: 35, y: 56.5, scale: 0.98 },
  { index: 23, x: 43, y: 57, scale: 1.0 },
  { index: 24, x: 50.5, y: 56.6, scale: 1.0 },
  { index: 25, x: 58, y: 57, scale: 1.0 },
  { index: 26, x: 65.5, y: 56.5, scale: 0.98 },
  { index: 27, x: 73, y: 56.8, scale: 0.98 },
  // Tier 7 (wide lower boughs)
  { index: 28, x: 23.5, y: 64.2, scale: 1.02 },
  { index: 29, x: 31.5, y: 64, scale: 1.02 },
  { index: 30, x: 39.5, y: 64.5, scale: 1.03 },
  { index: 31, x: 47.5, y: 64.2, scale: 1.04 },
  { index: 32, x: 55.5, y: 64.2, scale: 1.04 },
  { index: 33, x: 63.5, y: 64.5, scale: 1.03 },
  { index: 34, x: 71.5, y: 64, scale: 1.02 },
  { index: 35, x: 77, y: 64.6, scale: 1.0 },
  // Tier 8 (grand skirt edge)
  { index: 36, x: 26.5, y: 72.5, scale: 1.05 },
  { index: 37, x: 40, y: 73, scale: 1.06 },
  { index: 38, x: 58, y: 73, scale: 1.06 },
  { index: 39, x: 72.5, y: 72.5, scale: 1.05 },
]
