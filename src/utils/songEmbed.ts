export type ParsedSong =
  | { kind: 'youtube'; videoId: string; embedUrl: string; originalUrl: string }
  | { kind: 'spotify'; embedUrl: string; originalUrl: string }
  | { kind: 'audio'; src: string; originalUrl: string }
  | { kind: 'link'; originalUrl: string }

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function parseSongUrl(rawUrl?: string, songTitle?: string): ParsedSong | null {
  if (!rawUrl && !songTitle) return null
  if (!rawUrl) {
    return {
      kind: 'link',
      originalUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(songTitle ?? '')}`,
    }
  }

  const normalized = normalizeUrl(rawUrl)
  try {
    const url = new URL(normalized)
    const host = url.hostname.toLowerCase().replace(/^www\./, '')

    // 1. YouTube / YouTube Music / Shorts / youtu.be
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtu.be'
    ) {
      let videoId = ''
      if (host === 'youtu.be') {
        videoId = url.pathname.split('/').filter(Boolean)[0] ?? ''
      } else if (url.pathname.startsWith('/shorts/')) {
        videoId = url.pathname.split('/')[2] ?? ''
      } else if (url.pathname.startsWith('/embed/')) {
        videoId = url.pathname.split('/')[2] ?? ''
      } else {
        videoId = url.searchParams.get('v') ?? ''
      }

      if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        const start = url.searchParams.get('t') || url.searchParams.get('start')
        const startSec = start ? parseInt(start.replace(/[^0-9]/g, ''), 10) : 0
        const startParam = startSec > 0 ? `&start=${startSec}` : ''
        return {
          kind: 'youtube',
          videoId,
          embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1${startParam}`,
          originalUrl: normalized,
        }
      }
    }

    // 2. Spotify track / album / playlist / episode (handles /intl-th/track/... too)
    if (host === 'open.spotify.com') {
      const match = url.pathname.match(/\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/)
      if (match) {
        const [, kind, id] = match
        return {
          kind: 'spotify',
          embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
          originalUrl: normalized,
        }
      }
    }

    // 3. Direct audio files (.mp3, .m4a, .ogg, .wav)
    if (/\.(mp3|m4a|ogg|wav)(\?.*)?$/i.test(url.pathname)) {
      return {
        kind: 'audio',
        src: normalized,
        originalUrl: normalized,
      }
    }

    return { kind: 'link', originalUrl: normalized }
  } catch {
    return {
      kind: 'link',
      originalUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(songTitle || rawUrl)}`,
    }
  }
}
