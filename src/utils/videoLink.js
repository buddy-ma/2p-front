/**
 * Helpers for product listing video_link values.
 * Supports Cloudflare R2 / direct file URLs and YouTube (watch, short, embed, youtu.be).
 */

const VIDEO_FILE_EXTENSION = /\.(mp4|webm|mov|m4v|ogg)(?:$|[?#])/i
const R2_CDN_HOST = /(^|\.)cdn\.2p\.ma$/i
const YOUTUBE_ID = /^[\w-]{11}$/

/**
 * Pull the first http(s) URL out of a possibly messy field value
 * (trailing whitespace, pasted labels, etc.).
 */
export function extractUrl(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed) return ''

  const match = trimmed.match(/https?:\/\/[^\s"'<>]+/i)
  if (match) {
    return match[0].replace(/[.,);]+$/g, '')
  }

  // Relative or protocol-relative paths
  if (trimmed.startsWith('//') || trimmed.startsWith('/')) {
    return trimmed.split(/\s+/)[0]
  }

  return trimmed.split(/\s+/)[0]
}

function getPathname(url) {
  try {
    const parsed = new URL(url, 'https://cdn.2p.ma')
    return parsed.pathname || ''
  } catch {
    return String(url).split(/[?#]/)[0] || ''
  }
}

function getHostname(url) {
  try {
    return new URL(url, 'https://cdn.2p.ma').hostname
  } catch {
    return ''
  }
}

/**
 * True when the link should play in an HTML5 <video> element
 * (R2 CDN host or a known video file extension, ignoring query params).
 */
export function isDirectVideoUrl(value) {
  const url = extractUrl(value)
  if (!url) return false

  const host = getHostname(url)
  if (host && R2_CDN_HOST.test(host)) {
    return true
  }

  return VIDEO_FILE_EXTENSION.test(getPathname(url))
}

/**
 * Guess a MIME type from the file extension for <source type="...">.
 */
export function getVideoMimeType(value) {
  const path = getPathname(extractUrl(value)).toLowerCase()
  if (path.endsWith('.webm')) return 'video/webm'
  if (path.endsWith('.ogg')) return 'video/ogg'
  if (path.endsWith('.mov')) return 'video/quicktime'
  if (path.endsWith('.m4v') || path.endsWith('.mp4')) return 'video/mp4'
  return undefined
}

function youtubeEmbedUrl(videoId) {
  if (!YOUTUBE_ID.test(videoId)) return null
  return `https://www.youtube.com/embed/${videoId}`
}

/**
 * Normalize YouTube watch / youtu.be / shorts / embed URLs to an embed src.
 * Non-YouTube URLs are returned cleaned (first URL token only).
 */
export function getEmbedVideoUrl(value) {
  const url = extractUrl(value)
  if (!url) return ''

  try {
    const parsed = new URL(url.startsWith('//') ? `https:${url}` : url)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      return youtubeEmbedUrl(id) || url
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/')[2]
        return youtubeEmbedUrl(id) || url
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/')[2]
        return youtubeEmbedUrl(id) || url
      }
      if (parsed.pathname.startsWith('/live/')) {
        const id = parsed.pathname.split('/')[2]
        return youtubeEmbedUrl(id) || url
      }
      const watchId = parsed.searchParams.get('v')
      if (watchId) {
        return youtubeEmbedUrl(watchId) || url
      }
    }
  } catch {
    // fall through
  }

  return url
}
