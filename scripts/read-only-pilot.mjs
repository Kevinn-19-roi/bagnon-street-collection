// Cloudflare pilot front door. No credentials, accounts, forms, writes, or indexation.
import app from '../.open-next/worker.js'
const ALLOWED = new Set(['/', '/boutique', '/recherche', '/api/recherche', '/livraison', '/retours', '/mentions-legales', '/conditions-generales', '/confidentialite', '/panier', '/favoris'])
const ASSET = /^\/(?:_next\/static\/|brand\/|products\/|images\/|fonts\/|icons\/|videos\/)[a-zA-Z0-9._~%/-]+$/
function guarded(response) {
  const headers = new Headers(response.headers)
  headers.delete('set-cookie')
  headers.set('X-Robots-Tag','noindex, nofollow, noarchive')
  headers.set('Cache-Control','private, no-store')
  headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; media-src 'self' blob: https:; form-action 'none'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'")
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers})
}
const pilotWorker = { async fetch(request,env,ctx) {
  if (!['GET','HEAD'].includes(request.method)) return guarded(new Response('Aperçu en lecture seule',{status:405,headers:{Allow:'GET, HEAD'}}))
  const url = new URL(request.url)
  if (url.pathname === '/robots.txt') return guarded(new Response('User-agent: *\nDisallow: /\n',{headers:{'content-type':'text/plain; charset=utf-8'}}))
  // Reject encoded slash/dot traversal and unexpected route forms.
  if (/%2f|%5c|%2e|\.\.|\\/i.test(url.pathname)) return guarded(new Response('Aperçu en lecture seule',{status:403}))
  if (ASSET.test(url.pathname) || ['/favicon.ico','/manifest.json','/manifest.webmanifest'].includes(url.pathname)) return guarded(await env.ASSETS.fetch(request))
  if (!ALLOWED.has(url.pathname) && !/^\/(produit|categorie|collection)\/[a-zA-Z0-9-]+\/?$/.test(url.pathname)) return guarded(new Response('Aperçu en lecture seule : connexion, administration et commande indisponibles.',{status:403}))
  if (env.CF_READ_ONLY_PILOT !== '1' || env.SUPABASE_SERVICE_ROLE_KEY) return guarded(new Response('Configuration pilote interdite',{status:503}))
  const headers = new Headers(request.headers)
  for (const key of [...headers.keys()]) if (key==='cookie'||key==='authorization'||key==='next-action'||key.startsWith('x-middleware-')||key.startsWith('x-nextjs-')) headers.delete(key)
  const res = await app.fetch(new Request(url,{method:request.method,headers}),env,ctx)
  return guarded(res)
} }
export default pilotWorker
