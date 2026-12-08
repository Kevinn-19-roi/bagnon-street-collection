import assert from 'node:assert/strict'
import test from 'node:test'
import { parseWaveTransactionReference, waveConfirmationError } from '../src/lib/payments/manual-wave.ts'

test('manual Wave requires a reference recorded from the receipt', () => {
  assert.equal(parseWaveTransactionReference('  T_TEST-123  '), 'T_TEST-123')
  for (const invalid of ['  ', '', 'ab', 'a b', 't'.repeat(129), null]) {
    assert.equal(parseWaveTransactionReference(invalid), null)
  }
})

test('manual Wave distinguishes already confirmed, inventory and duplicate references', () => {
  assert.equal(waveConfirmationError({ code: '23505' }), 'wave-reference-used')
  assert.equal(waveConfirmationError({ message: 'Stock insuffisant pour un produit de la commande.' }), 'wave-stock')
  assert.equal(waveConfirmationError({ message: 'Cette commande a deja ete confirmee.' }), 'wave-already-confirmed')
  assert.equal(waveConfirmationError({ code: 'PGRST202' }), 'wave-rpc-missing')
})
