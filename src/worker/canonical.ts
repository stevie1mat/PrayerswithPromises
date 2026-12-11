/** Consolidate known public aliases without affecting local development. */
export function canonicalRedirect(requestUrl: string, canonicalOrigin: string, aliases: readonly string[]): string | null {
  const url = new URL(requestUrl)
  const canonical = new URL(canonicalOrigin)
  if (url.hostname !== canonical.hostname && !aliases.includes(url.hostname)) return null
  if (url.origin === canonical.origin) return null
  // Preserve the encoded path and query, including campaign parameters.
  url.protocol = canonical.protocol
  url.hostname = canonical.hostname
  url.port = canonical.port
  return url.href
}
