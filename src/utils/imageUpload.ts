// Client-side mobile-safe image compressor for custom uploaded background photos

const CUSTOM_BG_KEY = 'wishpine_custom_bg_v1'

export function loadCustomBackground(): string | null {
  try {
    return localStorage.getItem(CUSTOM_BG_KEY)
  } catch {
    return null
  }
}

export function clearCustomBackground() {
  try {
    localStorage.removeItem(CUSTOM_BG_KEY)
  } catch {
    // ignore
  }
}

export async function compressAndSaveCustomBackground(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = objectUrl
    })

    const maxDim = 1440
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
    const w = Math.max(1, Math.round(img.width * scale))
    const h = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, w, h)

    // Compress to lightweight WebP (fallback JPEG for older iOS)
    let dataUrl = canvas.toDataURL('image/webp', 0.78)
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.78)
    }

    try {
      localStorage.setItem(CUSTOM_BG_KEY, dataUrl)
    } catch {
      // If localStorage is full, retry with smaller 960px copy
      canvas.width = Math.round(w * 0.68)
      canvas.height = Math.round(h * 0.68)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      dataUrl = canvas.toDataURL('image/jpeg', 0.7)
      try {
        localStorage.setItem(CUSTOM_BG_KEY, dataUrl)
      } catch {
        // Keep in memory for current session even if storage quota is exceeded
      }
    }

    return dataUrl
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
