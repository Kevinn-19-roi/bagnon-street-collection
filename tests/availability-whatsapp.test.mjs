import assert from 'node:assert/strict'
import {test} from 'node:test'
import {availabilityContact,availabilityWhatsAppUrl,VERIFIED_BAGNON_WHATSAPP} from '../src/lib/availability-whatsapp.ts'
const item={phone:VERIFIED_BAGNON_WHATSAPP,name:'T-shirt édition',slug:'t-shirt-edition',price:5500,size:'M',color:'Noir',quantity:2}
test('only the existing validated public shop number is accepted',()=>{
 assert.equal(availabilityContact('+225 07 78 08 89 17'),VERIFIED_BAGNON_WHATSAPP)
 assert.equal(availabilityContact('0778088917'),VERIFIED_BAGNON_WHATSAPP)
 assert.equal(availabilityContact('+225 07 00 00 00 00'),null)
 assert.equal(availabilityContact(null),null)
 assert.equal(availabilityWhatsAppUrl({...item,phone:'2250700000000'}),null)
})
test('manual enquiry contains only exact public item fields and no payment or personal data',()=>{
 const link=new URL(availabilityWhatsAppUrl(item))
 assert.equal(link.origin,'https://wa.me')
 assert.equal(link.pathname,'/'+VERIFIED_BAGNON_WHATSAPP)
 const text=link.searchParams.get('text')
 for(const marker of ['T-shirt édition',(5500).toLocaleString('fr-FR')+' FCFA','Taille souhaitée : M','Couleur souhaitée : Noir','Quantité souhaitée : 2','https://bagnon-street.com/produit/t-shirt-edition','confirmer la disponibilité']) assert.ok(text.includes(marker))
 assert.doesNotMatch(text,/Nom du client|Téléphone :|Adresse :|Commande :|Paiement confirmé|Payé :/i)
 assert.equal(availabilityWhatsAppUrl({...item,quantity:0}),null)
 assert.equal(availabilityWhatsAppUrl({...item,quantity:21}),null)
 assert.equal(availabilityWhatsAppUrl({...item,slug:'../admin'}),null)
})

test('products without variants need no invented fields',()=>{const url=new URL(availabilityWhatsAppUrl({...item,size:undefined,color:undefined,quantity:1})); const text=url.searchParams.get('text'); assert.doesNotMatch(text,/Taille souhaitée|Couleur souhaitée/); assert.match(text,/Quantité souhaitée : 1/);})
