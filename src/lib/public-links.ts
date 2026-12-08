const socialHosts = {
  instagram: ['instagram.com'],
  tiktok: ['tiktok.com'],
  facebook: ['facebook.com', 'fb.com'],
}
type Network = keyof typeof socialHosts

function asSecureURL(value: string) {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    return url
  } catch { return null }
}

export function socialProfileURL(value: string | null | undefined, network: Network) {
  if (!value?.trim()) return null
  let url = asSecureURL(value.trim())
  if ((url?.hostname === 'www.bing.com' || url?.hostname === 'bing.com') && url.pathname === '/ck/a') {
    const encoded = url.searchParams.get('u')
    if (!encoded?.startsWith('a1') || encoded.length > 3000) return null
    try { url = asSecureURL(atob(encoded.slice(2).replace(/-/g, '+').replace(/_/g, '/'))) } catch { return null }
  }
  if (!url || !socialHosts[network].some(host => url?.hostname === host || url?.hostname.endsWith('.' + host))) return null
  return url.toString()
}

export function publicPhone(value?: string | null) {
  const digits = value?.replace(/\D/g, '') || ''
  if (/^225\d{10}$/.test(digits)) return `+${digits}`
  if (/^0\d{9}$/.test(digits)) return `+225${digits}`
  return null
}
