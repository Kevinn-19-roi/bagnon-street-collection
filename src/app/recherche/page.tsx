import type { Metadata } from 'next'
import { permanentRedirect } from 'next/navigation'
import { getProducts } from '@/lib/database/products'
import SearchClient from '@/components/search/SearchClient'

const SITE_URL = 'https://bagnon-street.com'

type SearchPageProps = {
  searchParams?: Promise<{ q?: string | string[]; page?: string; tag?: string }>
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const params = searchParams ? await searchParams : {}
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : ''
  const title = query ? `Recherche : ${query}` : 'Recherche'
  const description = query
    ? `Résultats de recherche pour ${query} sur Bagnon Street Collection.`
    : 'Rechercher un produit Bagnon Street Collection.'

  return {
    title,
    description,
    alternates: { canonical: query ? `${SITE_URL}/recherche?q=${encodeURIComponent(query)}` : `${SITE_URL}/recherche` },
    openGraph: {
      title: `${title} - Bagnon Street Collection`,
      description,
      url: query ? `${SITE_URL}/recherche?q=${encodeURIComponent(query)}` : `${SITE_URL}/recherche`,
      type: 'website',
      images: [{ url: '/brand/hero-model.jpg', width: 1200, height: 630, alt: 'Bagnon Street Collection' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/brand/hero-model.jpg'],
    },
    robots: query ? { index: false, follow: true } : { index: false, follow: true },
  }
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = searchParams ? await searchParams : {}
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : ''
  if (params.tag === 'nouveautes') permanentRedirect('/boutique?filtre=nouveautes')
  const page = Math.max(1, Number(params.page || 1) || 1)
  const products = query
    ? await getProducts({ search: query, page, per_page: 6 })
    : { data: [], page: 1, total_pages: 1, total: 0, per_page: 6 }

  return <SearchClient initialQuery={query} initialPage={page} initialProducts={products.data} initialTotal={products.total} initialTotalPages={products.total_pages} />
}
