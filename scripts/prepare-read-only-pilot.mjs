// Validate only a flat allowlist of public Supabase config, never output values.
import fs from 'node:fs'
const names = ['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_ANON_KEY','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY']
let config
try {
  const data = JSON.parse(process.env.CLOUDFLARE_BAGNON_CONFIG_JSON || '{}')
  if (Object.keys(data).length !== names.length || names.some(k=>typeof data[k]!=='string'||!data[k]||/[\r\n]/.test(data[k]))) throw Error()
  const url = new URL(data.NEXT_PUBLIC_SUPABASE_URL)
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url.href)) throw Error()
  for (const name of names.slice(1)) {
    const key=data[name]
    if (key.startsWith('sb_publishable_')) continue
    const parts=key.split('.')
    if(parts.length!==3||JSON.parse(Buffer.from(parts[1],'base64url').toString()).role!=='anon') throw Error()
  }
  config=data
} catch { throw new Error('Public Supabase config missing/invalid; refusing build') }
if (!process.env.GITHUB_ENV) throw new Error('GitHub env file required')
for(const k of names) console.log('::add-mask::'+config[k])
const vars={...config,CF_READ_ONLY_PILOT:'1',NEXT_PUBLIC_CF_READONLY_PILOT:'1',NEXT_PUBLIC_SITE_URL:'https://bagnon-street.com'}
fs.appendFileSync(process.env.GITHUB_ENV,Object.entries(vars).map(([k,v])=>k+'='+v+'\n').join(''))
const cfg=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'))
cfg.name='bagnon-street-emergency-catalogue'
cfg.main='scripts/read-only-pilot.mjs'
cfg.assets.run_worker_first=true
cfg.services=[{binding:'WORKER_SELF_REFERENCE',service:cfg.name}]
cfg.vars=vars
cfg.workers_dev=true
cfg.preview_urls=false
cfg.observability={enabled:true,logs:{enabled:true,invocation_logs:false,head_sampling_rate:0}}
fs.writeFileSync('wrangler.pilot.json',JSON.stringify(cfg,null,2),{mode:0o600})
console.log('Public-key-only configuration validated; no values printed.')
