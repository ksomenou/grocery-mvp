"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { FormEvent, useEffect, useState } from "react"

import { formatMoney } from "@/lib/format"

type SearchSuggestion = {
  categoryName: string
  imageUrl: string
  name: string
  priceCents: number
  slug: string
}

const groupedSuggestionCategories = ["Fruits", "Breakfast", "Drinks", "African Foods"]

export function SearchBox({ live = false }: { live?: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const urlQuery = searchParams.get("q") ?? ""
  const [lastUrlQuery, setLastUrlQuery] = useState(urlQuery)
  const [query, setQuery] = useState(urlQuery)
  const [suggestionResult, setSuggestionResult] = useState<{ key: string; items: SearchSuggestion[] } | null>(null)
  const [focused, setFocused] = useState(false)

  // Keep the header and catalog fields in sync when the URL changes.
  if (lastUrlQuery !== urlQuery) {
    setLastUrlQuery(urlQuery)
    setQuery(urlQuery)
  }

  const params = new URLSearchParams()
  const catalogSearch = pathname === "/products"
  if (catalogSearch) {
    for (const filter of ["category", "max", "stock", "sort"]) {
      const value = searchParams.get(filter)
      if (value) params.set(filter, value)
    }
  }
  if (query.trim()) params.set("q", query.trim())
  const resultQuery = params.toString()
  const resultsHref = resultQuery ? `/products?${resultQuery}` : "/products"

  if (catalogSearch) params.set("scope", "catalog")
  const suggestionQuery = params.toString()
  const suggestions = suggestionResult?.key === suggestionQuery ? suggestionResult.items : []

  useEffect(() => {
    if (!live || !catalogSearch || query.trim() === urlQuery) return

    const timer = window.setTimeout(() => router.replace(resultsHref), 180)
    return () => window.clearTimeout(timer)
  }, [catalogSearch, live, query, resultsHref, router, urlQuery])

  useEffect(() => {
    if (!query.trim() || !focused) return

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search/suggestions?${suggestionQuery}`, { signal: controller.signal })
        const data = await response.json()
        if (!controller.signal.aborted) {
          setSuggestionResult({ key: suggestionQuery, items: Array.isArray(data.suggestions) ? data.suggestions : [] })
        }
      } catch {
        if (!controller.signal.aborted) {
          setSuggestionResult({ key: suggestionQuery, items: [] })
        }
      }
    }, 160)

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [focused, query, suggestionQuery])

  function submit(event: FormEvent) {
    event.preventDefault()
    router.push(resultsHref)
  }

  return (
    <form className="search-form" onSubmit={submit}>
      <div className="search-input-wrap">
        <input
          aria-label="Search groceries"
          className="field"
          onBlur={() => window.setTimeout(() => setFocused(false), 140)}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setFocused(true)}
          placeholder="Search fruit, bread, pantry..."
          value={query}
        />
        {query.trim() && focused ? (
          <div className="search-suggestions" role="listbox" aria-label="Search suggestions">
            {suggestions.length > 0 ? suggestions.map((suggestion, index) => {
              const previousCategory = suggestions[index - 1]?.categoryName
              const showCategoryLabel =
                groupedSuggestionCategories.includes(suggestion.categoryName) &&
                suggestion.categoryName !== previousCategory

              return (
                <div className="search-suggestion-group" key={suggestion.slug}>
                  {showCategoryLabel ? <p>{suggestion.categoryName}</p> : null}
                  <Link className="search-suggestion-row" href={`/products/${suggestion.slug}`}>
                    <Image alt="" height={42} src={suggestion.imageUrl} width={42} />
                    <span>
                      <strong>{suggestion.name}</strong>
                      <small>{suggestion.categoryName}</small>
                    </span>
                    <b>{formatMoney(suggestion.priceCents)}</b>
                  </Link>
                </div>
              )
            }) : (
              <button onClick={() => router.push(resultsHref)} type="button">
                Search for {query.trim()}
              </button>
            )}
          </div>
        ) : null}
      </div>
      <button className="button" type="submit">Search</button>
    </form>
  )
}
