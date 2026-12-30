// Values are never printed. This runs only before a Cloudflare build.
const keys = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY']
const missing = keys.filter(k => !process.env[k])
if (missing.length) throw new Error('Cloudflare build variables missing: ' + missing.join(', '))
const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
if (url.protocol !== 'https:') throw new Error('Supabase HTTPS URL required')
