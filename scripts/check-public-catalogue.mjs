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

// The emergency enquiry must never substitute an unknown merchant contact.
const check=await fetch(new URL('/rest/v1/site_settings?select=whatsapp&limit=1',url),{method:'GET',headers:{apikey:key,authorization:'Bearer '+key},signal:AbortSignal.timeout(15000),redirect:'error'})
if(!check.ok)throw Error('Merchant public contact unavailable')
const data=await check.json()
const digits=typeof data?.[0]?.whatsapp==='string'?data[0].whatsapp.replace(/\D/g,''):''
const normalized=/^0\d{9}$/.test(digits)?'225'+digits:digits
if(normalized!=='2250778088917')throw Error('Merchant contact diverges from previously verified public channel; stop')
console.log('PASS existing merchant public WhatsApp verified; no contact or record emitted')
