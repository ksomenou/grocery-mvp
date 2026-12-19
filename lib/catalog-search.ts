import type { Prisma } from "@prisma/client"

export function findCatalogCategory<T extends { name: string; slug: string }>(categories: T[], category?: string | null) {
  const name = category?.trim().toLowerCase()
  return name ? categories.find((item) => item.slug.toLowerCase() === name || item.name.toLowerCase() === name) : undefined
}

export function catalogProductWhere({
  categoryId,
  max,
  query,
  stock,
  includeDescription = true
}: {
  categoryId?: string
  max?: string | null
  query?: string
  stock?: string | null
  includeDescription?: boolean
}): Prisma.ProductWhereInput {
  const maxPrice = max ? Number(max) : 0
  const match = query ? { contains: query, mode: "insensitive" as const } : null

  return {
    isActive: true,
    ...(categoryId ? { categoryId } : {}),
    ...(stock === "in" ? { stock: { gt: 0 } } : {}),
    ...(Number.isFinite(maxPrice) && maxPrice > 0 ? { priceCents: { lte: Math.round(maxPrice * 100) } } : {}),
    ...(match ? {
      OR: [
        { name: match },
        ...(includeDescription ? [{ description: match }] : []),
        { category: { name: match } }
      ]
    } : {})
  }
}
