import type { NameFilter, RouteMatcher } from '../types.ts'

function matches(name: string, matcher: RouteMatcher) {
  if (matcher instanceof RegExp) return matcher.test(name)

  if (matcher instanceof Function) return matcher(name)

  return name.includes(matcher)
}

/**
 * Whether `only` or `except` keeps the name of a route or a webhook.
 */
export function isIncluded(name: string, filters: NameFilter) {
  if (filters.only) return filters.only.some(matcher => matches(name, matcher))

  if (filters.except) return !filters.except.some(matcher => matches(name, matcher))

  return true
}
