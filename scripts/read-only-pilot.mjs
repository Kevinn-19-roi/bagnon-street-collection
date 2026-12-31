// Temporary, anonymous public catalogue on the original domain. No privileged credentials or mutations.
import app from '../.open-next/worker.js'
const ORIGIN='https://bagnon-street.com'
const allowed=new Set(["/","/boutique","/recherche","/api/recherche","/livraison","/retours","/mentions-legales","/conditions-generales","/confidentialite"])
const indexed=new Set(["/","/boutique","/livraison","/sitemap.xml","/robots.txt"])
const dynamic=/^\/(?:produit|categorie|collection)\/[a-zA-Z0-9-]+\/?$/
const asset=/^\/(?:_next\/static\/|brand\/|products\/|images\/|fonts\/|icons\/|videos\/)[a-zA-Z0-9._~%/-]+$/
const isAsset=(pathname)=>asset.test(pathname)
const maintenance='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Boutique momentanément en maintenance</title><body style="font-family:system-ui;max-width:560px;margin:12vh auto;padding:24px"><h1>Cette fonctionnalité est momentanément indisponible.</h1><p>Le catalogue reste accessible. Les commandes, le compte et l’administration sont temporairement en maintenance.</p><p><a href="/">Retour à la boutique</a></p></body></html>'
function guard(res,canIndex=false) {
 const headers=new Headers(res.headers)
 headers.delete('set-cookie')
 if(!canIndex||res.status>=400)headers.set('X-Robots-Tag','noindex, nofollow, noarchive')
 headers.set('Cache-Control','private, no-store')
 headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; media-src 'self' blob: https:; form-action 'none'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'")
 return new Response(res.body,{status:res.status,statusText:res.statusText,headers})
}
function unavailable(){return guard(new Response(maintenance,{status:503,headers:{'content-type':'text/html; charset=utf-8','retry-after':'3600'}}))}
const emergencyWorker={async fetch(request,env,ctx){
 if(!['GET','HEAD'].includes(request.method))return guard(new Response('Catalogue temporairement en lecture seule',{status:405,headers:{Allow:'GET, HEAD'}}))
 const url=new URL(request.url),apex=url.origin===ORIGIN
 if(env.CF_READ_ONLY_PILOT!=='1'||env.SUPABASE_SERVICE_ROLE_KEY)return unavailable()
 if (/%2f|%5c|%2e|\.\.|\\/i.test(url.pathname)) return guard(new Response('Route interdite',{status:403}))
 if(url.pathname==='/robots.txt'){
  const body=apex?'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /connexion\nDisallow: /inscription\nDisallow: /profil\nDisallow: /checkout\nDisallow: /commande/\nDisallow: /commandes\nDisallow: /panier\nDisallow: /favoris\nDisallow: /api/\nSitemap: '+ORIGIN+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n';
  return guard(new Response(body,{headers:{'content-type':'text/plain; charset=utf-8'}}),apex);
 }
 if (isAsset(url.pathname)||url.pathname==='/favicon.ico') return guard(await env.ASSETS.fetch(request),apex)
 if(url.pathname==='/sitemap.xml'&&!apex)return unavailable()
 if(!allowed.has(url.pathname)&&!dynamic.test(url.pathname)&&url.pathname!=='/sitemap.xml')return unavailable()
 if(url.origin==='https://www.bagnon-street.com') return guard(Response.redirect(ORIGIN+url.pathname+url.search,308))
 const headers=new Headers(request.headers)
 for(const key of [...headers.keys()])if(key==='cookie'||key==='authorization'||key==='next-action'||key.startsWith('x-middleware-')||key.startsWith('x-nextjs-')||key.startsWith('x-forwarded-'))headers.delete(key)
 return guard(await app.fetch(new Request(url,{method:request.method,headers}),env,ctx),apex&&(indexed.has(url.pathname)||dynamic.test(url.pathname)))
}}

export default emergencyWorker
