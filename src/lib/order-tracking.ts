import 'server-only'
import { isTrackingTokenValid, signTrackingReference } from './order-tracking-token'

function secret() {
  return process.env.ORDER_TRACKING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
}

export function hasGuestOrderAccess(reference: string, token: unknown) {
  return isTrackingTokenValid(reference, token, secret())
}

export function orderTrackingPath(reference: string) {
  const key = secret()
  if (!key) throw new Error('Order tracking is not configured.')
  return `/commande/${encodeURIComponent(reference)}?access=${signTrackingReference(reference, key)}`
}
