export interface DonationTier {
  id: string
  amount: number
  title: string
  emoji: string
  subtitle: string
  popular?: boolean
}

/**
 * ตั้งค่าพร้อมเพย์ของคุณที่นี่ได้เลยครับ:
 * - ใส่เบอร์มือถือ 10 หลัก (เช่น '0812345678') หรือเลขบัตร/นิติบุคคล 13 หลัก
 * - หรือถ้าอยากใช้รูป QR Code เดิมที่มีอยู่แล้ว ให้วางไฟล์ไว้ที่ public/qr-donate.png
 *   แล้วเปลี่ยน STATIC_QR_IMAGE_URL เป็น '/qr-donate.png'
 */
export const DONATE_CONFIG = {
  PROMPTPAY_ID: '0857399404',
  RECIPIENT_NAME: 'นาย จิรศักดิ์ ทิพยะสุขศรี',
  STATIC_QR_IMAGE_URL: '' as string,
}

export const DONATION_TIERS: DonationTier[] = [
  {
    id: 'cocoa',
    amount: 19,
    title: 'ช็อกโกแลตร้อนซานต้า',
    emoji: '☕',
    subtitle: 'ช่วยค่าไฟต้นคริสต์มาส + ปลดล็อก VIP ครบทุกสิทธิ์',
  },
  {
    id: 'cookie',
    amount: 39,
    title: 'เซ็ตคุกกี้อบอุ่น',
    emoji: '🍪',
    subtitle: 'ช่วยค่าเซิร์ฟเวอร์ + ปลดล็อก VIP ครบทุกสิทธิ์',
    popular: true,
  },
  {
    id: 'star',
    amount: 99,
    title: 'ผู้สนับสนุนดาวยอดต้น',
    emoji: '🌟',
    subtitle: 'สปอนเซอร์ใจดี + ปลดล็อก VIP ครบทุกสิทธิ์',
  },
]

export const VIP_PERKS = [
  {
    icon: '✨',
    title: 'ของห้อยออร่าทองเรืองแสง (Glowing Aura)',
    desc: 'ของขวัญของคุณบนต้นยักษ์จะมีแสงออร่าทองและประกายดาวโดดเด่นสะดุดตา',
  },
  {
    icon: '👑',
    title: 'การ์ดคำอธิษฐานกรอบทอง + ป้าย Santa Supporter',
    desc: 'การ์ดข้อความสุดพรีเมียมพร้อมมงกุฎผู้สนับสนุนเมื่อคนอื่นคลิกอ่าน',
  },
  {
    icon: '❄️',
    title: 'เอฟเฟกต์หิมะประกายทอง (Golden Starlight Snow)',
    desc: 'ปลดล็อกโหมดหิมะสีทองระยิบระยับทั่วหน้าจอ',
  },
  {
    icon: '🎵',
    title: 'เพลงกล่องดนตรีเพิ่ม 3 เพลง + แนบเพลงแทนใจ',
    desc: 'ฟัง Silent Night & Jingle Bells พร้อมแนบลิงก์ Spotify/YouTube ในของขวัญได้',
  },
  {
    icon: '📸',
    title: 'การ์ด IG Story กรอบทองหรู (ไร้ลายน้ำ)',
    desc: 'ดาวน์โหลดรูปแชร์ลง Story สุดพรีเมียมแบบไม่มีลายน้ำ',
  },
]
