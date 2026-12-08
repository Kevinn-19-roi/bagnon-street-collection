import type { Metadata } from 'next'
import Link from 'next/link'
import PublicProductListing from '@/components/product/PublicProductListing'
import { getCategories } from '@/lib/database/categories'
import { getProducts } from '@/lib/database/products'

type Params = { page?: string | string[]; filtre?: string | string[] }
const base = '/boutique'
const catalogTitle = 'La boutique'
export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }): Promise<Metadata> {
  const query = await searchParams
  const isNew = query.filtre === 'nouveautes'
  const title = isNew ? 'Nouveautés' : catalogTitle
  return { title, description: 'Découvre le catalogue Bagnon Street Collection, une marque de streetwear née à Abidjan.', alternates: { canonical: isNew ? base + '?filtre=nouveautes' : base } }
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<Params> }) {
  const query = await searchParams
  const isNew = query.filtre === 'nouveautes'
  const page = typeof query.page === 'string' && /^[1-9]\d{0,3}$/.test(query.page) ? Number(query.page) : 1
  const [products, categories] = await Promise.all([getProducts({ page, per_page: 12, new_arrival: isNew ? true : undefined }), getCategories()])
  const tabs = [
    { name: 'Tout voir', href: base, active: !isNew },
    { name: 'Nouveautés', href: base + '?filtre=nouveautes', active: isNew },
    ...categories.map(category => ({ name: category.name === 'Hoodies' ? 'Sweats' : category.name, href: `/categorie/${encodeURIComponent(category.slug)}`, active: false })),
  ]
  return <PublicProductListing
    eyebrow="Bagnon Street Collection"
    title={isNew ? 'Nouveautés' : catalogTitle}
    description={isNew ? 'Les dernières pièces publiées dans la collection.' : 'Découvre toutes les pièces de la collection, en un seul endroit.'}
    filters={<nav className="shop-category-tabs" aria-label="Parcourir le catalogue">{tabs.map(tab =>
      <Link key={tab.href} className="shop-category-tab" href={tab.href} aria-current={tab.active ? 'page' : undefined}>{tab.name}</Link>)}</nav>}
    products={products.data}
    currentPage={products.page}
    totalPages={products.total_pages}
    basePath={base + (isNew ? '?filtre=nouveautes' : '')}
  />
}
