import { NextResponse } from "next/server"

import { catalogProductWhere, findCatalogCategory } from "@/lib/catalog-search"
import { discountedPriceCents } from "@/lib/format"
import { prisma } from "@/lib/prisma"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("q")?.trim()

  if (!query) {
    return NextResponse.json({ suggestions: [] })
  }

  const catalogSearch = searchParams.get("scope") === "catalog"
  const category = catalogSearch ? searchParams.get("category") : null
  const categories = category
    ? await prisma.category.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true, slug: true }
      })
    : []
  const selectedCategory = findCatalogCategory(categories, category)
  const products = await prisma.product.findMany({
    where: catalogProductWhere({
      categoryId: selectedCategory?.id,
      max: catalogSearch ? searchParams.get("max") : null,
      query,
      stock: catalogSearch ? searchParams.get("stock") : null,
      includeDescription: catalogSearch
    }),
    include: { category: true },
    orderBy: { updatedAt: "desc" },
    take: 6
  })

  return NextResponse.json({
    suggestions: products.map((product) => ({
      categoryName: product.category.name,
      imageUrl: product.imageUrl,
      name: product.name,
      priceCents: discountedPriceCents(product.priceCents, product.discountType, product.discountValue, product.discountPercent),
      slug: product.slug
    }))
  })
}
