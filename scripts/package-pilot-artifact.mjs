// Produce a minimal independently deployable bundle after the pilot tests pass.
// Public Supabase anon configuration is intentionally public; privileged keys are forbidden.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const target = 'artifacts/bagnon-readonly-pilot'
const input = '.wrangler/pilot-dry-run'
const cfg=JSON.parse(fs.readFileSync('wrangler.pilot.json','utf8'))
assert.equal(cfg.name,'bagnon-street-readonly-pilot')
assert.equal(cfg.vars.CF_READ_ONLY_PILOT,'1')
assert.ok(!process.env.SUPABASE_SERVICE_ROLE_KEY && !process.env.CLOUDFLARE_API_TOKEN && !process.env.CLOUDFLARE_ACCOUNT_ID)
const url=cfg.vars.NEXT_PUBLIC_SUPABASE_URL
const key=cfg.vars.NEXT_PUBLIC_SUPABASE_ANON_KEY
assert.ok(/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url))
assert.ok(key.startsWith('sb_publishable_') || JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role==='anon')
const bundle=fs.readdirSync(input,{withFileTypes:true}).filter(f=>f.isFile()&&/\.(?:m?js)$/.test(f.name))
assert.equal(bundle.length,1,'Expected one fully bundled worker')
fs.rmSync(target,{recursive:true,force:true})
fs.mkdirSync(target,{recursive:true})
const worker=fs.readFileSync(path.join(input,bundle[0].name),'utf8').replace(/\n\/\/# sourceMappingURL=[^\n]+\s*$/,'\n')
fs.writeFileSync(path.join(target,'worker.js'),worker)
const config={
 name:cfg.name,
 main:'worker.js',
 compatibility_date:cfg.compatibility_date,
 compatibility_flags:cfg.compatibility_flags,
 no_bundle:true,
 find_additional_modules:false,
 workers_dev:true,
 preview_urls:false,
 assets:{directory:'assets',binding:'ASSETS',run_worker_first:true},
 vars:{NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_ANON_KEY:key,CF_READ_ONLY_PILOT:'1'},
}
fs.writeFileSync(path.join(target,'wrangler.json'),JSON.stringify(config,null,2)+'\n')
const assets='.open-next/assets'
for(const item of ['brand','products','_next/static']){
  fs.cpSync(path.join(assets,item),path.join(target,'assets',item),{recursive:true,errorOnExist:true})
}
fs.writeFileSync(path.join(target,'assets','_headers'),'/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Cache-Control: private, no-store\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n')
function walk(dir){
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>{
  const p=path.join(dir,f.name)
  assert.ok(!f.isSymbolicLink(),'Symlink forbidden in package')
  assert.ok(!f.name.startsWith('.')&&!/\.(map|pem|p12|key|env)$/i.test(f.name),'Sensitive or debug file forbidden')
  return f.isDirectory()?walk(p):[p]
 })
}
const files=walk(target).sort()
for(const f of files){
 if(!/\.(js|mjs|json|css|html|txt|svg)$/.test(f)&&path.basename(f)!=='_headers')continue
 const body=fs.readFileSync(f,'utf8')
 assert.ok(!/sb_secret_[a-zA-Z0-9_-]{20,}/.test(body),'Potential privileged Supabase credential')
 for(const [,payload] of body.matchAll(/eyJ[a-zA-Z0-9_-]+\.([a-zA-Z0-9_-]+)\.[a-zA-Z0-9_-]{20,}/g)){
  let claims
  try{claims=JSON.parse(Buffer.from(payload,'base64url'))}catch{continue}
  assert.ok(claims.role!=='service_role','Privileged JWT forbidden')
 }
}
const manifest=files.map(f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')+'  '+path.relative(target,f)).join('\n')+'\n'
fs.writeFileSync(path.join(target,'SHA256SUMS'),manifest)
console.log('Artifact files:',files.length+1)
console.log('Manifest SHA256:',createHash('sha256').update(manifest).digest('hex'))
console.log('Wrangler:',JSON.parse(fs.readFileSync('node_modules/wrangler/package.json','utf8')).version)
