import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isTrackingTokenValid, signTrackingReference } from '../src/lib/order-tracking-token.ts'
import { combinedStockError } from '../src/lib/checkout-inventory.ts'
import { getConfiguredOutsideShipping, selectCheckoutDelivery } from '../src/lib/shipping.ts'
import { publicPhone, socialProfileURL } from '../src/lib/public-links.ts'

test('a private token authorizes only its intended order', () => {
  const reference = 'ORDER-FIXTURE-001'
  const secret = 'only-used-by-this-test'
  const token = signTrackingReference(reference, secret)
  assert.equal(isTrackingTokenValid(reference, token, secret), true)
  assert.equal(isTrackingTokenValid(reference, undefined, secret), false)
  assert.equal(isTrackingTokenValid('ORDER-FIXTURE-002', token, secret), false)
  assert.equal(isTrackingTokenValid(reference, token, 'different-test-secret'), false)
})

test('checkout uses only selected active zones and respects zero shipping', () => {
  const zones = [{ id: 'local', name: 'Cocody', slug: 'cocody', active: true, price: 0, display_order: 1 }]
  const checkout = (deliveryArea, outsideCity) => selectCheckoutDelivery({zones, deliveryArea, outsideCity, outsideShippingCost: 0})
  assert.equal(checkout('local').price, 0)
  assert.equal(checkout('retired', 'Bouaké'), null)
  assert.equal(checkout('outside-abidjan',' '), null)
  assert.equal(checkout('outside-abidjan','Bouaké').price, 0)
  assert.equal(getConfiguredOutsideShipping({ outside_abidjan_shipping_cost: 0, shipping_cost: 2500 }), 0)
})

test('a basket with multiple variants still respects the global item stock', () => {
  const product = { id:'sample', name:'Sweat QA', stock:2, sizes:[{size:'M',stock:2},{size:'L',stock:2}] }
  assert.equal(combinedStockError([{ product, quantity:1, size:'M' },{ product, quantity:1, size:'L' }]), null)
  assert.match(combinedStockError([{ product, quantity:2, size:'M' },{ product, quantity:1, size:'L' }]), /Stock insuffisant/)
})

test('footer publishes direct branded profiles and international telephone links', () => {
  const g = 'https://www.instagram.com/example'
  assert.equal(socialProfileURL(g, 'instagram'), g)
  const wrapper = 'https://www.bing.com/ck/a?u=a1' + Buffer.from(g).toString('base64url')
  assert.equal(socialProfileURL(wrapper, 'instagram'), g)
  assert.equal(socialProfileURL(wrapper, 'tiktok'), null)
  assert.equal(publicPhone('07 00 00 00 00'), '+2250700000000')
})
