import Image from 'next/image'
import Link from 'next/link'
import CopyOrderLink from '@/components/checkout/CopyOrderLink'
import { getCustomerOrderByNumberAndEmail, getOrderByNumber } from '@/lib/database/orders'
import { createClient } from '@/lib/supabase/server'
import { hasGuestOrderAccess } from '@/lib/order-tracking'
import { createAdminClient } from '@/lib/supabase/admin'
import { formatPrice, formatDate } from '@/lib/helpers/slugify'
import { getWaveManualPaymentUrl } from '@/lib/payments/wave'
import { buildWhatsappUrl, ORDER_TRACKING_STEPS, orderTrackingLabel, paymentLabel, TRACKING_DONE_MARK } from '@/lib/whatsapp'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Suivi de commande',
  robots: { index: false, follow: false },
}

type ConfirmationPageProps = {
  params: Promise<{ reference: string }>
  searchParams: Promise<{ access?: string | string[] }>
}

function trackingStepIndex(status: string) {
  if (status === 'delivered') return 2
  if (status === 'shipped') return 1
  return 0
}

function deliveryPlace(order: Awaited<ReturnType<typeof getOrderByNumber>>) {
  if (!order) return null
  if (order.delivery_type === 'outside') return order.delivery_destination ? `Expédition : ${order.delivery_destination}` : 'Expédition hors Abidjan'
  if (order.delivery_label || order.delivery_destination) return `Livraison : ${order.delivery_label || order.delivery_destination}`
  return order.customer?.city || null
}

async function getSiteWhatsapp() {
  const adminClient = createAdminClient()
  const { data } = await adminClient
    .from('site_settings')
    .select('whatsapp')
    .limit(1)
    .maybeSingle()

  return data?.whatsapp || null
}

export default async function OrderConfirmationPage({ params, searchParams }: ConfirmationPageProps) {
  const [{ reference }, { access }] = await Promise.all([params, searchParams])
  const guest = hasGuestOrderAccess(reference, access)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const owned = user?.email && user.email_confirmed_at
    ? await getCustomerOrderByNumberAndEmail(reference, user.email)
    : null
  const order = owned || (guest ? await getOrderByNumber(reference) : null)

  if (!order) return (
    <main className="private-order-notice">
      <h1>Suivi privé de commande</h1>
      <p>Utilise le lien privé reçu après ton achat ou connecte-toi au compte utilisé pour la commande.</p>
      <p><Link href="/connexion?redirect=/commandes">Me connecter</Link> · <Link href="/#contact">Contacter Bagnon Street</Link></p>
    </main>
  )

  const siteWhatsapp = await getSiteWhatsapp()
  const stepIndex = trackingStepIndex(order.order_status)
  const isCancelled = order.order_status === 'cancelled'
  const showWaveManualPayment = order.payment_method === 'wave' && order.payment_status === 'unpaid' && ['pending', 'confirmed'].includes(order.order_status)
  const clientWhatsappUrl = buildWhatsappUrl(siteWhatsapp, `Bonjour, je souhaite un renseignement au sujet de ma commande ${order.order_number}.`)

  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' }}>
      <header style={{ padding: '18px var(--px)', borderBottom: '1px solid var(--border)', background: 'var(--nav-bg)', backdropFilter: 'blur(18px)', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <Link href="/boutique" style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--text2)' }}>
            Retour à la boutique
          </Link>
          <Link href="/profil" style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--red)' }}>
            Mon compte
          </Link>
        </div>
      </header>

      <style>{`
        @media(max-width:760px){
          .client-order-grid{grid-template-columns:1fr!important;}
          .client-tracking-line{display:none!important;}
          .client-tracking-steps{grid-template-columns:1fr!important;}
        }
      `}</style>

      <section style={{ padding: 'clamp(30px,6vw,70px) var(--px)' }}>
        <div className="client-order-grid" style={{ maxWidth: 1120, margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(280px,360px)', gap: 'clamp(22px,4vw,42px)', alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: 18 }}>
            <div>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 10, fontWeight: 700, letterSpacing: '.28em', textTransform: 'uppercase', color: '#4CAF50', marginBottom: 10 }}>Commande reçue</p>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(30px,6vw,58px)', lineHeight: 1, letterSpacing: '-.03em', marginBottom: 12 }}>Merci pour ta commande</h1>
              <p style={{ color: 'var(--text2)', fontSize: 14, lineHeight: 1.8 }}>Référence : <strong style={{ color: 'var(--text)' }}>{order.order_number}</strong></p>
            </div>

            <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 6, padding: 16 }}>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700, letterSpacing: '.16em', textTransform: 'uppercase', marginBottom: 16 }}>Suivi de commande</p>
              {isCancelled ? <p>Cette commande est annulée.</p> : <div style={{ position: 'relative' }}>
                <div className="client-tracking-line" style={{ position: 'absolute', top: 18, left: '16%', right: '16%', height: 1, background: 'var(--border)' }} />
                <div className="client-tracking-steps" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, position: 'relative' }}>
                  {ORDER_TRACKING_STEPS.map((label, index) => {
                    const done = index < stepIndex
                    const active = index === stepIndex
                    return (
                      <div key={label} style={{ display: 'grid', justifyItems: 'center', gap: 8, textAlign: 'center', color: done || active ? 'var(--text)' : 'var(--text3)' }}>
                        <span style={{ width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', background: done ? '#4CAF50' : active ? 'var(--red)' : 'var(--bg3)', fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 800 }}>
                          {done ? TRACKING_DONE_MARK : index + 1}
                        </span>
                        <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>{label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>}
            </div>

            <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 6, padding: 16 }}>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700, letterSpacing: '.16em', textTransform: 'uppercase', marginBottom: 14 }}>Articles</p>
              <div style={{ display: 'grid', gap: 12 }}>
                {order.items?.map((item: any) => (
                  <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '58px 1fr', gap: 10, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                    <div style={{ position: 'relative', width: 58, height: 72, background: 'var(--bg3)', borderRadius: 4, overflow: 'hidden' }}>
                      {item.product?.images?.[0]?.image_url && <Image src={item.product.images[0].image_url} alt={item.product.name || ''} fill sizes="58px" style={{ objectFit: 'cover' }} />}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700 }}>{item.product?.name}</p>
                      {[item.selected_size ? `Taille ${item.selected_size}` : null, item.selected_color].filter(Boolean).length > 0 && (
                        <p style={{ color: 'var(--text3)', fontSize: 11, marginTop: 3 }}>{[item.selected_size ? `Taille ${item.selected_size}` : null, item.selected_color].filter(Boolean).join(' \u00b7 ')}</p>
                      )}
                      <p style={{ color: 'var(--text2)', fontSize: 12, marginTop: 5 }}>{item.quantity} x {formatPrice(item.price)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {owned ? <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 6, padding: 16 }}>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700, letterSpacing: '.16em', textTransform: 'uppercase', marginBottom: 14 }}>Informations client</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}>
                {[
                  ['Nom', order.customer?.fullname],
                  ['Téléphone', order.customer?.phone],
                  ['Email', order.customer?.email || 'Non renseigné'],
                  ['Destination', deliveryPlace(order)],
                  ['Adresse', order.customer?.address],
                ].map(([label, value]) => (
                  <div key={label || ''}>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--text3)', letterSpacing: '.12em', textTransform: 'uppercase', marginBottom: 5 }}>{label}</p>
                    <p style={{ fontSize: 13, color: 'var(--text)' }}>{value || 'Non renseigné'}</p>
                  </div>
                ))}
              </div>
              {order.notes && <p style={{ color: 'var(--text2)', fontSize: 13, lineHeight: 1.7, marginTop: 14, whiteSpace: 'pre-wrap' }}>{order.notes}</p>}
            </div> : null}
          </div>

          <aside style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 6, padding: 18, position: 'sticky', top: 82 }}>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700, letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--text2)', marginBottom: 16 }}>Récapitulatif</p>
            <div style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: 'var(--text2)', fontSize: 13 }}><span>Sous-total</span><span>{formatPrice(order.subtotal)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: 'var(--text2)', fontSize: 13 }}><span>Livraison</span><span>{order.shipping_cost === 0 ? 'Offerte' : formatPrice(order.shipping_cost)}</span></div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', gap: 12 }}><span style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>Total</span><strong style={{ fontFamily: 'var(--font-display)', fontSize: 17 }}>{formatPrice(order.total)}</strong></div>
            </div>
            <div style={{ display: 'grid', gap: 9, color: 'var(--text2)', fontSize: 13, marginBottom: 16 }}>
              <p>Suivi : {orderTrackingLabel(order.order_status)}</p>
              <p>Paiement : {paymentLabel(order.payment_status)}</p>
              <p>Date : {formatDate(order.created_at)}</p>
            </div>
            {showWaveManualPayment && (
              <div style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
                <h2 style={{ fontSize: 17 }}>Paiement en attente</h2>
                <p style={{ color: 'var(--text2)', fontSize: 13, lineHeight: 1.65 }}>
                  Dans Wave, saisis exactement <strong>{formatPrice(order.total)}</strong> et garde ton reçu.
                  Si tu as déjà payé, ne paie pas une deuxième fois : l’équipe vérifiera la transaction avant de confirmer ta commande.
                </p>
                <a href={getWaveManualPaymentUrl()} target="_blank" rel="noopener noreferrer" style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#1EC6FF', color: '#041018', borderRadius: 3, padding: '13px', fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                  Ouvrir Wave pour payer
                </a>
              </div>
            )}
            {clientWhatsappUrl && (
              <a href={clientWhatsappUrl} target="_blank" rel="noopener noreferrer" style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#25D366', color: '#041018', borderRadius: 3, padding: '13px', fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 10 }}>
                Besoin d’aide ? Écrire sur WhatsApp
              </a>
            )}
            {guest && <CopyOrderLink />}
          </aside>
        </div>
      </section>
    </main>
  )
}
