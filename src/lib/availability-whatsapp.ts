// Public product availability enquiry only. No order, payment or customer data.
export const VERIFIED_BAGNON_WHATSAPP = '2250778088917'
const ORIGIN = 'https://bagnon-street.com'
function singleLine(value: string) {
  return Array.from(value, character => character.charCodeAt(0)<32||character.charCodeAt(0)===127?' ':character).join('').replace(/\s+/g,' ').trim()
}
export function availabilityContact(value?: string | null) {
  const digits = value?.replace(/\D/g, '') || ''
  const international = /^0\d{9}$/.test(digits) ? '225'+digits : digits
  return international === VERIFIED_BAGNON_WHATSAPP ? international : null
}
export type AvailabilityEnquiry = {
  phone: string | null
  name: string
  slug: string
  price: number
  size?: string
  color?: string
  quantity: number
}
export function availabilityWhatsAppUrl(input: AvailabilityEnquiry): string | null {
  const {phone,slug,price,quantity}=input
  const name=singleLine(input.name),size=singleLine(input.size||''),color=singleLine(input.color||'')
  if(phone!==VERIFIED_BAGNON_WHATSAPP || !name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !Number.isFinite(price) || price<0 || !Number.isInteger(quantity) || quantity<1 || quantity>20) return null
  const text=[
    'Bonjour Bagnon Street Collection,',
    'Je souhaite vérifier la disponibilité de cet article :',
    'Article : '+name,
    'Prix unitaire affiché : '+price.toLocaleString('fr-FR')+' FCFA',
    ...(size?['Taille souhaitée : '+size]:[]),
    ...(color?['Couleur souhaitée : '+color]:[]),
    'Quantité souhaitée : '+quantity,
    'Lien : '+ORIGIN+'/produit/'+slug,
    'Pouvez-vous me confirmer la disponibilité, le prix total et les modalités de livraison ?',
  ].join('\n')
  return 'https://wa.me/'+VERIFIED_BAGNON_WHATSAPP+'?text='+encodeURIComponent(text)
}
