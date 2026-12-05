// Standard Thailand PromptPay EMVCo QR Payload Generator (with CRC-16/CCITT-FALSE)

function formatField(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0')
  return `${id}${len}${value}`
}

function sanitizePromptPayTarget(target: string): { subId: string; formatted: string } {
  const digits = target.replace(/[^0-9]/g, '')
  if (digits.length >= 13) {
    // 13-digit National ID / Tax ID
    return { subId: '02', formatted: digits.slice(0, 13) }
  }
  // Thai mobile number -> 0066 + 9 digits (strip leading 0)
  const local = digits.startsWith('0') ? digits.slice(1) : digits
  const normalized = `0066${local}`.slice(0, 13)
  return { subId: '01', formatted: normalized }
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff
      } else {
        crc = (crc << 1) & 0xffff
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function generatePromptPayPayload(target: string, amount?: number): string {
  const { subId, formatted } = sanitizePromptPayTarget(target)

  const merchantInfo = [
    formatField('00', 'A000000677010111'), // PromptPay AID
    formatField(subId, formatted),
  ].join('')

  const fields = [
    formatField('00', '01'), // Payload Format Indicator
    formatField('01', amount && amount > 0 ? '12' : '11'), // Dynamic vs Static
    formatField('29', merchantInfo),
    formatField('53', '764'), // THB currency
  ]

  if (amount && amount > 0) {
    fields.push(formatField('54', amount.toFixed(2))) // Locked amount (before tag 58 per EMVCo spec)
  }

  fields.push(formatField('58', 'TH')) // Country code

  const bodyWithCrcTag = `${fields.join('')}6304`
  const checksum = crc16Ccitt(bodyWithCrcTag)
  return `${bodyWithCrcTag}${checksum}`
}
