const MIN = 'a'
const MAX = 'z'
const MID_CHAR = 'n'

/** Returns the character midpoint between two single chars */
function midChar(lo: string, hi: string): string {
  const loCode = lo.charCodeAt(0)
  const hiCode = hi.charCodeAt(0)
  return String.fromCharCode(Math.floor((loCode + hiCode) / 2))
}

/** Returns the lexicographic midpoint between a and b.
 *  Pass null for a to get something before b.
 *  Pass null for b to get something after a.
 */
export function between(a: string | null, b: string | null): string {
  const lo = a ?? MIN
  const hi = b ?? MAX

  // Find first differing character
  let i = 0
  while (i < lo.length && i < hi.length && lo[i] === hi[i]) i++

  const prefix = lo.slice(0, i)
  const loChar = lo[i] ?? MIN
  const hiChar = hi[i] ?? MAX

  const mid = midChar(loChar, hiChar)
  if (mid !== loChar) return prefix + mid

  // No space — extend with mid character
  return prefix + loChar + MID_CHAR
}

/** Returns a starting position for the first item in an empty list */
export function initial(): string {
  return MID_CHAR
}

/** Returns n evenly-spaced positions for rebalancing */
export function rebalance(count: number): string[] {
  if (count === 0) return []
  const step = (MAX.charCodeAt(0) - MIN.charCodeAt(0)) / (count + 1)
  return Array.from({ length: count }, (_, i) =>
    String.fromCharCode(Math.round(MIN.charCodeAt(0) + step * (i + 1)))
  )
}

/** Returns true if position string needs rebalancing */
export function needsRebalance(position: string): boolean {
  return position.length > 50
}
