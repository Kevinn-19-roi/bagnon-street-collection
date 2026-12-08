export type InventoryLine = {
  product: { id: string; name: string; stock: number; sizes?: { size: string; stock: number }[]; colors?: { color_name: string; stock: number }[] }
  quantity: number
  size?: string | null
  color?: string | null
}

// A size and a color both draw from the whole product stock.
export function combinedStockError(lines: InventoryLine[]) {
  const bins = new Map<string, number>()
  for (const line of lines) {
    const product = line.product
    const checks: Array<[string, number, string]> = [[`${product.id}:total`, product.stock, product.name]]
    const size = product.sizes?.find(x => x.size === line.size)
    const color = product.colors?.find(x => x.color_name === line.color)
    if (size) checks.push([`${product.id}:size:${size.size}`, size.stock, `${product.name} en taille ${size.size}`])
    if (color) checks.push([`${product.id}:color:${color.color_name}`, color.stock, `${product.name} en couleur ${color.color_name}`])
    for (const [key, available, label] of checks) {
      const requested = (bins.get(key) ?? 0) + line.quantity
      if (requested > available) return `Stock insuffisant pour ${label}. Modifie la quantité dans ton panier.`
      bins.set(key, requested)
    }
  }
  return null
}
