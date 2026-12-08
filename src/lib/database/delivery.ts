import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import type { DeliveryZone } from '@/lib/shipping'

export async function getDeliverySettings() {
  const db = createAdminClient()
  const [settings, zones] = await Promise.all([
    db.from('site_settings').select('shipping_cost, free_shipping_from, outside_abidjan_shipping_cost').limit(1).maybeSingle(),
    db.from('delivery_zones').select('id, name, slug, price, active, display_order').eq('active', true)
      .order('display_order', { ascending: true }).order('name', { ascending: true }),
  ])
  return {
    available: !settings.error && !zones.error,
    settings: settings.data,
    zones: (zones.data ?? []) as DeliveryZone[],
  }
}
