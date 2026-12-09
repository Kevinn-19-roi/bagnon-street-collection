const DIRECT_VIDEO_EXTENSION = /\.(mp4|webm|ogg|ogv)(\?|#|$)/i
const STORAGE_PUBLIC_MARKER = '/storage/v1/object/public/'

const BLOCKED_VIDEO_HOSTS = [
  'youtube.',
  'youtu.be',
  'tiktok.',
  'instagram.',
  'drive.google.',
  'facebook.',
]

export const ACCEPTED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm', 'video/ogg']
export const VIDEO_UPLOAD_ACCEPT = 'video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.mov,.webm,.ogg,.ogv,.m4v'

const VIDEO_UPLOAD_MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  ogg: 'video/ogg',
  ogv: 'video/ogg',
}

export function getVideoUploadMime(file: Pick<File, 'name' | 'type'>): string | null {
  const extension = /\.([^.]+)$/.exec(file.name)?.[1].toLowerCase()
  const byExtension = extension ? VIDEO_UPLOAD_MIME_BY_EXTENSION[extension] : undefined
  const declared = file.type.toLowerCase()
  if (declared === 'video/quicktime' || byExtension === 'video/quicktime') return 'video/quicktime'
  if (!declared || declared === 'application/octet-stream') return byExtension ?? null
  if (ACCEPTED_VIDEO_MIME_TYPES.includes(declared)) return declared
  if (declared === 'video/x-m4v' && byExtension === 'video/mp4') return byExtension
  return null
}
export const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024

export function isDirectVideoUrl(value?: string | null) {
  const trimmed = value?.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('blob:') || trimmed.startsWith('file:')) return false

  try {
    const url = new URL(trimmed)
    if (!['http:', 'https:'].includes(url.protocol)) return false
    const host = url.hostname.toLowerCase()
    if (BLOCKED_VIDEO_HOSTS.some(blocked => host.includes(blocked))) return false

    const pathAndSearch = `${url.pathname}${url.search}`
    return DIRECT_VIDEO_EXTENSION.test(pathAndSearch) || pathAndSearch.includes(STORAGE_PUBLIC_MARKER)
  } catch {
    return false
  }
}

export function isCompatibleVideoFile(file: File) {
  if (!file.size) return { valid: false, message: 'Le fichier vidéo est vide.' }

  if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
    return { valid: false, message: 'Vidéo trop lourde. La limite est de 50 Mo par fichier.' }
  }

  if (!getVideoUploadMime(file)) {
    return { valid: false, message: 'Choisis une vidéo iPhone/MOV, MP4, WebM ou Ogg.' }
  }

  return { valid: true, message: null }
}

export function isInvalidStoredVideoUrl(value?: string | null) {
  return !isDirectVideoUrl(value)
}
