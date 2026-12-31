import type { Metadata } from 'next'
import '@/styles/globals.css'

const siteUrl = 'https://bagnon-street.com'
const defaultDescription = 'Streetwear né à Abidjan. Identité, mouvement et pièces Bagnon Street Collection disponibles en Côte d’Ivoire.'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'Bagnon Street Collection',
  title: { default: 'Bagnon Street Collection', template: '%s | BSC' },
  description: defaultDescription,
  icons: {
    icon: '/brand/logo-round.jpg',
    apple: '/brand/logo-round.jpg',
  },
  openGraph: {
    title: 'Bagnon Street Collection',
    description: defaultDescription,
    url: siteUrl,
    siteName: 'Bagnon Street Collection',
    locale: 'fr_CI',
    type: 'website',
    images: [{ url: '/brand/hero-model.jpg', width: 1200, height: 630, alt: 'Bagnon Street Collection' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bagnon Street Collection',
    description: defaultDescription,
    images: ['/brand/hero-model.jpg'],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{
          __html: `(function(){try{var t=localStorage.getItem('bsc-theme')||'light';document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');}catch{}})();`
        }} />
      </head>
      <body>{process.env.NEXT_PUBLIC_CF_READONLY_PILOT === '1' && <div role="status" style={{padding:'10px 16px',background:'#171717',color:'#fff',fontSize:'13px',textAlign:'center'}}>Boutique temporairement en maintenance · Catalogue disponible · Demandes de disponibilité sur WhatsApp · Panier, paiement, compte et administration en ligne momentanément indisponibles</div>}{children}</body>
    </html>
  )
}
