// Read connectivity only. No records printed, no count, no secrets, no writes.
const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
for (const [table,clause] of [['products','select=id&active=eq.true&limit=1'],['categories','select=id&active=eq.true&limit=1'],['collections','select=id&active=eq.true&limit=1'],['gallery_items','select=id&active=eq.true&limit=1'],['video_items','select=id&active=eq.true&limit=1'],['site_settings','select=shipping_cost&limit=1'],['delivery_zones','select=id&active=eq.true&limit=1']]) {
  let response
  try { response=await fetch(new URL('/rest/v1/'+table+'?'+clause,url),{method:'GET',headers:{apikey:key,authorization:'Bearer '+key},signal:AbortSignal.timeout(15000),redirect:'error'}) } catch {throw Error('Connectivity failed: '+table)}
  if (!response.ok) throw Error('Public read failed: '+table+' HTTP '+response.status)
  if (!Array.isArray(await response.json())) throw Error('Unexpected public response: '+table)
  console.log('PASS read-only',table,response.status)
}
