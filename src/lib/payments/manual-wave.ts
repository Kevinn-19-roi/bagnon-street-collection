export function parseWaveTransactionReference(value: unknown) {
  if (typeof value !== 'string') return null
  const reference = value.trim()
  return reference.length >= 3 && reference.length <= 128 && !/\s/.test(reference) ? reference : null
}

export function waveConfirmationError(error: { code?: string; message?: string }) {
  const message = error.message ?? ''
  if (error.code === 'PGRST202' || error.code === '42883') return 'wave-rpc-missing'
  if (error.code === '23505' || message.includes('reference de transaction est deja utilisee')) return 'wave-reference-used'
  if (error.code === '23514' || message.includes('Stock insuffisant')) return 'wave-stock'
  if (message.includes('a deja ete confirmee')) return 'wave-already-confirmed'
  if (message.includes('annulee ne peut pas')) return 'invalid-transition'
  return 'wave-confirm-failed'
}
