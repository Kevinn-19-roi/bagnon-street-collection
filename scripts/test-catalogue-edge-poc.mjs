import assert from "node:assert/strict";
import {createBagnonCataloguePoc} from "./catalogue-edge-poc.mjs";
const config={NEXT_PUBLIC_SUPABASE_URL:"https://awyhrfuygvvbwucooini.supabase.co",NEXT_PUBLIC_SUPABASE_ANON_KEY:"sb_publishable_synthetic_only"};
const base="https://bagnon-street.com/catalogue-poc";
let row={id:"fixture",slug:"article",name:"Article synthétique",price:1000,old_price:1500,stock:2,active:true,images:[{id:"im",image_url:"/products/fixture.jpg",display_order:0}],customer_email:"must-not-leak"};
let calls=0;
const handler=createBagnonCataloguePoc(config,async (u,o)=>{
 calls++;assert.equal(u.origin,config.NEXT_PUBLIC_SUPABASE_URL);assert.equal(u.pathname,"/rest/v1/products");assert.equal(o.method,"GET");assert.equal(o.cache,"no-store");assert.equal(o.headers.apikey,config.NEXT_PUBLIC_SUPABASE_ANON_KEY);assert.equal(u.searchParams.get("active"),"eq.true");assert.equal(u.searchParams.get("limit"),"12");assert.ok(!u.searchParams.get("select").includes("*"));return Response.json([row],{headers:{"content-range":"0-0/1"}})
});
const first=await handler(new Request(base));assert.equal(first.status,200);assert.equal(first.headers.get("cache-control"),"no-store");assert.equal((await first.json()).data[0].price,1000);
row={...row,price:1200,stock:0};
const second=await handler(new Request(base));const data=(await second.json()).data[0];assert.equal(data.price,1200);assert.equal(data.stock,0);assert.ok(!("customer_email" in data));assert.equal(calls,2);
for(const [url,opts] of [[base+"?select=*",{}],[base+"?page=0",{}],[base+"?page=1&page=2",{}],[base,{method:"POST"}],[base,{headers:{Cookie:"synthetic=1"}}],[base,{headers:{Authorization:"Bearer synthetic"}}],["https://elsewhere.invalid/catalogue-poc",{}]]){
 const r=await handler(new Request(url,opts));assert.ok(r.status>=400)
}
assert.equal(calls,2,"rejected requests touch database");
row={...row,active:false};assert.equal((await handler(new Request(base))).status,503);
assert.throws(()=>createBagnonCataloguePoc({...config,NEXT_PUBLIC_SUPABASE_ANON_KEY:"sb_secret_fake_service_key"}));
console.log("POC synthetic fresh price/stock, exact projection/pagination, no writes/cache/session/private fields verified.");
if(process.env.PUBLIC_CONFIG){
 const real=createBagnonCataloguePoc(JSON.parse(process.env.PUBLIC_CONFIG));
 let total=0;
 for(const suffix of ["","?page=2","?filtre=nouveautes"]){
  if(suffix==="?page=2"&&total<=12)continue;
  const t=performance.now(),r=await real(new Request(base+suffix));assert.equal(r.status,200,suffix);
  const v=await r.json();if(!suffix)total=v.total;assert.ok(v.data.length<=12&&v.total>=v.data.length);assert.equal(r.headers.get("cache-control"),"no-store");
  console.log("Real anonymous current catalogue",suffix||"first page","rows",v.data.length,"total",v.total,"wall ms",Math.round(performance.now()-t));
 }
}
