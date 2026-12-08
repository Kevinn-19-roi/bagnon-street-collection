'use client'

import { useState } from 'react'

export default function CopyOrderLink() {
  const [status, setStatus] = useState<'ready' | 'copied' | 'manual'>('ready')

  async function copyLink() {
    try {
      const current = new URL(window.location.href)
      const access = current.searchParams.get('access')
      if (!access) throw new Error('Missing private link')
      const link = new URL(current.pathname, current.origin)
      link.searchParams.set('access', access)
      await navigator.clipboard.writeText(link.toString())
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }

  return (
    <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
      <button type="button" onClick={copyLink} style={{ padding: '10px 0', background: 'none', color: 'var(--text)', font: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}>Copier mon lien privé de suivi</button>
      <p role="status" style={{ color: 'var(--text2)', fontSize: 12, lineHeight: 1.6 }}>
        {status === 'copied' ? 'Lien copié. Garde-le pour toi.' : status === 'manual' ? 'Copie l’adresse depuis la barre de ton navigateur et garde-la pour toi.' : 'Conserve ce lien pour retrouver ta commande, même sans compte.'}
      </p>
    </div>
  )
}
