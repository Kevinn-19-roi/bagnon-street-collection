// Pilot only: public catalogue tables, no auth or mutations, no privileged key.
const PUBLIC_TABLES = new Set(['products','categories','collections','product_images','product_sizes','product_colors','site_settings','gallery_items','video_items','delivery_zones'])
export const isReadOnlyPilot = () => process.env.CF_READ_ONLY_PILOT === '1'

export function readOnlyPilotFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init)
  const url = new URL(request.url)
  const configured = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!)
  const table = /^\/rest\/v1\/([a-z_]+)$/.exec(url.pathname)?.[1]
  if (!['GET','HEAD'].includes(request.method) || url.origin !== configured.origin || !table || !PUBLIC_TABLES.has(table)) {
    return Promise.resolve(new Response(JSON.stringify({message:'Read-only public pilot: request not allowed'}),{status:403,headers:{'content-type':'application/json'}}))
  }
  const headers = new Headers(request.headers)
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  headers.set('apikey',key)
  headers.set('authorization','Bearer '+key)
  return fetch(new Request(url,{method:request.method,headers,redirect:'error'}))
}
