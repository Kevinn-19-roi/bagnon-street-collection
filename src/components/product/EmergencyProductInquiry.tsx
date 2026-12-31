'use client'

import { useState } from 'react'
import type { ProductDetailViewModel } from '@/components/product/product-view-model'
import ProductOptionSelector from '@/components/product/ProductOptionSelector'
import { availabilityWhatsAppUrl } from '@/lib/availability-whatsapp'

type Props = { product: ProductDetailViewModel; phone: string | null }

const labelStyle = {fontFamily:'var(--font-display)',fontSize:11,fontWeight:700,letterSpacing:'.12em',textTransform:'uppercase' as const,color:'var(--text2)'}
const buttonStyle = {width:'100%',minHeight:52,borderRadius:4,padding:'14px 18px',fontFamily:'var(--font-display)',fontSize:12,fontWeight:700,letterSpacing:'.06em',textTransform:'uppercase' as const,display:'inline-flex',alignItems:'center',justifyContent:'center',gap:9,textAlign:'center' as const}

export default function EmergencyProductInquiry({product,phone}:Props) {
  const sizes=product.sizes.filter(option=>option.value.trim()).map(({label,value})=>({label,value}))
  const colors=product.colors.filter(option=>option.value.trim()).map(({label,value,colorHex})=>({label,value,colorHex}))
  const [size,setSize]=useState(sizes.length===1?sizes[0].value:'')
  const [color,setColor]=useState(colors.length===1?colors[0].value:'')
  const [quantity,setQuantity]=useState('1')
  const variantsSelected=(!sizes.length||sizes.some(option=>option.value===size))&&(!colors.length||colors.some(option=>option.value===color))
  const href=variantsSelected&&/^([1-9]|1[0-9]|20)$/.test(quantity)
    ? availabilityWhatsAppUrl({phone,name:product.name,slug:product.slug,price:product.price,size,color,quantity:Number(quantity)})
    : null
  if (!phone) return <p role="status" style={{fontSize:13,color:'var(--text2)',lineHeight:1.65}}>Le contact WhatsApp est momentanément indisponible.</p>
  return (
    <div data-testid="emergency-product-inquiry" style={{display:'grid',gap:16,minWidth:0}}>
      {sizes.length>0&&<ProductOptionSelector label="Taille souhaitée" name="inquiry-size" options={sizes} value={size} onChange={setSize}/>}
      {colors.length>0&&<ProductOptionSelector label="Couleur souhaitée" name="inquiry-color" options={colors} value={color} onChange={setColor}/>}
      <label htmlFor="inquiry-quantity" style={{display:'grid',gap:8,...labelStyle}}>
        Quantité souhaitée
        <input id="inquiry-quantity" type="number" min="1" max="20" step="1" inputMode="numeric" value={quantity} onChange={event=>setQuantity(event.target.value)}
          style={{width:'100%',maxWidth:120,minHeight:48,border:'1px solid var(--border2)',borderRadius:4,background:'var(--bg2)',color:'var(--text)',fontFamily:'var(--font-display)',fontWeight:700,fontSize:16,padding:'10px 12px'}}/>
      </label>
      {href
        ? <a href={href} target="_blank" rel="noopener noreferrer" style={{...buttonStyle,background:'var(--btn)',color:'var(--btn-t)',cursor:'pointer'}}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.3-4.4a8.5 8.5 0 1 1 15.7-5.1Z"/><path d="M8 9c.4 3 2 4.7 5 5.5"/></svg>
            Demander cet article sur WhatsApp
          </a>
        : <button type="button" disabled style={{...buttonStyle,background:'var(--bg3)',color:'var(--text3)',cursor:'not-allowed'}}>Demander cet article sur WhatsApp</button>}
      <p style={{fontSize:12,color:'var(--text2)',lineHeight:1.6}}>
        {!variantsSelected?'Choisis les variantes souhaitées pour préparer ta demande. ':''}Nous ouvrons simplement WhatsApp avec les informations publiques de l’article. Aucun paiement ni commande n’est enregistré. La disponibilité et la livraison seront confirmées par la boutique.
      </p>
    </div>
  )
}
