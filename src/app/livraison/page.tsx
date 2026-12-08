import type { Metadata } from 'next'
import Link from 'next/link'
import { getDeliverySettings } from '@/lib/database/delivery'
import { formatPrice } from '@/lib/helpers/slugify'
import { getConfiguredOutsideShipping } from '@/lib/shipping'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Livraison : zones et tarifs',
  description: 'Consulte les zones desservies et les tarifs de livraison de Bagnon Street.',
  alternates: { canonical: '/livraison' },
}

const list = { margin: 0, padding: 0, listStyle: 'none', borderTop: '1px solid var(--border)' } as const
const row = { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '13px 0', borderBottom: '1px solid var(--border)', alignItems: 'baseline' } as const

export default async function DeliveryPage() {
  const { available, settings, zones } = await getDeliverySettings()
  const freeFrom = Number(settings?.free_shipping_from ?? 0)
  const priceLabel = (amount: number) => amount === 0 ? 'Offerte' : formatPrice(amount)

  return (
    <main style={{ width: 'min(100%, 760px)', margin: '0 auto', padding: 'clamp(34px,6vw,80px) var(--px)', minHeight: '65vh' }}>
      <Link href="/boutique" style={{ color: 'var(--text2)', fontSize: 13 }}>← Retour à la boutique</Link>
      <h1 style={{ margin: '24px 0 12px', fontSize: 'clamp(32px,7vw,58px)', lineHeight: 1.03 }}>Livraison</h1>
      <p style={{ color: 'var(--text2)', lineHeight: 1.7, marginBottom: 26 }}>Choisis ta destination à la commande. Le montant final de la livraison s’affiche avant la confirmation.</p>
      {available ? (
        <>
          {freeFrom > 0 && <p style={{ marginBottom: 24, padding: 14, background: 'var(--bg2)', border: '1px solid var(--border)' }}>Livraison offerte à partir de {formatPrice(freeFrom)} d’articles.</p>}
          {zones.length > 0 && (
            <section aria-labelledby="delivery-local" style={{ marginBottom: 26 }}>
              <h2 id="delivery-local" style={{ fontSize: 17, marginBottom: 12 }}>Abidjan et alentours</h2>
              <ul style={list}>
                {zones.map(zone => <li key={zone.id} style={row}><span>{zone.name}</span><strong style={{ whiteSpace: 'nowrap' }}>{priceLabel(zone.price)}</strong></li>)}
              </ul>
            </section>
          )}
          <section aria-labelledby="delivery-outside" style={{ marginBottom: 26 }}>
            <h2 id="delivery-outside" style={{ fontSize: 17, marginBottom: 12 }}>Hors Abidjan et alentours</h2>
            <ul style={list}><li style={row}><span>Expédition</span><strong style={{ whiteSpace: 'nowrap' }}>{priceLabel(getConfiguredOutsideShipping(settings))}</strong></li></ul>
            <p style={{ color: 'var(--text2)', lineHeight: 1.6, marginTop: 12 }}>Indique la ville de destination lorsque tu passes commande.</p>
          </section>
        </>
      ) : <p role="status" style={{ marginBottom: 26 }}>Les tarifs ne s’affichent pas pour le moment. Réessaie dans un instant.</p>}
      <p style={{ color: 'var(--text2)', lineHeight: 1.7 }}>Une question sur le délai vers ta destination ? <Link href="/#contact" style={{ textDecoration: 'underline' }}>Contacte Bagnon Street</Link>.</p>
    </main>
  )
}
