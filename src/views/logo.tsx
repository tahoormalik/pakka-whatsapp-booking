// Pakka logo: a chat bubble with a tick ("pakka" = confirmed, for sure) on a teal tile.
// One SVG source for both the header mark and the favicon.

const TILE = '#0f766e'

const markSvg = (size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">` +
  `<rect width="64" height="64" rx="16" fill="${TILE}"/>` +
  // chat bubble with a tail at bottom-left
  `<path d="M14 19a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v16a7 7 0 0 1-7 7H27l-9 8v-8.6A7 7 0 0 1 14 35z" fill="#fff"/>` +
  // tick
  `<path d="M23.5 27.5l5.5 5.5 11.5-11.5" fill="none" stroke="${TILE}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
  `</svg>`

export const FAVICON_SVG = markSvg(64)

/** Header logo: the mark plus the brand name. */
export function Logo(props: { brand: string }) {
  return (
    <a class="logo" href="/" aria-label={`${props.brand} home`}>
      <span class="mark" dangerouslySetInnerHTML={{ __html: markSvg(30) }} />
      <span class="word">{props.brand}</span>
    </a>
  )
}
