import { createHmac, timingSafeEqual } from 'node:crypto'

export function signTrackingReference(reference: string, secret: string) {
  return createHmac('sha256', secret).update('bagnon:order-tracking:v1\0').update(reference).digest('base64url')
}

export function isTrackingTokenValid(reference: string, token: unknown, secret: string) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token) || !secret) return false
  const expected = signTrackingReference(reference, secret)
  return timingSafeEqual(Buffer.from(token), Buffer.from(expected))
}
