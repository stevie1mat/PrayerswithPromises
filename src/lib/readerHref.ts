/** Reading destinations only: never rewrite JSON data, APIs or canonical metadata. */
export function readerHref(href: string): string {
  return href.replace(
    /^(?:(https:\/\/(?:www\.)?prayerswithpromises\.com))?\/bible(?=(?:\/[a-z0-9-]+\/\d+\/?(?:[?#]|$))|(?:\/?(?:[?#]|$)))/,
    (_match, origin: string | undefined) => `${origin || ''}/read`,
  )
}
