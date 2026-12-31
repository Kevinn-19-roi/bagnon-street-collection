// Read-only catalogue adapter POC. Not imported by the application or deployed.
// First-class public card projection, fresh exact Supabase data, no SSR and no writes.
const REF="awyhrfuygvvbwucooini",ORIGIN="https://"+REF+".supabase.co";
const SELECT="id,slug,name,price,old_price,stock,active,featured,new_arrival,on_sale,created_at,category_id,collection_id,images:product_images(id,image_url,display_order)";
function anon(key){
 if(typeof key!=="string"||!key)return false;
 if(key.startsWith("sb_publishable_"))return key.length>20;
 try{const claims=JSON.parse(atob(key.split(".")[1].replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(key.split(".")[1].length/4)*4,"=")));return claims.role==="anon"&&claims.ref===REF}catch{return false}
}
function reply(body,status=200){return Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}})}
function card(x){
 if(!x||x.active!==true||typeof x.id!=="string"||typeof x.slug!=="string"||typeof x.name!=="string"||!x.name||x.price==null||x.stock==null||!Number.isFinite(Number(x.price))||Number(x.price)<0||!Number.isInteger(Number(x.stock))||Number(x.stock)<0)throw Error("Invalid public row");
 if(x.old_price!=null&&(!Number.isFinite(Number(x.old_price))||Number(x.old_price)<0))throw Error("Invalid old price");
 return {id:x.id,slug:x.slug,name:x.name,price:Number(x.price),old_price:x.old_price==null?null:Number(x.old_price),stock:Number(x.stock),active:true,featured:!!x.featured,new_arrival:!!x.new_arrival,on_sale:!!x.on_sale,category_id:x.category_id,collection_id:x.collection_id,created_at:x.created_at,
 images:(x.images||[]).map(i=>({id:i.id,image_url:i.image_url,display_order:i.display_order})).sort((a,b)=>a.display_order-b.display_order)};
}
export function createBagnonCataloguePoc(config,fetcher=fetch){
 if(config.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,"")!==ORIGIN||!anon(config.NEXT_PUBLIC_SUPABASE_ANON_KEY))throw Error("Anonymous public configuration required");
 const key=config.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 return async req=>{
  const u=new URL(req.url);
  if(req.method!=="GET"||u.host!=="bagnon-street.com"||u.protocol!=="https:"||u.pathname!=="/catalogue-poc"||req.headers.has("authorization")||req.headers.has("cookie"))return reply({error:"Read-only public POC"},403);
  if([...u.searchParams.keys()].some(k=>!["page","filtre"].includes(k)||u.searchParams.getAll(k).length!==1))return reply({error:"Unsupported filter"},400);
  const page=u.searchParams.get("page")||"1",filter=u.searchParams.get("filtre");
  if(!/^[1-9]\d{0,2}$/.test(page)||filter&&filter!=="nouveautes")return reply({error:"Invalid page/filter"},400);
  const n=Number(page),per=12,q=new URL(ORIGIN+"/rest/v1/products");
  q.searchParams.set("select",SELECT);q.searchParams.set("active","eq.true");q.searchParams.set("order","created_at.desc,id.asc");q.searchParams.set("offset",String((n-1)*per));q.searchParams.set("limit",String(per));
  if(filter)q.searchParams.set("new_arrival","eq.true");
  const h={apikey:key,Accept:"application/json",Prefer:"count=exact","Cache-Control":"no-cache"};
  if(!key.startsWith("sb_publishable_"))h.Authorization="Bearer "+key;
  try{
   const r=await fetcher(q,{method:"GET",headers:h,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
   if(r.status!==200&&r.status!==206)return reply({error:"Catalogue indisponible"},503);
   const data=await r.json(),range=r.headers.get("content-range")||"",total=Number(range.split("/").at(-1));
   if(!Array.isArray(data)||data.length>per||range.split("/").length!==2||!/^[0-9]+$/.test(range.split("/")[1])||!Number.isInteger(total)||total<0)return reply({error:"Catalogue indisponible"},503);
   return reply({data:data.map(card),total,page:n,per_page:per,total_pages:Math.ceil(total/per)});
  }catch{return reply({error:"Catalogue indisponible"},503)}
 };
}
